import { addMinutes } from "date-fns";
import { BUSINESS_TZ, PRIMARY_RESOURCE_ID, getServerEnv } from "@/lib/config/env";
import { generateToken, hashToken } from "@/lib/crypto/tokens";
import { getSupabaseAdmin, hasSupabaseAdmin } from "@/lib/supabase/admin";
import { getAvailableSlots } from "@/lib/availability/slots";
import { enqueueNotification } from "@/lib/email/queue";
import { flushNotificationJobs } from "@/lib/email/resend";
import { allowBookingAttempt } from "@/lib/booking/rate-limit";
import {
  canInquireService,
  canScheduleService,
  formatPrepNotes,
  requestKindLabels,
  type RequestKind,
} from "@/lib/booking/catalog";
import {
  bookingRequestSchema,
  type BookingRequestInput,
} from "@/lib/booking/schema";

export { bookingRequestSchema };
export type { BookingRequestInput };

export type BookingResult =
  | {
      ok: true;
      appointmentId: string;
      status: string;
      accessToken: string;
      estimateCents: number;
      requestKind: RequestKind;
      ronBlocked?: boolean;
    }
  | { ok: false; error: string; ronBlocked?: boolean };

export async function createBookingRequest(
  raw: BookingRequestInput,
): Promise<BookingResult> {
  if (!hasSupabaseAdmin()) {
    return {
      ok: false,
      error:
        "Booking backend is not configured. Add Supabase credentials to .env.local.",
    };
  }

  const parsed = bookingRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid input",
    };
  }
  const input = parsed.data;
  const emailNorm = input.email.toLowerCase();
  if (!allowBookingAttempt(emailNorm)) {
    return {
      ok: false,
      error: "Too many booking attempts. Please wait a few minutes and try again.",
    };
  }

  const admin = getSupabaseAdmin();
  const { data: settingsRows } = await admin
    .from("business_settings")
    .select("key, value");
  const settings = Object.fromEntries(
    (settingsRows || []).map((s) => [s.key, s.value]),
  );
  const ronLive = settings.ron_live_enabled === true;
  const holdMinutes = Number(settings.hold_minutes ?? 15);

  const { data: service } = await admin
    .from("services")
    .select("*")
    .eq("code", input.service)
    .single();

  if (!service) return { ok: false, error: "Unknown service." };

  if (input.requestKind === "scheduled") {
    if (!canScheduleService(service, ronLive)) {
      if (service.ron_gated && !ronLive) {
        return {
          ok: false,
          ronBlocked: true,
          error:
            "Remote online notarization is not open for appointment booking yet. You can register interest with a custom quote request.",
        };
      }
      return {
        ok: false,
        error:
          "That service is not open for scheduled appointments. Request a custom quote or urgent review instead.",
      };
    }
  } else if (!canInquireService(service)) {
    return { ok: false, error: "That service is not accepting requests." };
  }

  if (input.service !== "online") {
    const { data: zone } = await admin
      .from("service_zones")
      .select("name")
      .eq("name", input.city)
      .eq("active", true)
      .maybeSingle();
    if (!zone) {
      return { ok: false, error: "That service area is not currently covered." };
    }
  }

  let slot: { startsAt: string; endsAt: string; label: string } | null = null;
  if (input.requestKind === "scheduled") {
    const availability = await getAvailableSlots({
      serviceCode: input.service,
      dateLocal: input.date,
    });
    if (availability.ronBlocked) {
      return {
        ok: false,
        ronBlocked: true,
        error: availability.error || "RON unavailable",
      };
    }
    slot =
      availability.slots.find((s) => s.startsAt === input.startsAt) || null;
    if (!slot) {
      return {
        ok: false,
        error: "That time is no longer available. Please choose another slot.",
      };
    }
  }

  const { data: priceRows } = await admin
    .from("service_prices")
    .select("*")
    .eq("service_code", input.service)
    .eq("active", true);

  const packageRow = (priceRows || []).find((p) => !p.per_act);
  const actRow = (priceRows || []).find((p) => p.per_act);
  const estimateCents = packageRow
    ? packageRow.amount_cents
    : actRow
      ? actRow.amount_cents * input.acts
      : 0;

  const { data: existingChannel } = await admin
    .from("contact_channels")
    .select("contact_id")
    .eq("channel_type", "email")
    .eq("value", emailNorm)
    .maybeSingle();

  let contactId = existingChannel?.contact_id as string | undefined;
  if (contactId) {
    await admin
      .from("contacts")
      .update({ full_name: input.fullName, updated_at: new Date().toISOString() })
      .eq("id", contactId);
  } else {
    const { data: contact, error: contactErr } = await admin
      .from("contacts")
      .insert({ full_name: input.fullName })
      .select("id")
      .single();
    if (contactErr || !contact) {
      return { ok: false, error: "Could not save contact details." };
    }
    contactId = contact.id;
    await admin.from("contact_channels").insert({
      contact_id: contactId,
      channel_type: "email",
      value: emailNorm,
      is_primary: true,
      verified_at: null,
    });
  }

  if (input.phone) {
    await admin.from("contact_channels").upsert(
      {
        contact_id: contactId,
        channel_type: "phone",
        value: input.phone,
        is_primary: false,
      },
      { onConflict: "channel_type,value", ignoreDuplicates: true },
    );
  }

  const contact = { id: contactId };
  const prepNotes = formatPrepNotes({
    requestKind: input.requestKind,
    signers: input.signers,
    acts: input.acts,
    documentType: input.documentType,
    documentOther: input.documentOther,
    witnesses: input.witnesses,
    addressStreet:
      input.service === "online" ? undefined : input.addressStreet?.trim(),
    preferredWindow: input.preferredWindow,
    message: input.message,
    ronAttestations:
      input.service === "online"
        ? {
            hasPhotoId: input.ronHasPhotoId,
            cameraReady: input.ronCameraReady,
            allSignersPresent: input.ronAllSignersPresent,
            notConfirmed: input.ronNotConfirmed,
          }
        : undefined,
  });

  let reservationId: string | null = null;
  if (slot) {
    const before = service.buffer_before_minutes;
    const after = service.buffer_after_minutes;
    const apptStart = new Date(slot.startsAt);
    const apptEnd = new Date(slot.endsAt);
    const blockStart = addMinutes(apptStart, -before);
    const blockEnd = addMinutes(apptEnd, after);
    const holdExpires = addMinutes(new Date(), holdMinutes);

    const { data: reservation, error: resErr } = await admin
      .from("reservations")
      .insert({
        resource_id: PRIMARY_RESOURCE_ID,
        starts_at: blockStart.toISOString(),
        ends_at: blockEnd.toISOString(),
        status: "hold",
        hold_expires_at: holdExpires.toISOString(),
      })
      .select("id")
      .single();

    if (resErr || !reservation) {
      return {
        ok: false,
        error:
          resErr?.code === "23P01"
            ? "That time was just taken. Please choose another slot."
            : "Could not reserve that time. Please try again.",
      };
    }
    reservationId = reservation.id;
  }

  const status =
    input.service === "online" ||
    input.requestKind !== "scheduled" ||
    service.requires_quote
      ? "awaiting_review"
      : "requested";

  const { data: appointment, error: apptErr } = await admin
    .from("appointments")
    .insert({
      reservation_id: reservationId,
      service_code: input.service,
      zone_name: input.service === "online" ? "Online" : input.city,
      act_count: input.acts,
      status,
      booker_contact_id: contact.id,
      estimate_cents: estimateCents,
      customer_timezone: BUSINESS_TZ,
      prep_notes: prepNotes,
    })
    .select("id")
    .single();

  if (apptErr || !appointment) {
    if (reservationId) {
      await admin
        .from("reservations")
        .update({ status: "released" })
        .eq("id", reservationId);
    }
    return { ok: false, error: "Could not create appointment request." };
  }

  await admin.from("appointment_participants").insert({
    appointment_id: appointment.id,
    contact_id: contact.id,
    role: "booker",
  });

  await admin.from("appointment_events").insert({
    appointment_id: appointment.id,
    event_type: "created",
    to_status: status,
    evidence: `website_${input.requestKind}`,
  });

  const preferredTimeLocal =
    slot?.label ||
    (input.preferredWindow ? input.preferredWindow : null);

  await admin.from("inquiries").insert({
    contact_id: contact.id,
    service_code: input.service,
    zone_name: input.service === "online" ? "Online" : input.city,
    preferred_date: input.date,
    preferred_time_local: preferredTimeLocal,
    message: input.message || null,
    appointment_id: appointment.id,
    source: "website",
    request_kind: input.requestKind,
    intake: {
      signers: input.signers,
      acts: input.acts,
      document_type: input.documentType,
      document_other: input.documentOther || null,
      witnesses: input.witnesses,
      address: input.service === "online" ? null : input.addressStreet?.trim(),
      preferred_window: input.preferredWindow || null,
      ron:
        input.service === "online"
          ? {
              has_photo_id: input.ronHasPhotoId,
              camera_ready: input.ronCameraReady,
              all_signers_present: input.ronAllSignersPresent,
              not_confirmed: input.ronNotConfirmed,
            }
          : null,
    },
  });

  if (input.service === "online" || service.ron_gated) {
    await admin.from("ron_sessions").insert({
      appointment_id: appointment.id,
      status: "unavailable",
      eligibility_status: "pending",
    });
  }

  const accessToken = generateToken();
  await admin.from("participant_access_grants").insert({
    appointment_id: appointment.id,
    contact_id: contact.id,
    token_hash: hashToken(accessToken),
    expires_at: addMinutes(new Date(), 60 * 24 * 14).toISOString(),
  });

  const kindLabel = requestKindLabels[input.requestKind];
  const startsDisplay =
    slot?.startsAt ||
    `${input.date} ${input.preferredWindow || "window pending"}`;

  await enqueueNotification({
    templateKey: "booking_request_received",
    toEmail: emailNorm,
    payload: {
      appointmentId: appointment.id,
      fullName: input.fullName,
      service: input.service,
      zone: input.service === "online" ? "Online" : input.city,
      startsAt: startsDisplay,
      status,
      estimateCents,
      accessToken,
      requestKind: input.requestKind,
      kindLabel,
    },
  });

  await enqueueNotification({
    templateKey: "owner_new_request",
    toEmail: getServerEnv().ownerNotifyEmail,
    payload: {
      appointmentId: appointment.id,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone || "",
      service: input.service,
      startsAt: startsDisplay,
      status,
      requestKind: input.requestKind,
      kindLabel,
      prepNotes,
    },
  });

  if (input.marketingOptIn) {
    const { subscribeMarketing } = await import("@/lib/email/marketing");
    await subscribeMarketing({
      email: emailNorm,
      source: "booking_modal",
      consentVersion: String(settings.consent_version ?? "2026-10-20").replaceAll(
        '"',
        "",
      ),
    });
  }

  await flushNotificationJobs(12);

  return {
    ok: true,
    appointmentId: appointment.id,
    status,
    accessToken,
    estimateCents,
    requestKind: input.requestKind,
  };
}
