import { addMinutes, format, parse } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { BUSINESS_TZ, PRIMARY_RESOURCE_ID } from "@/lib/config/env";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { occupancyOnLocalDay } from "@/lib/availability/occupancy";
import { releaseExpiredHolds } from "@/lib/availability/holds";
import { enumerateWindowSlots } from "@/lib/availability/windows";
import {
  canScheduleService,
  resolvePublicStatus,
  type ServicePublicStatus,
} from "@/lib/booking/catalog";

export type Slot = {
  startsAt: string;
  endsAt: string;
  label: string;
};

export async function getAvailableSlots(params: {
  serviceCode: string;
  dateLocal: string;
  ignoreReservationId?: string;
}): Promise<{
  slots: Slot[];
  ronBlocked: boolean;
  error?: string;
  serviceStatus?: ServicePublicStatus;
  bookable?: boolean;
}> {
  await releaseExpiredHolds();
  const admin = getSupabaseAdmin();
  const { data: settings } = await admin
    .from("business_settings")
    .select("key, value");
  const map = Object.fromEntries((settings || []).map((s) => [s.key, s.value]));
  const ronLive = map.ron_live_enabled === true;
  const minNoticeHours = Number(map.min_notice_hours ?? 4);
  const holdMinutes = Number(map.hold_minutes ?? 15);
  const maxPerDay = Number(map.max_appointments_per_day ?? 0);
  const horizonDays = Number(map.booking_horizon_days ?? 45);

  const { data: service } = await admin
    .from("services")
    .select("*")
    .eq("code", params.serviceCode)
    .single();

  if (!service) return { slots: [], ronBlocked: false, error: "Unknown service" };
  const serviceStatus = resolvePublicStatus(service);
  if (service.ron_gated && !ronLive) {
    return {
      slots: [],
      ronBlocked: true,
      serviceStatus,
      bookable: false,
      error: "Online notarization is coming soon.",
    };
  }
  if (!canScheduleService(service, ronLive)) {
    return {
      slots: [],
      ronBlocked: false,
      serviceStatus,
      bookable: false,
      error:
        serviceStatus === "in_training"
          ? "This service is in training. Request a custom quote instead of a live time."
          : "Scheduled appointments are not open for this service yet.",
    };
  }

  const weekday = toZonedTime(
    fromZonedTime(`${params.dateLocal}T12:00:00`, BUSINESS_TZ),
    BUSINESS_TZ,
  ).getDay();

  const { data: exception } = await admin
    .from("availability_exceptions")
    .select("*")
    .eq("resource_id", PRIMARY_RESOURCE_ID)
    .eq("day", params.dateLocal)
    .maybeSingle();

  if (exception?.is_closed) {
    return { slots: [], ronBlocked: false };
  }

  const windows: Array<{ start: Date; end: Date }> = [];
  if (exception && !exception.is_closed && exception.start_local && exception.end_local) {
    windows.push({
      start: fromZonedTime(
        `${params.dateLocal}T${String(exception.start_local).slice(0, 8)}`,
        BUSINESS_TZ,
      ),
      end: fromZonedTime(
        `${params.dateLocal}T${String(exception.end_local).slice(0, 8)}`,
        BUSINESS_TZ,
      ),
    });
  } else {
    const { data: rules } = await admin
      .from("availability_rules")
      .select("*")
      .eq("resource_id", PRIMARY_RESOURCE_ID)
      .eq("weekday", weekday);
    for (const rule of rules || []) {
      windows.push({
        start: fromZonedTime(
          `${params.dateLocal}T${String(rule.start_local).slice(0, 8)}`,
          BUSINESS_TZ,
        ),
        end: fromZonedTime(
          `${params.dateLocal}T${String(rule.end_local).slice(0, 8)}`,
          BUSINESS_TZ,
        ),
      });
    }
  }
  if (!windows.length) return { slots: [], ronBlocked: false, serviceStatus, bookable: true };

  const now = new Date();
  const earliest = addMinutes(now, minNoticeHours * 60);
  const horizonEnd = addMinutes(now, Math.max(1, horizonDays) * 24 * 60);
  const rangeStart = new Date(
    Math.min(...windows.map((w) => w.start.getTime())) - 24 * 60 * 60 * 1000,
  );
  const rangeEnd = new Date(
    Math.max(...windows.map((w) => w.end.getTime())) + 24 * 60 * 60 * 1000,
  );

  const { data: reservations } = await admin
    .from("reservations")
    .select("id, starts_at, ends_at, status, hold_expires_at")
    .eq("resource_id", PRIMARY_RESOURCE_ID)
    .in("status", ["hold", "confirmed"])
    .lt("starts_at", rangeEnd.toISOString())
    .gt("ends_at", rangeStart.toISOString());

  const active = (reservations || []).filter((r) => {
    if (params.ignoreReservationId && r.id === params.ignoreReservationId) {
      return false;
    }
    if (r.status === "confirmed") return true;
    if (r.status === "hold") {
      return r.hold_expires_at && new Date(r.hold_expires_at) > now;
    }
    return false;
  });

  if (
    Number.isFinite(maxPerDay) &&
    maxPerDay > 0 &&
    occupancyOnLocalDay(active, params.dateLocal, BUSINESS_TZ, now) >= maxPerDay
  ) {
    return {
      slots: [],
      ronBlocked: false,
      serviceStatus,
      bookable: true,
    };
  }

  const enumerated = enumerateWindowSlots({
    windows,
    durationMinutes: Number(service.duration_minutes) || 60,
    stepMinutes: 30,
    bufferBeforeMinutes: Number(service.buffer_before_minutes) || 0,
    bufferAfterMinutes: Number(service.buffer_after_minutes) || 0,
    earliest,
    busy: active.map((row) => ({
      start: new Date(row.starts_at),
      end: new Date(row.ends_at),
    })),
  });

  const slots: Slot[] = enumerated
    .filter((slot) => slot.startsAt.getTime() <= horizonEnd.getTime())
    .map((slot) => ({
      startsAt: slot.startsAt.toISOString(),
      endsAt: slot.endsAt.toISOString(),
      label: format(toZonedTime(slot.startsAt, BUSINESS_TZ), "h:mm a"),
    }));

  void holdMinutes;
  return { slots, ronBlocked: false, serviceStatus, bookable: true };
}

export function parseLocalTimeLabel(dateLocal: string, label: string): Date | null {
  try {
    const parsed = parse(label, "h:mm a", new Date());
    const hh = format(parsed, "HH:mm:ss");
    return fromZonedTime(`${dateLocal}T${hh}`, BUSINESS_TZ);
  } catch {
    return null;
  }
}
