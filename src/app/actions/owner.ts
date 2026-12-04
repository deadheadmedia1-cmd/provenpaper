"use server";

import { revalidatePath } from "next/cache";
import { enqueueNotification } from "@/lib/email/queue";
import { encryptSecret } from "@/lib/crypto/secrets";
import {
  DEFAULT_RON_PROVIDER,
  isAllowedRonAccessUrl,
  type RonSessionStatus,
} from "@/lib/ron/providers";
import {
  SERVICE_PUBLIC_STATUSES,
  type ServicePublicStatus,
} from "@/lib/booking/catalog";
import { mintAppointmentAccessGrant } from "@/lib/booking/access";
import { requireOwner } from "@/lib/owner/auth";
import {
  canConfirmRonAppointment,
  canCreateRonProviderSession,
  canReviewRonEligibility,
  hasAcceptedRonQuote,
  isRonEligibilityStatus,
  type RonEligibilityStatus,
} from "@/lib/ron/flow";

export const OWNER_APPOINTMENT_STATUSES = [
  "requested",
  "awaiting_review",
  "awaiting_payment",
  "quote_sent",
  "awaiting_acceptance",
  "in_progress",
  "confirmed",
  "cancelled",
  "completed",
  "no_show",
  "expired",
  "declined",
] as const;
export type OwnerAppointmentStatus = (typeof OWNER_APPOINTMENT_STATUSES)[number];

export async function listOwnerAppointmentsAction() {
  try {
    const { admin } = await requireOwner();
    const { data, error } = await admin
      .from("appointments")
      .select(
        "id, service_code, zone_name, status, act_count, estimate_cents, created_at, reservation_id, reschedule_count, cancelled_by, prep_notes, booker_contact_id, reservations(starts_at, ends_at, status, hold_expires_at), contacts:booker_contact_id(full_name), ron_sessions(status, eligibility_status, eligibility_note), provider_transaction_references(id, provider_name, external_ref, created_at), inquiries(request_kind, preferred_date, preferred_time_local, intake), quotes(id, status, total_cents, created_at)",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return { ok: false as const, error: error.message, items: [] };
    return { ok: true as const, items: data || [] };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed",
      items: [],
    };
  }
}

export async function getRonLiveFlagOwnerAction() {
  try {
    const { admin } = await requireOwner();
    const { data } = await admin
      .from("business_settings")
      .select("value")
      .eq("key", "ron_live_enabled")
      .maybeSingle();
    return { ok: true as const, enabled: data?.value === true };
  } catch (err) {
    return {
      ok: false as const,
      enabled: false,
      error: err instanceof Error ? err.message : "Failed",
    };
  }
}

export async function setRonLiveEnabledAction(input: {
  enabled: boolean;
  acknowledged: boolean;
}) {
  try {
    const { user, admin } = await requireOwner();
    if (input.enabled && !input.acknowledged) {
      return {
        ok: false as const,
        error:
          "Acknowledge Florida RON registration and Proof NST account readiness before enabling.",
      };
    }
    const { error } = await admin.from("business_settings").upsert({
      key: "ron_live_enabled",
      value: input.enabled,
      updated_at: new Date().toISOString(),
    });
    if (error) return { ok: false as const, error: error.message };

    await admin.from("audit_events").insert({
      actor_user_id: user.id,
      action: input.enabled ? "ron_live_enabled" : "ron_live_disabled",
      entity_type: "business_settings",
      entity_id: "ron_live_enabled",
      meta: { acknowledged: input.acknowledged },
    });

    revalidatePath("/owner/");
    revalidatePath("/");
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed",
    };
  }
}

async function loadRonContext(
  admin: Awaited<ReturnType<typeof requireOwner>>["admin"],
  appointmentId: string,
) {
  const [
    { data: appt },
    { data: session },
    { data: quotes },
    { data: flag },
  ] = await Promise.all([
    admin
      .from("appointments")
      .select("id, service_code, status, reservation_id, booker_contact_id")
      .eq("id", appointmentId)
      .maybeSingle(),
    admin
      .from("ron_sessions")
      .select("id, status, eligibility_status, eligibility_note")
      .eq("appointment_id", appointmentId)
      .maybeSingle(),
    admin.from("quotes").select("status").eq("appointment_id", appointmentId),
    admin
      .from("business_settings")
      .select("value")
      .eq("key", "ron_live_enabled")
      .maybeSingle(),
  ]);
  return {
    appt,
    session,
    quoteAccepted: hasAcceptedRonQuote(quotes || []),
    ronLive: flag?.value === true,
  };
}

