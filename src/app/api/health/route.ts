import { NextResponse } from "next/server";
import { hasSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "provenpaper",
    supabaseConfigured: hasSupabaseAdmin(),
    stripeLiveCharging: process.env.STRIPE_LIVE_CHARGING === "true",
    time: new Date().toISOString(),
  });
}
