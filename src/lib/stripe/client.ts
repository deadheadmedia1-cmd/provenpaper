import Stripe from "stripe";
import { getServerEnv } from "@/lib/config/env";

export function getStripe(): Stripe | null {
  const key = getServerEnv().stripeSecretKey;
  if (!key) return null;
  return new Stripe(key, { apiVersion: "2026-09-30.endive" });
}

export function isStripeLiveChargingEnabled() {
  return getServerEnv().stripeLiveCharging;
}

export async function createPaymentLinkForAppointment(params: {
  appointmentId: string;
  amountCents: number;
  description: string;
  customerEmail: string;
}) {
  if (!isStripeLiveChargingEnabled()) {
    return {
      ok: false as const,
      error: "Live Stripe charging is disabled (STRIPE_LIVE_CHARGING=false).",
    };
  }
  const stripe = getStripe();
  if (!stripe) {
    return { ok: false as const, error: "STRIPE_SECRET_KEY is not configured." };
  }
  if (params.amountCents <= 0) {
    return { ok: false as const, error: "Amount must be positive." };
  }

  const price = await stripe.prices.create({
    currency: "usd",
    unit_amount: params.amountCents,
    product_data: { name: params.description },
  });

  const link = await stripe.paymentLinks.create({
    line_items: [{ price: price.id, quantity: 1 }],
    after_completion: {
      type: "redirect",
      redirect: {
        url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://provenpaper.com"}/appointment/thanks/`,
      },
    },
    metadata: { appointment_id: params.appointmentId },
  });

  return { ok: true as const, url: link.url, id: link.id };
}
