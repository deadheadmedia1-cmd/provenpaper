"use server";

import { revalidatePath } from "next/cache";
import { hashToken } from "@/lib/crypto/tokens";
import { getSupabaseAdmin, hasSupabaseAdmin } from "@/lib/supabase/admin";
import { allowPortalAttempt } from "@/lib/booking/rate-limit";

export async function respondToQuoteAction(input: {
  token: string;
  quoteId: string;
  accept: boolean;
}) {
  try {
    if (!hasSupabaseAdmin()) {
      return { ok: false as const, error: "Backend is not configured." };
    }
    if (!allowPortalAttempt(`quote:${input.token.slice(0, 24)}`)) {
      return {
        ok: false as const,
        error: "Too many attempts. Please wait a few minutes and try again.",
      };
    }
    const admin = getSupabaseAdmin();
    const { data: grant } = await admin
      .from("participant_access_grants")
      .select("appointment_id, expires_at, revoked_at")
      .eq("token_hash", hashToken(input.token))
      .is("revoked_at", null)
      .maybeSingle();
    if (!grant || new Date(grant.expires_at) < new Date()) {
      return { ok: false as const, error: "This link is expired or invalid." };
    }

    const { data: quote } = await admin
      .from("quotes")
      .select("id, status, appointment_id")
      .eq("id", input.quoteId)
      .eq("appointment_id", grant.appointment_id)
      .maybeSingle();
    if (!quote) return { ok: false as const, error: "Quote not found." };
    if (quote.status !== "sent") {
      return {
        ok: false as const,
        error:
          quote.status === "accepted"
            ? "This quote is already accepted."
            : "This quote is no longer awaiting a response.",
      };
    }

    const { data: appt } = await admin
      .from("appointments")
      .select("id, status")
      .eq("id", grant.appointment_id)
      .single();
    if (!appt) return { ok: false as const, error: "Appointment not found." };

    const now = new Date().toISOString();
    const nextQuoteStatus = input.accept ? "accepted" : "void";
    const nextApptStatus = input.accept ? "awaiting_acceptance" : "declined";

    const { error: quoteError } = await admin
      .from("quotes")
      .update({ status: nextQuoteStatus, responded_at: now })
      .eq("id", quote.id);
    if (quoteError) return { ok: false as const, error: quoteError.message };

    const { error: apptError } = await admin
      .from("appointments")
      .update({ status: nextApptStatus, updated_at: now })
      .eq("id", appt.id);
    if (apptError) return { ok: false as const, error: apptError.message };

    await admin.from("appointment_events").insert({
      appointment_id: appt.id,
      event_type: "quote_response",
      from_status: appt.status,
      to_status: nextApptStatus,
      evidence: input.accept ? "customer_accepted_quote" : "customer_declined_quote",
    });

    revalidatePath(`/appointment/${input.token}/`);
    return { ok: true as const, accepted: input.accept };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not record your response.",
    };
  }
}
