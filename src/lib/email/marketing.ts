import { generateToken, hashToken } from "@/lib/crypto/tokens";
import { getServerEnv } from "@/lib/config/env";
import { getSupabaseAdmin, hasSupabaseAdmin } from "@/lib/supabase/admin";
import { enqueueNotification } from "@/lib/email/queue";
import { flushNotificationJobs } from "@/lib/email/resend";

export async function subscribeMarketing(params: {
  email: string;
  source: string;
  consentVersion: string;
  ip?: string;
  userAgent?: string;
}) {
  if (!hasSupabaseAdmin()) {
    return { ok: false as const, error: "Backend not configured" };
  }
  const admin = getSupabaseAdmin();
  const email = params.email.toLowerCase().trim();

  const { data: suppressed } = await admin
    .from("suppression_entries")
    .select("email")
    .eq("email", email)
    .maybeSingle();
  if (suppressed) {
    return { ok: false as const, error: "This email is on the suppression list." };
  }

  const confirmToken = generateToken();
  const unsubscribeToken = generateToken();

  const { error } = await admin.from("marketing_subscriptions").upsert(
    {
      email,
      status: "pending",
      confirm_token_hash: hashToken(confirmToken),
      unsubscribe_token_hash: hashToken(unsubscribeToken),
      source: params.source,
      confirmed_at: null,
    },
    { onConflict: "email" },
  );
  if (error) return { ok: false as const, error: error.message };

  await admin.from("consent_events").insert({
    email,
    consent_version: params.consentVersion,
    action: "opt_in_request",
    source: params.source,
    ip: params.ip || null,
    user_agent: params.userAgent || null,
  });

  await enqueueNotification({
    templateKey: "marketing_confirm",
    toEmail: email,
    payload: { confirmToken, fullName: "" },
  });

  await enqueueNotification({
    templateKey: "owner_mailing_list_join",
    toEmail: getServerEnv().ownerNotifyEmail,
    payload: { email, source: params.source },
  });
  await flushNotificationJobs(8);

  return { ok: true as const };
}

export async function confirmMarketing(token: string) {
  if (!hasSupabaseAdmin()) return { ok: false as const, error: "Backend not configured" };
  const admin = getSupabaseAdmin();
  const tokenHash = hashToken(token);
  const { data: sub } = await admin
    .from("marketing_subscriptions")
    .select("*")
    .eq("confirm_token_hash", tokenHash)
    .maybeSingle();
  if (!sub) {
    return {
      ok: false as const,
      error:
        "This confirmation link is invalid or was already used. If you already confirmed, you are subscribed. Otherwise sign up again on the homepage.",
    };
  }

  if (sub.status === "confirmed") {
    return { ok: true as const, email: sub.email as string };
  }

  await admin
    .from("marketing_subscriptions")
    .update({
      status: "confirmed",
      confirmed_at: new Date().toISOString(),
      confirm_token_hash: null,
    })
    .eq("id", sub.id);

  await admin.from("consent_events").insert({
    email: sub.email,
    consent_version: "2026-10-20",
    action: "confirmed",
    source: "confirm_link",
  });

  return { ok: true as const, email: sub.email as string };
}

export async function unsubscribeMarketing(token: string) {
  if (!hasSupabaseAdmin()) return { ok: false as const, error: "Backend not configured" };
  const admin = getSupabaseAdmin();
  const tokenHash = hashToken(token);
  const { data: sub } = await admin
    .from("marketing_subscriptions")
    .select("*")
    .eq("unsubscribe_token_hash", tokenHash)
    .maybeSingle();
  if (!sub) return { ok: false as const, error: "Invalid unsubscribe link." };

  await admin
    .from("marketing_subscriptions")
    .update({ status: "unsubscribed" })
    .eq("id", sub.id);
  await admin.from("suppression_entries").upsert({
    email: sub.email,
    reason: "unsubscribe",
  });
  await admin.from("consent_events").insert({
    email: sub.email,
    consent_version: "2026-10-20",
    action: "unsubscribe",
    source: "unsubscribe_link",
  });

  return { ok: true as const, email: sub.email as string };
}