async function notifyRonCustomer(
  admin: Awaited<ReturnType<typeof requireOwner>>["admin"],
  input: {
    appointmentId: string;
    contactId: string | null | undefined;
    templateKey: "ron_session_ready" | "ron_session_completed" | "ron_session_failed";
  },
) {
  if (!input.contactId) return;
  const { data: channel } = await admin
    .from("contact_channels")
    .select("value")
    .eq("contact_id", input.contactId)
    .eq("channel_type", "email")
    .maybeSingle();
  if (!channel?.value) return;
  const { data: contact } = await admin
    .from("contacts")
    .select("full_name")
    .eq("id", input.contactId)
    .maybeSingle();
  let accessToken = "";
  try {
    accessToken = await mintAppointmentAccessGrant(admin, {
      appointmentId: input.appointmentId,
      contactId: input.contactId,
    });
  } catch {
    accessToken = "";
  }
  await enqueueNotification({
    templateKey: input.templateKey,
    toEmail: channel.value,
    payload: {
      fullName: contact?.full_name || "there",
      appointmentId: input.appointmentId,
      accessToken,
    },
  });
}

export async function saveRonProviderReferenceAction(input: {
  appointmentId: string;
  providerName?: string;
  externalRef: string;
  accessUrl: string;
  sessionStatus?: RonSessionStatus;
}) {
  try {
    const { user, admin } = await requireOwner();
    const providerName = (input.providerName || DEFAULT_RON_PROVIDER).trim();
    const externalRef = input.externalRef.trim();
    if (!externalRef) {
      return { ok: false as const, error: "Provider transaction reference is required." };
    }

    const urlCheck = isAllowedRonAccessUrl(input.accessUrl);
    if (!urlCheck.ok) return { ok: false as const, error: urlCheck.error };

    const ctx = await loadRonContext(admin, input.appointmentId);
    if (!ctx.appt) return { ok: false as const, error: "Appointment not found." };
    if (ctx.appt.service_code !== "online") {
      return { ok: false as const, error: "Provider refs apply only to online (RON) appointments." };
    }
    const sessionGate = canCreateRonProviderSession({
      ronLive: ctx.ronLive,
      eligibility: ctx.session?.eligibility_status,
      quoteAccepted: ctx.quoteAccepted,
    });
    if (!sessionGate.ok) return sessionGate;

    const encrypted = encryptSecret(urlCheck.href);
    const { data: existing } = await admin
      .from("provider_transaction_references")
      .select("id")
      .eq("appointment_id", input.appointmentId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      const { error } = await admin
        .from("provider_transaction_references")
        .update({
          provider_name: providerName,
          external_ref: externalRef,
          access_url_encrypted: encrypted,
          created_by: user.id,
        })
        .eq("id", existing.id);
      if (error) return { ok: false as const, error: error.message };
    } else {
      const { error } = await admin.from("provider_transaction_references").insert({
        appointment_id: input.appointmentId,
        provider_name: providerName,
        external_ref: externalRef,
        access_url_encrypted: encrypted,
        created_by: user.id,
      });
      if (error) return { ok: false as const, error: error.message };
    }

    const nextStatus: RonSessionStatus = input.sessionStatus || "ready";
    const { data: session } = await admin
      .from("ron_sessions")
      .select("id, status")
      .eq("appointment_id", input.appointmentId)
      .maybeSingle();

    if (session?.id) {
      await admin
        .from("ron_sessions")
        .update({ status: nextStatus })
        .eq("id", session.id);
    } else {
      await admin.from("ron_sessions").insert({
        appointment_id: input.appointmentId,
        status: nextStatus,
      });
    }

    await admin.from("appointment_events").insert({
      appointment_id: input.appointmentId,
      event_type: "ron_provider_ref_saved",
      from_status: session?.status || null,
      to_status: nextStatus,
      actor_user_id: user.id,
      evidence: `provider=${providerName}; ref=${externalRef}`,
    });

    await admin.from("audit_events").insert({
      actor_user_id: user.id,
      action: "ron_provider_ref_saved",
      entity_type: "appointment",
      entity_id: input.appointmentId,
      meta: {
        provider_name: providerName,
        external_ref: externalRef,
        session_status: nextStatus,
      },
    });

    if (nextStatus === "ready") {
      await notifyRonCustomer(admin, {
        appointmentId: input.appointmentId,
        contactId: ctx.appt.booker_contact_id,
        templateKey: "ron_session_ready",
      });
    }

    revalidatePath("/owner/");
    revalidatePath(`/appointment/`);
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed to save provider reference",
    };
  }
}

