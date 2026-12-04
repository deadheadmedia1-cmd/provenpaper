"use server";

import { revalidatePath } from "next/cache";
import { PRIMARY_RESOURCE_ID } from "@/lib/config/env";
import { requireOwner } from "@/lib/owner/auth";
import { computeOwnerMetrics } from "@/lib/owner/metrics";
import {
  isPriceCategory,
  notarialCapError,
  quoteTotalCents,
  type PriceCategory,
} from "@/lib/pricing/rules";
import { mintAppointmentAccessGrant } from "@/lib/booking/access";
import { enqueueNotification } from "@/lib/email/queue";

function fail(error: unknown) {
  return {
    ok: false as const,
    error: error instanceof Error ? error.message : "Request failed",
  };
}

export async function listOwnerMetricsAction(input?: { days?: number }) {
  try {
    const { admin } = await requireOwner();
    const days = input?.days && input.days > 0 ? Math.min(input.days, 365) : 30;
    const to = new Date();
    const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000);
    const prevFrom = new Date(from.getTime() - days * 24 * 60 * 60 * 1000);

    const [{ data: appointments }, { data: quotes }, { data: payments }] =
      await Promise.all([
        admin
          .from("appointments")
          .select(
            "status, service_code, zone_name, estimate_cents, created_at, booker_contact_id",
          )
          .gte("created_at", prevFrom.toISOString())
          .limit(2000),
        admin
          .from("quotes")
          .select("status, total_cents, created_at")
          .gte("created_at", prevFrom.toISOString())
          .limit(2000),
        admin
          .from("payments")
          .select("status, amount_cents, created_at")
          .gte("created_at", prevFrom.toISOString())
          .limit(2000),
      ]);

    const current = computeOwnerMetrics({
      appointments: appointments || [],
      quotes: quotes || [],
      payments: payments || [],
      fromIso: from.toISOString(),
      toIso: to.toISOString(),
    });
    const previous = computeOwnerMetrics({
      appointments: appointments || [],
      quotes: quotes || [],
      payments: payments || [],
      fromIso: prevFrom.toISOString(),
      toIso: from.toISOString(),
    });
    return { ok: true as const, days, current, previous };
  } catch (error) {
    return { ...fail(error), current: null, previous: null, days: 30 };
  }
}

export async function listOwnerCustomersAction() {
  try {
    const { admin } = await requireOwner();
    const { data, error } = await admin
      .from("contacts")
      .select(
        "id, full_name, created_at, contact_channels(channel_type, value, is_primary)",
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) return { ok: false as const, error: error.message, items: [] };
    return { ok: true as const, items: data || [] };
  } catch (error) {
    return { ...fail(error), items: [] };
  }
}

