import { Resend } from "resend";
import { getServerEnv } from "@/lib/config/env";
import { getSupabaseAdmin, hasSupabaseAdmin } from "@/lib/supabase/admin";
import { renderTemplate } from "@/lib/email/templates";

export async function processNotificationJobs(limit = 20) {
  if (!hasSupabaseAdmin()) {
    return { processed: 0, error: "Supabase not configured" };
  }
  const env = getServerEnv();
  if (!env.resendApiKey) {
    return { processed: 0, error: "RESEND_API_KEY not configured" };
  }

  const admin = getSupabaseAdmin();
  const resend = new Resend(env.resendApiKey);
  const now = new Date().toISOString();

  const { data: jobs, error } = await admin
    .from("notification_jobs")
    .select("*")
    .eq("status", "pending")
    .lte("scheduled_for", now)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) return { processed: 0, error: error.message };
  if (!jobs?.length) return { processed: 0 };

  let processed = 0;
  for (const job of jobs) {
    await admin
      .from("notification_jobs")
      .update({ status: "processing", attempts: job.attempts + 1 })
      .eq("id", job.id);

    try {
      if (job.template_key.startsWith("marketing_")) {
        const { data: suppressed } = await admin
          .from("suppression_entries")
          .select("email")
          .eq("email", job.to_email)
          .maybeSingle();
        if (suppressed) {
          await admin
            .from("notification_jobs")
            .update({ status: "cancelled", last_error: "suppressed" })
            .eq("id", job.id);
          continue;
        }
      }

      const rendered = renderTemplate(job.template_key, job.payload || {});
      const result = await resend.emails.send({
        from: env.resendFrom,
        to: job.to_email,
        subject: rendered.subject,
        html: rendered.html,
      });

      if (result.error) {
        throw new Error(result.error.message);
      }

      await admin.from("notification_deliveries").insert({
        job_id: job.id,
        provider_message_id: result.data?.id || null,
        status: "sent",
        response: result.data || {},
      });
      await admin
        .from("notification_jobs")
        .update({ status: "sent", last_error: null })
        .eq("id", job.id);
      processed += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await admin
        .from("notification_jobs")
        .update({ status: "failed", last_error: message })
        .eq("id", job.id);
      await admin.from("notification_deliveries").insert({
        job_id: job.id,
        status: "failed",
        response: { error: message },
      });
    }
  }

  return { processed };
}

/** Send a small pending batch immediately. Cron remains the backup. */
export async function flushNotificationJobs(limit = 10) {
  try {
    return await processNotificationJobs(limit);
  } catch (err) {
    console.error("[flushNotificationJobs]", err);
    return {
      processed: 0,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