export async function updateRonSessionStatusAction(input: {
  appointmentId: string;
  status: RonSessionStatus;
  evidence?: string;
}) {
  try {
    const { user, admin } = await requireOwner();
    const ctx = await loadRonContext(admin, input.appointmentId);
    if (!ctx.appt) return { ok: false as const, error: "Appointment not found." };
    if (input.status === "ready" || input.status === "preparing") {
      const sessionGate = canCreateRonProviderSession({
        ronLive: ctx.ronLive,
        eligibility: ctx.session?.eligibility_status,
        quoteAccepted: ctx.quoteAccepted,
      });
      if (!sessionGate.ok) return sessionGate;
    }
    const session = ctx.session;

    if (!session?.id) {
      const { error } = await admin.from("ron_sessions").insert({
        appointment_id: input.appointmentId,
        status: input.status,
        eligibility_status: ctx.session?.eligibility_status || "pending",
      });
      if (error) return { ok: false as const, error: error.message };
    } else {
      if (input.status === "ready") {
        const { data: ref } = await admin
          .from("provider_transaction_references")
          .select("access_url_encrypted")
          .eq("appointment_id", input.appointmentId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!ref?.access_url_encrypted) {
          return {
            ok: false as const,
            error: "Save a Proof participant access URL before marking the room ready.",
          };
        }
      }
      const { error } = await admin
        .from("ron_sessions")
        .update({ status: input.status })
        .eq("id", session.id);
      if (error) return { ok: false as const, error: error.message };
    }

    await admin.from("appointment_events").insert({
      appointment_id: input.appointmentId,
      event_type: "ron_session_status",
      from_status: session?.status || null,
      to_status: input.status,
      actor_user_id: user.id,
      evidence: input.evidence || "owner_manual",
    });

    if (input.status === "ready") {
      await notifyRonCustomer(admin, {
        appointmentId: input.appointmentId,
        contactId: ctx.appt.booker_contact_id,
        templateKey: "ron_session_ready",
      });
    }
    if (input.status === "completed") {
      await notifyRonCustomer(admin, {
        appointmentId: input.appointmentId,
        contactId: ctx.appt.booker_contact_id,
        templateKey: "ron_session_completed",
      });
    }
    if (input.status === "failed") {
      await notifyRonCustomer(admin, {
        appointmentId: input.appointmentId,
        contactId: ctx.appt.booker_contact_id,
        templateKey: "ron_session_failed",
      });
    }

    revalidatePath("/owner/");
    revalidatePath(`/appointment/`);
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed to update RON session",
    };
  }
}

