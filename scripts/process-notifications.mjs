/**
 * One-shot notification processor for local/PM2 cron.
 * Prefer HTTP: POST /api/cron/notifications/ with Authorization: Bearer $CRON_SECRET
 */
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const resendKey = process.env.RESEND_API_KEY;
const from = process.env.RESEND_FROM || "ProvenPaper <bookings@provenpaper.com>";

if (!url || !key || !resendKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or RESEND_API_KEY");
  process.exit(1);
}

const admin = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const resend = new Resend(resendKey);

const { data: jobs, error } = await admin
  .from("notification_jobs")
  .select("*")
  .eq("status", "pending")
  .lte("scheduled_for", new Date().toISOString())
  .order("created_at", { ascending: true })
  .limit(25);

if (error) {
  console.error(error.message);
  process.exit(1);
}

let processed = 0;
for (const job of jobs || []) {
  try {
    await admin
      .from("notification_jobs")
      .update({ status: "processing", attempts: (job.attempts || 0) + 1 })
      .eq("id", job.id);
    const result = await resend.emails.send({
      from,
      to: job.to_email,
      subject: `ProvenPaper: ${job.template_key}`,
      html: `<pre>${JSON.stringify(job.payload, null, 2)}</pre>`,
    });
    if (result.error) throw new Error(result.error.message);
    await admin.from("notification_jobs").update({ status: "sent" }).eq("id", job.id);
    processed += 1;
  } catch (err) {
    await admin
      .from("notification_jobs")
      .update({
        status: "failed",
        last_error: err instanceof Error ? err.message : String(err),
      })
      .eq("id", job.id);
    console.error("Failed", job.id, err);
  }
}
console.log(`Processed ${processed} jobs`);
