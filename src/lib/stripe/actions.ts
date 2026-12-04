"use server";

import {
  createPaymentLinkForAppointment,
  isStripeLiveChargingEnabled,
} from "@/lib/stripe/client";

export async function createGatedPaymentLinkAction(input: {
  appointmentId: string;
  amountCents: number;
  description: string;
  customerEmail: string;
}) {
  if (!isStripeLiveChargingEnabled()) {
    return {
      ok: false as const,
      error: "Live Stripe charging is disabled until policies are approved.",
    };
  }
  return createPaymentLinkForAppointment(input);
}
