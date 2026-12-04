"use server";

import {
  createBookingRequest,
  bookingRequestSchema,
  type BookingResult,
} from "@/lib/booking/create-request";
import { getAvailableSlots, type Slot } from "@/lib/availability/slots";
import { hasSupabaseAdmin } from "@/lib/supabase/admin";
import {
  resolvePublicStatus,
  type ServicePublicStatus,
} from "@/lib/booking/catalog";

export async function fetchAvailabilityAction(input: {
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
  try {
    if (!hasSupabaseAdmin()) {
      return {
        slots: [],
        ronBlocked: input.serviceCode === "online",
        bookable: false,
        error: "Availability requires Supabase configuration.",
      };
    }
    return await getAvailableSlots(input);
  } catch (err) {
    return {
      slots: [],
      ronBlocked: false,
      bookable: false,
      error: err instanceof Error ? err.message : "Availability lookup failed",
    };
  }
}

export async function fetchServiceStatusesAction(): Promise<
  Record<string, ServicePublicStatus>
> {
  try {
    if (!hasSupabaseAdmin()) return {};
    const { getSupabaseAdmin } = await import("@/lib/supabase/admin");
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("services")
      .select("code, public_status, ron_gated, active");
    const out: Record<string, ServicePublicStatus> = {};
    for (const row of data || []) {
      out[row.code] = resolvePublicStatus(row);
    }
    return out;
  } catch {
    return {};
  }
}

export async function submitBookingAction(
  raw: unknown,
): Promise<BookingResult> {
  try {
    const parsed = bookingRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message || "Invalid input" };
    }
    return await createBookingRequest(parsed.data);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Booking failed",
    };
  }
}

export async function getRonLiveFlagAction(): Promise<boolean> {
  try {
    if (!hasSupabaseAdmin()) return false;
    const { getSupabaseAdmin } = await import("@/lib/supabase/admin");
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("business_settings")
      .select("value")
      .eq("key", "ron_live_enabled")
      .maybeSingle();
    return data?.value === true;
  } catch {
    return false;
  }
}
