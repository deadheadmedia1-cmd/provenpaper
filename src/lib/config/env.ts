function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getPublicEnv() {
  return {
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://provenpaper.com",
    phone: process.env.NEXT_PUBLIC_PHONE || "4075550199",
    phoneDisplay: process.env.NEXT_PUBLIC_PHONE_DISPLAY || "(407) 555-0199",
    allowIndexing: process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true",
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  };
}

export function getServerEnv() {
  return {
    ...getPublicEnv(),
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    resendApiKey: process.env.RESEND_API_KEY || "",
    resendFrom: process.env.RESEND_FROM || "ProvenPaper <bookings@provenpaper.com>",
    ownerNotifyEmail: process.env.OWNER_NOTIFY_EMAIL || "owner@provenpaper.com",
    stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
    stripeLiveCharging: process.env.STRIPE_LIVE_CHARGING === "true",
    cronSecret: process.env.CRON_SECRET || "",
    accessTokenSecret: process.env.ACCESS_TOKEN_SECRET || "dev-only-change-me",
  };
}

export function assertSupabaseAdmin() {
  const env = getServerEnv();
  return {
    url: required("NEXT_PUBLIC_SUPABASE_URL", env.supabaseUrl),
    serviceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY", env.supabaseServiceRoleKey),
  };
}

export const PRIMARY_RESOURCE_ID = "11111111-1111-1111-1111-111111111111";
export const BUSINESS_TZ = "America/New_York";