export async function reviewRonEligibilityAction(input: {
  appointmentId: string;
  eligibility: RonEligibilityStatus;
  note?: string;
}) {
  try {
    const { user, admin } = await requireOwner();
    if (!isRonEligibilityStatus(input.eligibility)) {
      return { ok: false as const, error: "Unknown eligibility status." };
    }
    const ctx = await loadRonContext(admin, input.appointmentId);
    if (!ctx.appt) return { ok: false as const, error: "Appointment not found." };
    const reviewable = canReviewRonEligibility({
      serviceCode: String(ctx.appt.service_code),
    });
    if (!reviewable.ok) return reviewable;

    const now = new Date().toISOString();
    if (ctx.session?.id) {
      const { error } = await admin
        .from("ron_sessions")
        .update({
          eligibility_status: input.eligibility,
          eligibility_note: input.note?.trim() || null,
          eligibility_reviewed_at: now,
        })
        .eq("id", ctx.session.id);
      if (error) return { ok: false as const, error: error.message };
    } else {
      const { error } = await admin.from("ron_sessions").insert({
        appointment_id: input.appointmentId,
        status: "unavailable",
        eligibility_status: input.eligibility,
        eligibility_note: input.note?.trim() || null,
        eligibility_reviewed_at: now,
      });
      if (error) return { ok: false as const, error: error.message };
    }

    await admin.from("appointment_events").insert({
      appointment_id: input.appointmentId,
      event_type: "ron_eligibility",
      from_status: ctx.session?.eligibility_status || "pending",
      to_status: input.eligibility,
      actor_user_id: user.id,
      evidence: input.note?.trim() || "owner_review",
    });
    revalidatePath("/owner/");
    revalidatePath("/appointment/");
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed to save eligibility",
    };
  }
}

export async function updateAppointmentStatusAction(input: {
  appointmentId: string;
  status: OwnerAppointmentStatus;
}) {
  try {
    const { user, admin } = await requireOwner();
    if (
      !(OWNER_APPOINTMENT_STATUSES as readonly string[]).includes(input.status)
    ) {
      return { ok: false as const, error: "Unknown appointment status." };
    }
    const { data: appt } = await admin
      .from("appointments")
      .select("*, reservations(*)")
      .eq("id", input.appointmentId)
      .single();
    if (!appt) return { ok: false as const, error: "Not found" };

    if (input.status === "confirmed" && !appt.reservation_id) {
      return {
        ok: false as const,
        error:
          "No time is held on the calendar. Reply to offer a slot before confirming.",
      };
    }

    if (appt.service_code === "online" && input.status === "confirmed") {
      const ctx = await loadRonContext(admin, input.appointmentId);
      const gate = canConfirmRonAppointment({
        ronLive: ctx.ronLive,
        eligibility: ctx.session?.eligibility_status,
        quoteAccepted: ctx.quoteAccepted,
        hasReservation: Boolean(appt.reservation_id),
      });
      if (!gate.ok) return gate;
    }

    await admin
      .from("appointments")
      .update({
        status: input.status,
        updated_at: new Date().toISOString(),
        ...(input.status === "cancelled" ? { cancelled_by: "owner" } : {}),
      })
      .eq("id", input.appointmentId);

    if (input.status === "confirmed" && appt.reservation_id) {
      await admin
        .from("reservations")
        .update({ status: "confirmed", hold_expires_at: null })
        .eq("id", appt.reservation_id);
    }
    if (input.status === "cancelled" && appt.reservation_id) {
      await admin
        .from("reservations")
        .update({ status: "cancelled" })
        .eq("id", appt.reservation_id);
    }

    await admin.from("appointment_events").insert({
      appointment_id: input.appointmentId,
      event_type: "status_change",
      from_status: appt.status,
      to_status: input.status,
      actor_user_id: user.id,
    });

    const { data: channel } = await admin
      .from("contact_channels")
      .select("value")
      .eq("contact_id", appt.booker_contact_id)
      .eq("channel_type", "email")
      .maybeSingle();

    const { data: grant } = await admin
      .from("participant_access_grants")
      .select("id")
      .eq("appointment_id", input.appointmentId)
      .is("revoked_at", null)
      .limit(1)
      .maybeSingle();

    if (channel?.value) {
      const template =
        input.status === "confirmed"
          ? "booking_confirmed"
          : input.status === "cancelled"
            ? "booking_cancelled"
            : null;
      if (template) {
        let accessToken = "";
        if (appt.booker_contact_id) {
          try {
            accessToken = await mintAppointmentAccessGrant(admin, {
              appointmentId: input.appointmentId,
              contactId: String(appt.booker_contact_id),
            });
          } catch {
            accessToken = "";
          }
        }
        await enqueueNotification({
          templateKey: template,
          toEmail: channel.value,
          payload: {
            fullName: "Customer",
            appointmentId: input.appointmentId,
            accessToken,
            grantId: grant?.id,
          },
        });
      }
    }

    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Update failed",
    };
  }
}

