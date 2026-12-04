import { getPublicEnv } from "@/lib/config/env";

type Payload = Record<string, unknown>;

export function renderTemplate(templateKey: string, payload: Payload) {
  const site = getPublicEnv().siteUrl.replace(/\/$/, "");
  const name = String(payload.fullName || "there");
  const accessToken = payload.accessToken
    ? String(payload.accessToken)
    : "";
  const accessUrl = accessToken
    ? `${site}/appointment/${accessToken}/`
    : `${site}/`;

  switch (templateKey) {
    case "booking_request_received":
      return {
        subject: payload.kindLabel
          ? `We received your ProvenPaper ${String(payload.kindLabel).toLowerCase()}`
          : "We received your ProvenPaper request",
        html: `<p>Hi ${name},</p>
<p>Thanks for contacting ProvenPaper. Your ${String(payload.kindLabel || "appointment request")} is <strong>${String(payload.status)}</strong> — not yet confirmed.</p>
<p>Service: ${String(payload.service)} · Area: ${String(payload.zone)}</p>
<p>Preferred time: ${String(payload.startsAt)}</p>
<p>Estimated notarial fees (not a final total): $${((Number(payload.estimateCents) || 0) / 100).toFixed(2)}</p>
<p><a href="${accessUrl}">View your request status</a></p>
<p>We will review availability and follow up with next steps. This is not a confirmed appointment.</p>`,
      };
    case "owner_new_request": {
      const kind = String(payload.kindLabel || "Booking request");
      const notes = payload.prepNotes
        ? `<pre style="font-family:Georgia,serif;white-space:pre-wrap;">${String(payload.prepNotes)}</pre>`
        : "";
      return {
        subject: `${kind} — ${String(payload.service)}`,
        html: `<p>New ${kind.toLowerCase()} from ${name} (${String(payload.email)}${payload.phone ? `, ${String(payload.phone)}` : ""}).</p>
<p>This is a <strong>request</strong>, not a confirmed appointment.</p>
<p>Status: ${String(payload.status)} · Preferred: ${String(payload.startsAt)}</p>
${notes}
<p>Appointment ID: ${String(payload.appointmentId)}</p>`,
      };
    }
    case "owner_mailing_list_join":
      return {
        subject: "Mailing list signup — pending confirm",
        html: `<p>${String(payload.email)} requested to join the ProvenPaper mailing list (${String(payload.source || "website")}).</p>
<p>This is an opt-in request. They still need to confirm their email. Do not treat them as subscribed until they confirm.</p>`,
      };
    case "booking_confirmed":
      return {
        subject: "Your ProvenPaper appointment is confirmed",
        html: `<p>Hi ${name},</p>
<p>Your appointment is <strong>confirmed</strong>.</p>
<p><a href="${accessUrl}">Open appointment details and preparation</a></p>`,
      };
    case "booking_cancelled":
      return {
        subject: "Your ProvenPaper appointment was cancelled",
        html: `<p>Hi ${name},</p>
<p>Your request has been cancelled and any held time was released. This is not a confirmed appointment.</p>
<p>If you still need a notary, start a new request from the website.</p>
<p><a href="${site}/">Return to ProvenPaper</a></p>`,
      };
    case "booking_rescheduled":
      return {
        subject: "Your ProvenPaper time was updated — still a hold",
        html: `<p>Hi ${name},</p>
<p>We held a new time of <strong>${String(payload.startsAt)}</strong> for review. This is <strong>not</strong> a confirmed appointment until the notary accepts it.</p>
<p>Status: ${String(payload.status)}</p>
<p><a href="${accessUrl}">Review, reschedule, or cancel</a></p>`,
      };
    case "owner_reschedule_request":
      return {
        subject: `Reschedule hold — ${String(payload.service || "request")}`,
        html: `<p>${name} (${String(payload.email)}) moved a request to a new hold.</p>
<p>New time: ${String(payload.startsAt)} · Status: ${String(payload.status)} (not confirmed)</p>
<p>Appointment ID: ${String(payload.appointmentId)}</p>`,
      };
    case "marketing_confirm":
      return {
        subject: "Confirm your ProvenPaper mailing list signup",
        html: `<p>Please confirm your subscription:</p>
<p><a href="${site}/confirm-subscription/${String(payload.confirmToken)}/">Confirm email preferences</a></p>
<p>If you did not request this, ignore this email.</p>`,
      };
    case "quote_sent": {
      const items = Array.isArray(payload.items) ? payload.items : [];
      const lines = items
        .map((item) => {
          const row = item as {
            label?: string;
            amount_cents?: number;
            quantity?: number;
          };
          const amount = ((Number(row.amount_cents) || 0) / 100).toFixed(2);
          return `<li>${String(row.label || "Item")} × ${Number(row.quantity) || 1} — $${amount}</li>`;
        })
        .join("");
      const note = payload.note
        ? `<p>${String(payload.note)}</p>`
        : "";
      return {
        subject: "Your ProvenPaper itemized quote",
        html: `<p>Hi ${name},</p>
<p>Here is an itemized quote for review. Accepting it is <strong>not</strong> a confirmed appointment — the notary still has to confirm a time.</p>
<ul>${lines}</ul>
<p>Quote total: $${((Number(payload.totalCents) || 0) / 100).toFixed(2)}</p>
${note}
<p><a href="${accessUrl}">Review, accept, or decline this quote</a></p>
<p>Live charging is not enabled. Do not send card numbers by email.</p>`,
      };
    }
    case "ron_session_ready":
      return {
        subject: "Your ProvenPaper signing room is ready",
        html: `<p>Hi ${name},</p>
<p>The notary posted your private Proof joining link on your appointment page. It is shown only after eligibility, quote acceptance, and a confirmed time.</p>
<p>Open it only from that page. This does not mean the notarization is finished. Identity checks happen inside Proof.</p>
<p><a href="${accessUrl}">Open appointment details</a></p>`,
      };
    case "ron_session_completed":
      return {
        subject: "Your online notarization session is complete",
        html: `<p>Hi ${name},</p>
<p>The notary marked your hosted session complete. Final documents are delivered through Proof when available.</p>
<p><a href="${accessUrl}">View appointment status</a></p>`,
      };
    case "ron_session_failed":
      return {
        subject: "Your ProvenPaper online session could not be completed",
        html: `<p>Hi ${name},</p>
<p>The hosted session could not be completed. Do not reuse an old joining link. Reply to this email or use your appointment page to follow up.</p>
<p><a href="${accessUrl}">View appointment status</a></p>`,
      };
    case "prep_reminder":
      return {
        subject: "Preparation reminder — ProvenPaper",
        html: `<p>Hi ${name},</p>
<p>Reminder: bring a valid government photo ID. For mobile visits, ensure a quiet signing space.</p>
<p><a href="${accessUrl}">Appointment details</a></p>`,
      };
    default:
      return {
        subject: "ProvenPaper notification",
        html: `<p>${JSON.stringify(payload)}</p>`,
      };
  }
}
