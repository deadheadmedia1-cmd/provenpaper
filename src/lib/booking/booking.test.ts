import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import {
  canInquireService,
  canScheduleService,
  DOCUMENT_TYPES,
  formatPrepNotes,
  PREFERRED_WINDOWS,
  REQUEST_KINDS,
  WITNESS_OPTIONS,
} from "./catalog.ts";
import {
  canConfirmRonAppointment,
  canCreateRonProviderSession,
  canRevealRonJoinLink,
  ronPipelineStep,
} from "../ron/flow.ts";
import { occupancyOnLocalDay } from "../availability/occupancy.ts";
import { enumerateWindowSlots } from "../availability/windows.ts";
import {
  allowBookingAttempt,
  allowMarketingAttempt,
} from "./rate-limit.ts";
import {
  canCustomerCancel,
  canCustomerReschedule,
  isBusinessAccountsLive,
  statusAfterCustomerReschedule,
} from "./lifecycle.ts";
import {
  notarialCapError,
  quoteTotalCents,
} from "../pricing/rules.ts";
import { computeOwnerMetrics } from "../owner/metrics.ts";

const bookingRequestSchema = z
  .object({
    requestKind: z.enum(REQUEST_KINDS).default("scheduled"),
    service: z.enum(["mobile", "online", "loan", "care"]),
    city: z.string().min(1).max(80),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startsAt: z.string().datetime({ offset: true }).optional(),
    preferredWindow: z.enum(PREFERRED_WINDOWS).optional(),
    acts: z.number().int().min(1).max(20),
    signers: z.number().int().min(1).max(10),
    documentType: z.enum(DOCUMENT_TYPES),
    documentOther: z.string().max(120).optional(),
    witnesses: z.enum(WITNESS_OPTIONS),
    addressStreet: z.string().max(200).optional(),
    fullName: z.string().min(2).max(120),
    email: z.string().email(),
    phone: z.string().min(7).max(30).optional(),
    ronHasPhotoId: z.boolean().optional(),
    ronCameraReady: z.boolean().optional(),
    ronAllSignersPresent: z.boolean().optional(),
    ronNotConfirmed: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.requestKind === "scheduled" && !data.startsAt) {
      ctx.addIssue({ code: "custom", message: "Choose an available time." });
    }
    if (data.requestKind !== "scheduled" && !data.preferredWindow) {
      ctx.addIssue({ code: "custom", message: "Choose a preferred time window." });
    }
    if (data.requestKind === "urgent" && !data.phone?.trim()) {
      ctx.addIssue({ code: "custom", message: "Phone is required for urgent requests." });
    }
    if (
      data.service !== "online" &&
      (!data.addressStreet || data.addressStreet.trim().length < 5)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "A travel or meeting address is required.",
      });
    }
    if (data.service === "online") {
      if (
        !data.ronHasPhotoId ||
        !data.ronCameraReady ||
        !data.ronAllSignersPresent ||
        !data.ronNotConfirmed
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Online checklist is required.",
        });
      }
    }
  });

test("loan in training cannot be scheduled", () => {
  assert.equal(
    canScheduleService(
      { code: "loan", public_status: "in_training", ron_gated: false },
      false,
    ),
    false,
  );
  assert.equal(
    canInquireService({ code: "loan", public_status: "in_training" }),
    true,
  );
});

test("mobile active can be scheduled", () => {
  assert.equal(
    canScheduleService(
      { code: "mobile", public_status: "active", ron_gated: false },
      false,
    ),
    true,
  );
});

test("RON requires live flag even when marked active", () => {
  assert.equal(
    canScheduleService(
      { code: "online", public_status: "active", ron_gated: true },
      false,
    ),
    false,
  );
  assert.equal(
    canScheduleService(
      { code: "online", public_status: "active", ron_gated: true },
      true,
    ),
    true,
  );
});