export async function listOwnerPaymentsAction() {
  try {
    const { admin } = await requireOwner();
    const { data, error } = await admin
      .from("payments")
      .select(
        "id, appointment_id, quote_id, provider, amount_cents, status, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return { ok: false as const, error: error.message, items: [] };
    return {
      ok: true as const,
      items: data || [],
      chargingOff: process.env.STRIPE_LIVE_CHARGING !== "true",
    };
  } catch (error) {
    return { ...fail(error), items: [], chargingOff: true };
  }
}

export async function listAvailabilityAction() {
  try {
    const { admin } = await requireOwner();
    const [{ data: rules, error: rulesError }, { data: exceptions, error: exError }] =
      await Promise.all([
        admin
          .from("availability_rules")
          .select("id, weekday, start_local, end_local")
          .eq("resource_id", PRIMARY_RESOURCE_ID)
          .order("weekday", { ascending: true })
          .order("start_local", { ascending: true }),
        admin
          .from("availability_exceptions")
          .select("id, day, is_closed, start_local, end_local, note")
          .eq("resource_id", PRIMARY_RESOURCE_ID)
          .order("day", { ascending: false })
          .limit(90),
      ]);
    if (rulesError) return { ok: false as const, error: rulesError.message, rules: [], exceptions: [] };
    if (exError) return { ok: false as const, error: exError.message, rules: [], exceptions: [] };
    return {
      ok: true as const,
      rules: rules || [],
      exceptions: exceptions || [],
    };
  } catch (error) {
    return { ...fail(error), rules: [], exceptions: [] };
  }
}

export async function saveAvailabilityRuleAction(input: {
  id?: string;
  weekday: number;
  startLocal: string;
  endLocal: string;
}) {
  try {
    const { admin } = await requireOwner();
    if (input.weekday < 0 || input.weekday > 6) {
      return { ok: false as const, error: "Weekday must be 0–6." };
    }
    if (!input.startLocal || !input.endLocal || input.startLocal >= input.endLocal) {
      return { ok: false as const, error: "End time must be after start time." };
    }
    const row = {
      resource_id: PRIMARY_RESOURCE_ID,
      weekday: input.weekday,
      start_local: input.startLocal,
      end_local: input.endLocal,
    };
    const query = input.id
      ? admin.from("availability_rules").update(row).eq("id", input.id)
      : admin.from("availability_rules").insert(row);
    const { error } = await query;
    if (error) return { ok: false as const, error: error.message };
    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteAvailabilityRuleAction(id: string) {
  try {
    const { admin } = await requireOwner();
    const { error } = await admin
      .from("availability_rules")
      .delete()
      .eq("id", id)
      .eq("resource_id", PRIMARY_RESOURCE_ID);
    if (error) return { ok: false as const, error: error.message };
    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function saveAvailabilityExceptionAction(input: {
  day: string;
  isClosed: boolean;
  startLocal?: string;
  endLocal?: string;
  note?: string;
}) {
  try {
    const { admin } = await requireOwner();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.day)) {
      return { ok: false as const, error: "Use a valid date." };
    }
    if (!input.isClosed && input.startLocal && input.endLocal && input.startLocal >= input.endLocal) {
      return { ok: false as const, error: "Override end must be after start." };
    }
    const { error } = await admin.from("availability_exceptions").upsert(
      {
        resource_id: PRIMARY_RESOURCE_ID,
        day: input.day,
        is_closed: input.isClosed,
        start_local: input.isClosed ? null : input.startLocal || null,
        end_local: input.isClosed ? null : input.endLocal || null,
        note: input.note || null,
      },
      { onConflict: "resource_id,day" },
    );
    if (error) return { ok: false as const, error: error.message };
    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteAvailabilityExceptionAction(id: string) {
  try {
    const { admin } = await requireOwner();
    const { error } = await admin
      .from("availability_exceptions")
      .delete()
      .eq("id", id)
      .eq("resource_id", PRIMARY_RESOURCE_ID);
    if (error) return { ok: false as const, error: error.message };
    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function listPriceRulesAction() {
  try {
    const { admin } = await requireOwner();
    const { data, error } = await admin
      .from("service_prices")
      .select("id, service_code, label, amount_cents, per_act, active, category")
      .order("service_code")
      .order("label");
    if (error) return { ok: false as const, error: error.message, items: [] };
    return { ok: true as const, items: data || [] };
  } catch (error) {
    return { ...fail(error), items: [] };
  }
}

export async function savePriceRuleAction(input: {
  id?: string;
  serviceCode: string;
  label: string;
  amountCents: number;
  perAct: boolean;
  active: boolean;
  category: PriceCategory;
}) {
  try {
    const { user, admin } = await requireOwner();
    const label = input.label.trim();
    if (!label) return { ok: false as const, error: "Label is required." };
    if (!isPriceCategory(input.category)) {
      return { ok: false as const, error: "Unknown price category." };
    }
    if (!Number.isFinite(input.amountCents) || input.amountCents < 0) {
      return { ok: false as const, error: "Amount must be zero or more." };
    }
    const capError = notarialCapError({
      serviceCode: input.serviceCode,
      category: input.category,
      perAct: input.perAct,
      amountCents: Math.round(input.amountCents),
    });
    if (capError) return { ok: false as const, error: capError };

    const row = {
      service_code: input.serviceCode,
      label,
      amount_cents: Math.round(input.amountCents),
      per_act: input.perAct,
      active: input.active,
      category: input.category,
    };
    const query = input.id
      ? admin.from("service_prices").update(row).eq("id", input.id)
      : admin.from("service_prices").insert(row);
    const { error } = await query;
    if (error) return { ok: false as const, error: error.message };
    await admin.from("audit_events").insert({
      actor_user_id: user.id,
      action: input.id ? "price_rule_updated" : "price_rule_created",
      entity_type: "service_prices",
      entity_id: input.id || input.serviceCode,
      meta: row,
    });
    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function listOwnerQuotesAction() {
  try {
    const { admin } = await requireOwner();
    const { data, error } = await admin
      .from("quotes")
      .select(
        "id, appointment_id, status, total_cents, note, sent_at, responded_at, created_at, quote_items(id, label, amount_cents, quantity, category), appointments(id, service_code, status, zone_name, act_count, booker_contact_id, contacts:booker_contact_id(full_name))",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return { ok: false as const, error: error.message, items: [] };
    return { ok: true as const, items: data || [] };
  } catch (error) {
    return { ...fail(error), items: [] };
  }
}

export async function saveQuoteDraftAction(input: {
  quoteId?: string;
  appointmentId: string;
  note?: string;
  items: Array<{
    label: string;
    amountCents: number;
    quantity: number;
    category: PriceCategory;
  }>;
}) {
  try {
    const { user, admin } = await requireOwner();
    const items = input.items
      .map((item) => ({
        label: item.label.trim(),
        amount_cents: Math.round(item.amountCents),
        quantity: Math.max(1, Math.round(item.quantity) || 1),
        category: item.category,
      }))
      .filter((item) => item.label && item.amount_cents >= 0);
    if (!items.length) {
      return { ok: false as const, error: "Add at least one quote line." };
    }
    for (const item of items) {
      if (!isPriceCategory(item.category)) {
        return { ok: false as const, error: `Invalid category on ${item.label}.` };
      }
    }

    const { data: appt } = await admin
      .from("appointments")
      .select("id, service_code, status")
      .eq("id", input.appointmentId)
      .maybeSingle();
    if (!appt) return { ok: false as const, error: "Appointment not found." };

    for (const item of items) {
      const capError = notarialCapError({
        serviceCode: String(appt.service_code),
        category: item.category,
        perAct: true,
        amountCents: item.amount_cents,
      });
      if (capError) return { ok: false as const, error: capError };
    }

    const total = quoteTotalCents(items);
    let quoteId = input.quoteId;
    if (quoteId) {
      const { data: existing } = await admin
        .from("quotes")
        .select("id, status")
        .eq("id", quoteId)
        .eq("appointment_id", input.appointmentId)
        .maybeSingle();
      if (!existing) return { ok: false as const, error: "Quote not found." };
      if (existing.status === "accepted") {
        return { ok: false as const, error: "Accepted quotes cannot be rewritten. Void and send a new one." };
      }
      const { error } = await admin
        .from("quotes")
        .update({
          total_cents: total,
          note: input.note?.trim() || null,
          status: existing.status === "sent" ? "sent" : "draft",
        })
        .eq("id", quoteId);
      if (error) return { ok: false as const, error: error.message };
      await admin.from("quote_items").delete().eq("quote_id", quoteId);
    } else {
      const { data: created, error } = await admin
        .from("quotes")
        .insert({
          appointment_id: input.appointmentId,
          status: "draft",
          total_cents: total,
          note: input.note?.trim() || null,
        })
        .select("id")
        .single();
      if (error || !created) {
        return { ok: false as const, error: error?.message || "Could not save quote." };
      }
      quoteId = created.id;
    }

    const { error: itemError } = await admin.from("quote_items").insert(
      items.map((item) => ({
        quote_id: quoteId,
        label: item.label,
        amount_cents: item.amount_cents,
        quantity: item.quantity,
        category: item.category,
      })),
    );
    if (itemError) return { ok: false as const, error: itemError.message };

    await admin.from("audit_events").insert({
      actor_user_id: user.id,
      action: "quote_draft_saved",
      entity_type: "quotes",
      entity_id: quoteId,
      meta: { total_cents: total, lines: items.length },
    });
    revalidatePath("/owner/");
    return { ok: true as const, quoteId };
  } catch (error) {
    return fail(error);
  }
}

export async function sendQuoteAction(quoteId: string) {
  try {
    const { user, admin } = await requireOwner();
    const { data: quote } = await admin
      .from("quotes")
      .select(
        "id, status, total_cents, note, appointment_id, quote_items(label, amount_cents, quantity, category)",
      )
      .eq("id", quoteId)
      .maybeSingle();
    if (!quote) return { ok: false as const, error: "Quote not found." };
    if (quote.status === "accepted") {
      return { ok: false as const, error: "This quote is already accepted." };
    }

    const { data: appt } = await admin
      .from("appointments")
      .select("id, status, booker_contact_id, service_code")
      .eq("id", quote.appointment_id)
      .single();
    if (!appt?.booker_contact_id) {
      return { ok: false as const, error: "Appointment is missing a booker." };
    }

    const { data: channel } = await admin
      .from("contact_channels")
      .select("value")
      .eq("contact_id", appt.booker_contact_id)
      .eq("channel_type", "email")
      .maybeSingle();
    if (!channel?.value) {
      return { ok: false as const, error: "No email on file for this customer." };
    }

    const { data: contact } = await admin
      .from("contacts")
      .select("full_name")
      .eq("id", appt.booker_contact_id)
      .maybeSingle();

    const accessToken = await mintAppointmentAccessGrant(admin, {
      appointmentId: appt.id,
      contactId: appt.booker_contact_id,
    });

    const now = new Date().toISOString();
    const { error } = await admin
      .from("quotes")
      .update({ status: "sent", sent_at: now })
      .eq("id", quoteId);
    if (error) return { ok: false as const, error: error.message };

    await admin
      .from("appointments")
      .update({ status: "quote_sent", updated_at: now })
      .eq("id", appt.id);
    await admin.from("appointment_events").insert({
      appointment_id: appt.id,
      event_type: "status_change",
      from_status: appt.status,
      to_status: "quote_sent",
      actor_user_id: user.id,
      evidence: `quote:${quoteId}`,
    });

    const items = Array.isArray(quote.quote_items) ? quote.quote_items : [];
    await enqueueNotification({
      templateKey: "quote_sent",
      toEmail: channel.value,
      payload: {
        fullName: contact?.full_name || "there",
        appointmentId: appt.id,
        accessToken,
        totalCents: quote.total_cents,
        note: quote.note || "",
        items,
      },
    });

    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function voidQuoteAction(quoteId: string) {
  try {
    const { user, admin } = await requireOwner();
    const { data: quote } = await admin
      .from("quotes")
      .select("id, status, appointment_id")
      .eq("id", quoteId)
      .maybeSingle();
    if (!quote) return { ok: false as const, error: "Quote not found." };
    if (quote.status === "accepted") {
      return { ok: false as const, error: "Accepted quotes stay on the record. Send a new quote if needed." };
    }
    const { error } = await admin
      .from("quotes")
      .update({ status: "void" })
      .eq("id", quoteId);
    if (error) return { ok: false as const, error: error.message };
    await admin.from("audit_events").insert({
      actor_user_id: user.id,
      action: "quote_voided",
      entity_type: "quotes",
      entity_id: quoteId,
      meta: {},
    });
    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function listOwnerSettingsAction() {
  try {
    const { admin } = await requireOwner();
    const { data } = await admin.from("business_settings").select("key, value");
    const map = Object.fromEntries((data || []).map((row) => [row.key, row.value]));
    return {
      ok: true as const,
      settings: {
        minNoticeHours: Number(map.min_notice_hours ?? 4),
        holdMinutes: Number(map.hold_minutes ?? 15),
        maxPerDay: Number(map.max_appointments_per_day ?? 0),
        bookingHorizonDays: Number(map.booking_horizon_days ?? 45),
        timezone: String(map.timezone ?? "America/New_York").replaceAll('"', ""),
        ronLive: map.ron_live_enabled === true,
        indexing: process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true",
        stripeLiveCharging: process.env.STRIPE_LIVE_CHARGING === "true",
        businessAccounts: map.business_accounts_enabled === true,
        customerReschedule: map.customer_reschedule_enabled !== false,
      },
    };
  } catch (error) {
    return { ...fail(error), settings: null };
  }
}

export async function saveOwnerSettingsAction(input: {
  minNoticeHours: number;
  holdMinutes: number;
  maxPerDay: number | null;
  bookingHorizonDays: number;
}) {
  try {
    const { user, admin } = await requireOwner();
    const rows = [
      { key: "min_notice_hours", value: Math.max(0, Math.round(input.minNoticeHours)) },
      { key: "hold_minutes", value: Math.max(5, Math.round(input.holdMinutes)) },
      {
        key: "max_appointments_per_day",
        value:
          input.maxPerDay === null || input.maxPerDay <= 0
            ? 0
            : Math.round(input.maxPerDay),
      },
      {
        key: "booking_horizon_days",
        value: Math.min(180, Math.max(7, Math.round(input.bookingHorizonDays))),
      },
    ];
    for (const row of rows) {
      const { error } = await admin.from("business_settings").upsert({
        key: row.key,
        value: row.value,
        updated_at: new Date().toISOString(),
      });
      if (error) return { ok: false as const, error: error.message };
    }
    await admin.from("audit_events").insert({
      actor_user_id: user.id,
      action: "owner_settings_saved",
      entity_type: "business_settings",
      entity_id: "booking_windows",
      meta: input,
    });
    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function saveServiceTimingAction(input: {
  code: string;
  durationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
}) {
  try {
    const { user, admin } = await requireOwner();
    const { error } = await admin
      .from("services")
      .update({
        duration_minutes: Math.max(15, Math.round(input.durationMinutes)),
        buffer_before_minutes: Math.max(0, Math.round(input.bufferBeforeMinutes)),
        buffer_after_minutes: Math.max(0, Math.round(input.bufferAfterMinutes)),
      })
      .eq("code", input.code);
    if (error) return { ok: false as const, error: error.message };
    await admin.from("audit_events").insert({
      actor_user_id: user.id,
      action: "service_timing_saved",
      entity_type: "services",
      entity_id: input.code,
      meta: input,
    });
    revalidatePath("/owner/");
    return { ok: true as const };
  } catch (error) {
    return fail(error);
  }
}

export async function listCalendarReservationsAction(input: { from: string; to: string }) {
  try {
    const { admin } = await requireOwner();
    const { data, error } = await admin
      .from("reservations")
      .select("id, starts_at, ends_at, status, hold_expires_at, appointments(id, service_code, status, zone_name)")
      .eq("resource_id", PRIMARY_RESOURCE_ID)
      .gte("starts_at", input.from)
      .lte("starts_at", input.to)
      .in("status", ["hold", "confirmed"])
      .order("starts_at");
    if (error) return { ok: false as const, error: error.message, items: [] };
    return { ok: true as const, items: data || [] };
  } catch (error) {
    return { ...fail(error), items: [] };
  }
}
