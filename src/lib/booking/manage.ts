import { addMinutes } from "date-fns";
import { BUSINESS_TZ, PRIMARY_RESOURCE_ID, getServerEnv } from "@/lib/config/env";
import { hashToken } from "@/lib/crypto/tokens";
import { getSupabaseAdmin, hasSupabaseAdmin } from "@/lib/supabase/admin";
import { getAvailableSlots } from "@/lib/availability/slots";
import { enqueueNotification } from "@/lib/email/queue";
import { flushNotificationJobs } from "@/lib/email/resend";
import { allowPortalAttempt } from "@/lib/booking/rate-limit";
import { canScheduleService } from "@/lib/booking/catalog";
import {
  canCustomerCancel,
  canCustomerReschedule,
  statusAfterCustomerReschedule,
} from "@/lib/booking/lifecycle";

type GrantContext = {
  admin: ReturnType<typeof getSupabaseAdmin>;
  appointmentId: string;
  contactId: string;
};

async function loadGrant(
  token: string,
): Promise<
  | { ok: true; ctx: GrantContext }
  | { ok: false; error: string }
> {
  if (!hasSupabaseAdmin()) {
    return { ok: false, error: "Backend is not configured." };
  }
  if (!allowPortalAttempt(token.slice(0, 24))) {
    return {
      ok: false,
      error: "Too many attempts. Please wait a few minutes and try again.",
    };
  }
  const admin = getSupabaseAdmin();
  const { data: grant } = await admin
    .from("participant_access_grants")
    .select("appointment_id, contact_id, expires_at, revoked_at")
    .eq("token_hash", hashToken(token))
    .is("revoked_at", null)
    .maybeSingle();
  if (!grant || new Date(grant.expires_at) < new Date()) {
    return { ok: false, error: "This link is expired or invalid." };
  }
  return {
    ok: true,
    ctx: {
      admin,
      appointmentId: grant.appointment_id,
      contactId: grant.contact_id,
    },
  };
}

async function loadContact(admin: GrantContext["admin"], contactId: string) {
  const [{ data: contact }, { data: channel }] = await Promise.all([
    admin.from("contacts").select("full_name").eq("id", contactId).maybeSingle(),
    admin
      .from("contact_channels")
      .select("value")
      .eq("contact_id", contactId)
      .eq("channel_type", "email")
      .maybeSingle(),
  ]);
  return {
    fullName: String(contact?.full_name || "there"),
    email: channel?.value ? String(channel.value) : "",
  };
}