test("disabled services cannot take inquiries", () => {
  assert.equal(
    canInquireService({ code: "care", public_status: "disabled" }),
    false,
  );
});

test("scheduled booking requires a live slot", () => {
  const result = bookingRequestSchema.safeParse({
    requestKind: "scheduled",
    service: "mobile",
    city: "Orlando",
    date: "2026-10-24",
    acts: 1,
    signers: 1,
    documentType: "general",
    witnesses: "none",
    addressStreet: "123 Main Street",
    fullName: "Ada Notary",
    email: "ada@example.com",
  });
  assert.equal(result.success, false);
});

test("urgent request requires phone and skips slot", () => {
  const missing = bookingRequestSchema.safeParse({
    requestKind: "urgent",
    service: "mobile",
    city: "Orlando",
    date: "2026-10-24",
    preferredWindow: "asap",
    acts: 1,
    signers: 2,
    documentType: "affidavit",
    witnesses: "unsure",
    addressStreet: "Avante at Orlando",
    fullName: "Ada Notary",
    email: "ada@example.com",
  });
  assert.equal(missing.success, false);

  const ok = bookingRequestSchema.safeParse({
    requestKind: "urgent",
    service: "mobile",
    city: "Orlando",
    date: "2026-10-24",
    preferredWindow: "asap",
    acts: 1,
    signers: 2,
    documentType: "affidavit",
    witnesses: "unsure",
    addressStreet: "Avante at Orlando",
    fullName: "Ada Notary",
    email: "ada@example.com",
    phone: "4075550199",
  });
  assert.equal(ok.success, true);
});

test("expired holds do not occupy the day", () => {
  const now = new Date("2026-10-24T12:00:00-04:00");
  const count = occupancyOnLocalDay(
    [
      {
        starts_at: "2026-10-24T22:00:00.000Z",
        status: "hold",
        hold_expires_at: "2026-10-24T11:00:00-04:00",
      },
      {
        starts_at: "2026-10-24T23:00:00.000Z",
        status: "confirmed",
      },
    ],
    "2026-10-24",
    "America/New_York",
    now,
  );
  assert.equal(count, 1);
});

test("prep notes include intake without document contents", () => {
  const notes = formatPrepNotes({
    requestKind: "custom_quote",
    signers: 3,
    acts: 2,
    documentType: "hospital_facility",
    witnesses: "2",
    addressStreet: "Facility front desk",
    preferredWindow: "morning",
    ronAttestations: {
      hasPhotoId: true,
      cameraReady: true,
      allSignersPresent: true,
      notConfirmed: true,
    },
  });
  assert.match(notes, /Custom quote/);
  assert.match(notes, /Signers: 3/);
  assert.match(notes, /RON attestations: ID yes/);
  assert.doesNotMatch(notes, /SSN|passport/i);
});

test("multiple weekday windows both produce slots", () => {
  const morningStart = new Date("2026-10-24T13:00:00.000Z");
  const morningEnd = new Date("2026-10-24T16:00:00.000Z");
  const eveningStart = new Date("2026-10-24T22:00:00.000Z");
  const eveningEnd = new Date("2026-10-25T01:00:00.000Z");
  const slots = enumerateWindowSlots({
    windows: [
      { start: morningStart, end: morningEnd },
      { start: eveningStart, end: eveningEnd },
    ],
    durationMinutes: 60,
    stepMinutes: 60,
    earliest: new Date("2026-10-24T00:00:00.000Z"),
    busy: [],
  });
  assert.equal(slots.length, 6);
  assert.equal(slots[0].startsAt.toISOString(), morningStart.toISOString());
  assert.ok(
    slots.some((slot) => slot.startsAt.getTime() === eveningStart.getTime()),
  );
});