export async function createAvailabilityExceptionAction(input: {
  day: string;
  isClosed: boolean;
  note?: string;
}) {
  try {
    const { admin } = await requireOwner();
    const { PRIMARY_RESOURCE_ID } = await import("@/lib/config/env");
    const { error } = await admin.from("availability_exceptions").upsert(
      {
        resource_id: PRIMARY_RESOURCE_ID,
        day: input.day,
        is_closed: input.isClosed,
        note: input.note || null,
      },
      { onConflict: "resource_id,day" },
    );
    if (error) return { ok: false as const, error: error.message };
    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed",
    };
  }
}

export async function listFailedNotificationsAction() {
  try {
    const { admin } = await requireOwner();
    const { data, error } = await admin
      .from("notification_jobs")
      .select("id, template_key, to_email, last_error, attempts, created_at, status")
      .eq("status", "failed")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return { ok: false as const, error: error.message, items: [] };
    return { ok: true as const, items: data || [] };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed",
      items: [],
    };
  }
}

export async function listOwnerServicesAction() {
  try {
    const { admin } = await requireOwner();
    const { data, error } = await admin
      .from("services")
      .select("code, name, public_status, ron_gated, active, duration_minutes, buffer_before_minutes, buffer_after_minutes, requires_quote")
      .order("code");
    if (error) return { ok: false as const, error: error.message, items: [] };
    const { data: cap } = await admin
      .from("business_settings")
      .select("value")
      .eq("key", "max_appointments_per_day")
      .maybeSingle();
    const raw = cap?.value;
    const parsed = Number(raw);
    return {
      ok: true as const,
      items: data || [],
      maxPerDay: Number.isFinite(parsed) && parsed > 0 ? parsed : null,
    };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed",
      items: [],
      maxPerDay: null,
    };
  }
}

export async function setServicePublicStatusAction(input: {
  code: string;
  publicStatus: ServicePublicStatus;
  note?: string;
}) {
  try {
    if (
      !(SERVICE_PUBLIC_STATUSES as readonly string[]).includes(input.publicStatus)
    ) {
      return { ok: false as const, error: "Invalid status" };
    }
    const { user, admin } = await requireOwner();
    const { data: current } = await admin
      .from("services")
      .select("public_status")
      .eq("code", input.code)
      .single();
    if (!current) return { ok: false as const, error: "Unknown service" };

    const { error } = await admin
      .from("services")
      .update({
        public_status: input.publicStatus,
        active: input.publicStatus !== "disabled",
      })
      .eq("code", input.code);
    if (error) return { ok: false as const, error: error.message };

    await admin.from("service_status_events").insert({
      service_code: input.code,
      from_status: current.public_status,
      to_status: input.publicStatus,
      actor_user_id: user.id,
      note: input.note || null,
    });
    await admin.from("audit_events").insert({
      actor_user_id: user.id,
      action: "service_status_changed",
      entity_type: "services",
      entity_id: input.code,
      meta: {
        from: current.public_status,
        to: input.publicStatus,
      },
    });

    revalidatePath("/owner/");
    revalidatePath("/");
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed",
    };
  }
}

export async function setMaxAppointmentsPerDayAction(input: {
  maxPerDay: number | null;
}) {
  try {
    const { user, admin } = await requireOwner();
    const value =
      input.maxPerDay === null || input.maxPerDay <= 0 ? 0 : input.maxPerDay;
    const { error } = await admin.from("business_settings").upsert({
      key: "max_appointments_per_day",
      value,
      updated_at: new Date().toISOString(),
    });
    if (error) return { ok: false as const, error: error.message };
    await admin.from("audit_events").insert({
      actor_user_id: user.id,
      action: "max_appointments_per_day",
      entity_type: "business_settings",
      entity_id: "max_appointments_per_day",
      meta: { value },
    });
    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed",
    };
  }
}
