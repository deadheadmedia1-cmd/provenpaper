import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/config/env";
import { getStripe } from "@/lib/stripe/client";
import { getSupabaseAdmin, hasSupabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const env = getServerEnv();
  const stripe = getStripe();
  if (!stripe || !env.stripeWebhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook not configured" },
      { status: 503 },
    );
  }
  if (!hasSupabaseAdmin()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const rawBody = await request.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      env.stripeWebhookSecret,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const admin = getSupabaseAdmin();

  const { data: existing } = await admin
    .from("payments")
    .select("id")
    .eq("raw_event_id", event.id)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  if (!env.stripeLiveCharging) {
    await admin.from("audit_events").insert({
      action: "stripe_webhook_ignored_live_off",
      entity_type: "stripe_event",
      entity_id: event.id,
      meta: { type: event.type },
    });
    return NextResponse.json({
      received: true,
      ignored: "STRIPE_LIVE_CHARGING=false",
    });
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "payment_intent.succeeded"
  ) {
    const obj = event.data.object as {
      id?: string;
      amount_total?: number;
      amount_received?: number;
      metadata?: { appointment_id?: string };
    };
    const appointmentId = obj.metadata?.appointment_id;
    const amount =
      obj.amount_total ?? obj.amount_received ?? 0;

    await admin.from("payments").insert({
      appointment_id: appointmentId || null,
      provider: "stripe",
      provider_ref: obj.id || event.id,
      amount_cents: amount,
      status: "paid",
      raw_event_id: event.id,
    });

    if (appointmentId) {
      await admin
        .from("appointments")
        .update({
          status: "confirmed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", appointmentId)
        .eq("status", "awaiting_payment");
    }
  }

  return NextResponse.json({ received: true });
}