test("busy buffer removes an overlapping slot", () => {
  const start = new Date("2026-10-24T22:00:00.000Z");
  const end = new Date("2026-10-25T01:00:00.000Z");
  const slots = enumerateWindowSlots({
    windows: [{ start, end }],
    durationMinutes: 60,
    stepMinutes: 60,
    bufferAfterMinutes: 30,
    earliest: new Date("2026-10-24T00:00:00.000Z"),
    busy: [
      {
        start: new Date("2026-10-24T22:00:00.000Z"),
        end: new Date("2026-10-24T23:00:00.000Z"),
      },
    ],
  });
  assert.equal(
    slots.some((slot) => slot.startsAt.getTime() === start.getTime()),
    false,
  );
  assert.ok(slots[0].startsAt >= new Date("2026-10-24T23:00:00.000Z"));
});

test("quote totals multiply quantity and reject over-cap notarial lines", () => {
  assert.equal(
    quoteTotalCents([
      { label: "Act", amount_cents: 1000, quantity: 2, category: "notarial" },
      { label: "Travel", amount_cents: 7500, quantity: 1, category: "travel" },
    ]),
    9500,
  );
  assert.match(
    notarialCapError({
      serviceCode: "mobile",
      category: "notarial",
      perAct: true,
      amountCents: 1500,
    }) || "",
    /cannot exceed/,
  );
  assert.equal(
    notarialCapError({
      serviceCode: "mobile",
      category: "travel",
      perAct: false,
      amountCents: 7500,
    }),
    null,
  );
});

test("metrics keep collected revenue separate from pending estimates", () => {
  const metrics = computeOwnerMetrics({
    appointments: [
      {
        status: "awaiting_review",
        service_code: "mobile",
        zone_name: "Orlando",
        estimate_cents: 1000,
        created_at: "2026-10-20T12:00:00.000Z",
        booker_contact_id: "c1",
      },
      {
        status: "completed",
        service_code: "care",
        zone_name: "Winter Park",
        estimate_cents: 8500,
        created_at: "2026-10-21T12:00:00.000Z",
        booker_contact_id: "c1",
      },
    ],
    quotes: [
      { status: "sent", total_cents: 8500, created_at: "2026-10-21T13:00:00.000Z" },
      { status: "accepted", total_cents: 8500, created_at: "2026-10-21T14:00:00.000Z" },
    ],
    payments: [
      { status: "paid", amount_cents: 8500, created_at: "2026-10-22T12:00:00.000Z" },
    ],
    fromIso: "2026-10-01T00:00:00.000Z",
    toIso: "2026-11-01T00:00:00.000Z",
  });
  assert.equal(metrics.actualRevenueCents, 8500);
  assert.equal(metrics.pendingEstimateCents, 1000);
  assert.equal(metrics.repeatCustomers, 1);
  assert.equal(metrics.quoteAcceptanceRate, 0.5);
  assert.equal(metrics.completed, 1);
});

test("online requests require session attestations", () => {
  const missing = bookingRequestSchema.safeParse({
    requestKind: "custom_quote",
    service: "online",
    city: "Orlando",
    date: "2026-10-24",
    preferredWindow: "evening",
    acts: 1,
    signers: 1,
    documentType: "affidavit",
    witnesses: "none",
    fullName: "Ada Notary",
    email: "ada@example.com",
  });
  assert.equal(missing.success, false);
  const ok = bookingRequestSchema.safeParse({
    requestKind: "custom_quote",
    service: "online",
    city: "Orlando",
    date: "2026-10-24",
    preferredWindow: "evening",
    acts: 1,
    signers: 1,
    documentType: "affidavit",
    witnesses: "none",
    fullName: "Ada Notary",
    email: "ada@example.com",
    ronHasPhotoId: true,
    ronCameraReady: true,
    ronAllSignersPresent: true,
    ronNotConfirmed: true,
  });
  assert.equal(ok.success, true);
});

