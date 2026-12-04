"use server";

import { z } from "zod";
import {
  confirmMarketing,
  subscribeMarketing,
  unsubscribeMarketing,
} from "@/lib/email/marketing";
import { getSupabaseAdmin, hasSupabaseAdmin } from "@/lib/supabase/admin";
import { allowMarketingAttempt } from "@/lib/booking/rate-limit";

export async function subscribeMarketingAction(
  email: string,
  source = "newsletter_band",
) {
  const parsed = z.string().email().safeParse(email);
  if (!parsed.success) return { ok: false as const, error: "Enter a valid email." };
  if (!allowMarketingAttempt(parsed.data.toLowerCase())) {
    return {
      ok: false as const,
      error: "Too many attempts. Please wait a few minutes and try again.",
    };
  }
  if (!hasSupabaseAdmin()) {
    return { ok: false as const, error: "Mailing list is not configured yet." };
  }
  const admin = getSupabaseAdmin();
  const { data } = await admin
    .from("business_settings")
    .select("value")
    .eq("key", "consent_version")
    .maybeSingle();
  const version = String(data?.value ?? "2026-10-20").replaceAll('"', "");
  const safeSource =
    source === "coming_soon" ? "coming_soon" : "newsletter_band";
  return subscribeMarketing({
    email: parsed.data,
    source: safeSource,
    consentVersion: version,
  });
}

export async function confirmMarketingAction(token: string) {
  const parsed = z.string().min(16).safeParse(token);
  if (!parsed.success) {
    return {
      ok: false as const,
      error:
        "This confirmation link is invalid or was already used. If you already confirmed, you are subscribed. Otherwise sign up again on the homepage.",
    };
  }
  return confirmMarketing(parsed.data);
}

export async function unsubscribeMarketingAction(token: string) {
  const parsed = z.string().min(16).safeParse(token);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid unsubscribe link." };
  }
  return unsubscribeMarketing(parsed.data);
}
