export const RON_ELIGIBILITY_STATUSES = [
  "pending",
  "eligible",
  "ineligible",
] as const;
export type RonEligibilityStatus = (typeof RON_ELIGIBILITY_STATUSES)[number];

export const RON_PIPELINE_STEPS = [
  "request",
  "eligibility",
  "quote",
  "accepted",
  "confirmed",
  "session",
  "done",
] as const;
export type RonPipelineStep = (typeof RON_PIPELINE_STEPS)[number];

export const ronPipelineLabels: Record<RonPipelineStep, string> = {
  request: "Request received",
  eligibility: "Eligibility review",
  quote: "Itemized quote",
  accepted: "Quote accepted",
  confirmed: "Time confirmed",
  session: "Proof session",
  done: "Session closed",
};

export function isRonEligibilityStatus(
  value: string | null | undefined,
): value is RonEligibilityStatus {
  return Boolean(
    value && (RON_ELIGIBILITY_STATUSES as readonly string[]).includes(value),
  );
}

export function hasAcceptedRonQuote(
  quotes: Array<{ status?: string | null }> | null | undefined,
): boolean {
  return Boolean(quotes?.some((row) => row.status === "accepted"));
}

export function canReviewRonEligibility(input: {
  serviceCode: string;
}): { ok: true } | { ok: false; error: string } {
  if (input.serviceCode !== "online") {
    return { ok: false, error: "Eligibility review applies only to online notarization." };
  }
  return { ok: true };
}

export function canCreateRonProviderSession(input: {
  ronLive: boolean;
  eligibility: string | null | undefined;
  quoteAccepted: boolean;
}): { ok: true } | { ok: false; error: string } {
  if (!input.ronLive) {
    return {
      ok: false,
      error:
        "Do not create a live Proof session while RON booking is gated. Practice in the simulator only.",
    };
  }
  if (input.eligibility !== "eligible") {
    return {
      ok: false,
      error: "Mark the request eligible after document and ID review before creating a Proof session.",
    };
  }
  if (!input.quoteAccepted) {
    return {
      ok: false,
      error: "The customer must accept an itemized quote before a Proof session is created.",
    };
  }
  return { ok: true };
}

export function canConfirmRonAppointment(input: {
  ronLive: boolean;
  eligibility: string | null | undefined;
  quoteAccepted: boolean;
  hasReservation: boolean;
}): { ok: true } | { ok: false; error: string } {
  if (!input.ronLive) {
    return {
      ok: false,
      error: "Cannot confirm RON while ron_live_enabled is false.",
    };
  }
  if (input.eligibility !== "eligible") {
    return {
      ok: false,
      error: "Complete eligibility review before confirming an online appointment.",
    };
  }
  if (!input.quoteAccepted) {
    return {
      ok: false,
      error: "Wait for the customer to accept the itemized quote before confirming.",
    };
  }
  if (!input.hasReservation) {
    return {
      ok: false,
      error: "No time is held on the calendar. Reply to offer a slot before confirming.",
    };
  }
  return { ok: true };
}

export function canRevealRonJoinLink(input: {
  ronLive: boolean;
  eligibility: string | null | undefined;
  quoteAccepted: boolean;
  appointmentStatus: string;
  sessionStatus: string | null | undefined;
  hasAccessUrl: boolean;
}): boolean {
  if (!input.ronLive) return false;
  if (input.eligibility !== "eligible") return false;
  if (!input.quoteAccepted) return false;
  if (input.sessionStatus !== "ready") return false;
  if (!input.hasAccessUrl) return false;
  return input.appointmentStatus === "confirmed" || input.appointmentStatus === "in_progress";
}

export function ronPipelineStep(input: {
  eligibility: string | null | undefined;
  quoteStatus: string | null | undefined;
  appointmentStatus: string;
  sessionStatus: string | null | undefined;
}): RonPipelineStep {
  if (input.sessionStatus === "completed" || input.sessionStatus === "failed") {
    return "done";
  }
  if (input.sessionStatus === "ready" || input.sessionStatus === "preparing") {
    return "session";
  }
  if (
    input.appointmentStatus === "confirmed" ||
    input.appointmentStatus === "in_progress"
  ) {
    return "confirmed";
  }
  if (input.quoteStatus === "accepted") return "accepted";
  if (
    input.quoteStatus === "sent" ||
    input.quoteStatus === "draft" ||
    input.eligibility === "eligible"
  ) {
    return "quote";
  }
  if (input.eligibility === "pending" || input.eligibility === "ineligible") {
    return "eligibility";
  }
  return "request";
}
