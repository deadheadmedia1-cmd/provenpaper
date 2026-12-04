import { getSupabaseAdmin, hasSupabaseAdmin } from "@/lib/supabase/admin";

export async function enqueueNotification(params: {
  templateKey: string;
  toEmail: string;
  payload: Record<string, unknown>;
  scheduledFor?: Date;
}) {
  if (!hasSupabaseAdmin()) {
    console.warn("[email] Supabase not configured; skipped enqueue", params.templateKey);
    return null;
  }
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("notification_jobs")
    .insert({
      template_key: params.templateKey,
      to_email: params.toEmail.toLowerCase(),
      payload: params.payload,
      scheduled_for: (params.scheduledFor || new Date()).toISOString(),
      status: "pending",
    })
    .select("id")
    .single();
  if (error) {
    console.error("[email] enqueue failed", error.message);
    return null;
  }
  return data.id as string;
}