test("RON session requires live flag, eligibility, and accepted quote", () => {
  assert.equal(
    canCreateRonProviderSession({
      ronLive: false,
      eligibility: "eligible",
      quoteAccepted: true,
    }).ok,
    false,
  );
  assert.equal(
    canCreateRonProviderSession({
      ronLive: true,
      eligibility: "pending",
      quoteAccepted: true,
    }).ok,
    false,
  );
  assert.equal(
    canCreateRonProviderSession({
      ronLive: true,
      eligibility: "eligible",
      quoteAccepted: false,
    }).ok,
    false,
  );
  assert.equal(
    canCreateRonProviderSession({
      ronLive: true,
      eligibility: "eligible",
      quoteAccepted: true,
    }).ok,
    true,
  );
});

test("RON join link stays hidden until confirmed and ready", () => {
  assert.equal(
    canRevealRonJoinLink({
      ronLive: true,
      eligibility: "eligible",
      quoteAccepted: true,
      appointmentStatus: "quote_sent",
      sessionStatus: "ready",
      hasAccessUrl: true,
    }),
    false,
  );
  assert.equal(
    canRevealRonJoinLink({
      ronLive: true,
      eligibility: "eligible",
      quoteAccepted: true,
      appointmentStatus: "confirmed",
      sessionStatus: "ready",
      hasAccessUrl: true,
    }),
    true,
  );
  assert.equal(
    canConfirmRonAppointment({
      ronLive: true,
      eligibility: "eligible",
      quoteAccepted: true,
      hasReservation: true,
    }).ok,
    true,
  );
  assert.equal(ronPipelineStep({
    eligibility: "pending",
    quoteStatus: null,
    appointmentStatus: "awaiting_review",
    sessionStatus: "unavailable",
  }), "eligibility");
  assert.equal(ronPipelineStep({
    eligibility: "eligible",
    quoteStatus: null,
    appointmentStatus: "awaiting_review",
    sessionStatus: "unavailable",
  }), "quote");
  assert.equal(ronPipelineStep({
    eligibility: "eligible",
    quoteStatus: "accepted",
    appointmentStatus: "awaiting_acceptance",
    sessionStatus: "unavailable",
  }), "accepted");
  assert.equal(ronPipelineStep({
    eligibility: "eligible",
    quoteStatus: "accepted",
    appointmentStatus: "confirmed",
    sessionStatus: "ready",
  }), "session");
});

test("rate limit eventually blocks a key", () => {
  const key = `test-${Date.now()}`;
  let allowed = 0;
  let blocked = 0;
  for (let i = 0; i < 12; i += 1) {
    if (allowBookingAttempt(key)) allowed += 1;
    else blocked += 1;
  }
  assert.equal(allowed, 8);
  assert.equal(blocked, 4);
});

test("marketing rate limit is stricter than booking", () => {
  const key = `mkt-${Date.now()}`;
  let allowed = 0;
  for (let i = 0; i < 8; i += 1) {
    if (allowMarketingAttempt(key)) allowed += 1;
  }
  assert.equal(allowed, 5);
});

test("customer cannot reschedule terminal or in-progress appointments", () => {
  assert.equal(canCustomerReschedule("confirmed"), true);
  assert.equal(canCustomerReschedule("awaiting_review"), true);
  assert.equal(canCustomerCancel("requested"), true);
  assert.equal(canCustomerReschedule("in_progress"), false);
  assert.equal(canCustomerCancel("completed"), false);
  assert.equal(canCustomerCancel("cancelled"), false);
  assert.equal(statusAfterCustomerReschedule("confirmed"), "awaiting_review");
  assert.equal(statusAfterCustomerReschedule("quote_sent"), "quote_sent");
  assert.equal(isBusinessAccountsLive(false), false);
  assert.equal(isBusinessAccountsLive(true), true);
});

test("placeholder 555 numbers are not verified for schema", () => {
  const isVerified = (phone: string) => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) return false;
    return !/^55501/.test(digits.slice(-10).slice(3));
  };
  assert.equal(isVerified("4075550199"), false);
  assert.equal(isVerified("4077337647"), true);
});