export async function requestCustomerReschedule(input: {
  token: string;
  startsAt: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const loaded = await loadGrant(input.token);
  if (!loaded.ok) return loaded;
  const { admin, appointmentId, contactId } = loaded.ctx;

  const start = new Date(input.startsAt);
  if (Number.isNaN(start.getTime())) {
    return { ok: false, error: "Choose a valid time." };
  }

  const { data: settingsRows } = await admin
    .from("business_settings")
    .select("key, value");
  const settings = Object.fromEntries(
    (settingsRows || []).map((row) => [row.key, row.value]),
  );
  if (settings.customer_reschedule_enabled === false) {
    return {
      ok: false,
      error: "Rescheduling from this page is paused. Call or email the notary.",
    };
  }
  const maxReschedules = Number(settings.max_customer_reschedules ?? 3);
  const holdMinutes = Number(settings.hold_minutes ?? 15);
  const ronLive = settings.ron_live_enabled === true;

  const { data: appt } = await admin
    .from("appointments")
    .select(
      "id, status, service_code, reservation_id, reschedule_count, booker_contact_id, zone_name",
    )
    .eq("id", appointmentId)
    .maybeSingle();
  if (!appt) return { ok: false, error: "Appointment not found." };
  if (!canCustomerReschedule(String(appt.status))) {
    return {
      ok: false,
      error:
        "This request can no longer be rescheduled from the portal. Contact the notary.",
    };
  }
  if (Number(appt.reschedule_count || 0) >= maxReschedules) {
    return {
      ok: false,
      error: "This request has reached the reschedule limit. Contact the notary.",
    };
  }

  const { data: service } = await admin
    .from("services")
    .select("*")
    .eq("code", appt.service_code)
    .single();
  if (!service) return { ok: false, error: "Unknown service." };
  if (!canScheduleService(service, ronLive)) {
    return {
      ok: false,
      error:
        "Live times are not open for this service. Wait for the notary to offer a slot, or cancel this request.",
    };
  }

  const dateLocal = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(start);

  const availability = await getAvailableSlots({
    serviceCode: String(appt.service_code),
    dateLocal,
    ignoreReservationId: appt.reservation_id || undefined,
  });
  const slot = availability.slots.find((item) => item.startsAt === start.toISOString());
  if (!slot) {
    return {
      ok: false,
      error: availability.error || "That time is no longer available. Choose another slot.",
    };
  }

  const before = Number(service.buffer_before_minutes) || 0;
  const after = Number(service.buffer_after_minutes) || 0;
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
          : "Could not hold that time. Please try again.",
    };
  }

  const previousReservationId = appt.reservation_id as string | null;
  if (previousReservationId) {
    await admin
      .from("reservations")
      .update({ status: "released" })
      .eq("id", previousReservationId);
  }

  const nextStatus = statusAfterCustomerReschedule(String(appt.status));
  const now = new Date().toISOString();
  const { error: apptErr } = await admin
    .from("appointments")
    .update({
      reservation_id: reservation.id,
      status: nextStatus,
      reschedule_count: Number(appt.reschedule_count || 0) + 1,
      updated_at: now,
    })
    .eq("id", appt.id);
  if (apptErr) {
    await admin.from("reservations").update({ status: "released" }).eq("id", reservation.id);
    return { ok: false, error: "Could not save the new time." };
  }

  await admin.from("reschedule_requests").insert({
    appointment_id: appt.id,
    from_reservation_id: previousReservationId,
    to_reservation_id: reservation.id,
    requested_starts_at: apptStart.toISOString(),
    requested_ends_at: apptEnd.toISOString(),
    status: "applied",
    note: "customer_portal",
  });

  await admin.from("appointment_events").insert({
    appointment_id: appt.id,
    event_type: "reschedule",
    from_status: appt.status,
    to_status: nextStatus,
    evidence: "customer_reschedule_hold",
  });

  const person = await loadContact(admin, contactId);
  const startsDisplay = new Date(slot.startsAt).toLocaleString("en-US", {
    timeZone: BUSINESS_TZ,
    dateStyle: "full",
    timeStyle: "short",
  });

  if (person.email) {
    await enqueueNotification({
      templateKey: "booking_rescheduled",
      toEmail: person.email,
      payload: {
        fullName: person.fullName,
        startsAt: `${startsDisplay} ET`,
        accessToken: input.token,
        status: nextStatus,
      },
    });
  }
  await enqueueNotification({
    templateKey: "owner_reschedule_request",
    toEmail: getServerEnv().ownerNotifyEmail,
    payload: {
      fullName: person.fullName,
      email: person.email,
      appointmentId: appt.id,
      startsAt: `${startsDisplay} ET`,
      status: nextStatus,
      zone: appt.zone_name,
      service: appt.service_code,
    },
  });
  await flushNotificationJobs(8);

  return { ok: true };
}

export async function requestCustomerCancel(input: {
  token: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const loaded = await loadGrant(input.token);
  if (!loaded.ok) return loaded;
  const { admin, appointmentId, contactId } = loaded.ctx;

  const { data: appt } = await admin
    .from("appointments")
    .select("id, status, reservation_id")
    .eq("id", appointmentId)
    .maybeSingle();
  if (!appt) return { ok: false, error: "Appointment not found." };
  if (!canCustomerCancel(String(appt.status))) {
    return {
      ok: false,
      error: "This request can no longer be cancelled from the portal.",
    };
  }

  const now = new Date().toISOString();
  if (appt.reservation_id) {
    await admin
      .from("reservations")
      .update({ status: "cancelled" })
      .eq("id", appt.reservation_id);
  }

  const { error } = await admin
    .from("appointments")
    .update({
      status: "cancelled",
      cancelled_by: "customer",
      updated_at: now,
    })
    .eq("id", appt.id);
  if (error) return { ok: false, error: error.message };

  await admin.from("appointment_events").insert({
    appointment_id: appt.id,
    event_type: "status_change",
    from_status: appt.status,
    to_status: "cancelled",
    evidence: "customer_cancelled",
  });

  const person = await loadContact(admin, contactId);
  if (person.email) {
    await enqueueNotification({
      templateKey: "booking_cancelled",
      toEmail: person.email,
      payload: { fullName: person.fullName, accessToken: input.token },
    });
  }
  await enqueueNotification({
    templateKey: "owner_new_request",
    toEmail: getServerEnv().ownerNotifyEmail,
    payload: {
      fullName: person.fullName,
      email: person.email,
      appointmentId: appt.id,
      status: "cancelled",
      startsAt: "customer cancelled",
      service: "request",
      kindLabel: "Cancellation",
    },
  });
  await flushNotificationJobs(8);

  return { ok: true };
}
