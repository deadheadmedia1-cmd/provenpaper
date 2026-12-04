"use client";
import { useEffect, useState, useTransition } from "react";
import {
  listOwnerAppointmentsAction,
  updateAppointmentStatusAction,
  type OwnerAppointmentStatus,
} from "@/app/actions/owner";
import { Icon } from "@/components/Icon";
import { OwnerRonPanel } from "@/components/owner/OwnerRonPanel";
import { requestKindLabels, type RequestKind } from "@/lib/booking/catalog";
import { serviceNames, type Service } from "@/lib/site-config";

type Appt = Awaited<ReturnType<typeof listOwnerAppointmentsAction>>["items"][number];

function formatWhen(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function OwnerBookings({
  onError,
  onComposeQuote,
  focusId,
}: {
  onError: (message: string) => void;
  onComposeQuote: (appointmentId: string) => void;
  focusId?: string;
}) {
  const [items, setItems] = useState<Appt[]>([]);
  const [pending, startTransition] = useTransition();

  function refresh() {
    startTransition(async () => {
      const appts = await listOwnerAppointmentsAction();
      if (!appts.ok) onError(appts.error);
      setItems(appts.items);
    });
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function setStatus(appointmentId: string, status: OwnerAppointmentStatus) {
    const result = await updateAppointmentStatusAction({ appointmentId, status });
    if (!result.ok) onError(result.error);
    refresh();
  }

  return (
    <div className="portal-card">
      <div className="portal-card-title-row">
        <span className="portal-card-icon" aria-hidden="true">
          <Icon name="document" size={20} />
        </span>
        <h2>Bookings</h2>
      </div>
      <p className="portal-meta">
        Review requests before confirming. Confirm only when a time is held.
        Urgent and quote requests do not occupy the calendar until you offer a
        slot.
      </p>
      {pending && !items.length ? (
        <p className="slot-loading">Loading appointments…</p>
      ) : !items.length ? (
        <div className="portal-empty">No appointments yet.</div>
      ) : (
        <ul className="owner-appt-list">
          {items.map((item) => {
            const reservation = Array.isArray(item.reservations)
              ? item.reservations[0]
              : item.reservations;
            const contact = Array.isArray(item.contacts)
              ? item.contacts[0]
              : item.contacts;
            const ronSession = Array.isArray(item.ron_sessions)
              ? item.ron_sessions[0]
              : item.ron_sessions;
            const providerRefs = (
              Array.isArray(item.provider_transaction_references)
                ? item.provider_transaction_references
                : item.provider_transaction_references
                  ? [item.provider_transaction_references]
                  : []
            ) as Array<{
              provider_name?: string;
              external_ref?: string;
              created_at?: string;
            }>;
            const latestRef = [...providerRefs].sort((a, b) =>
              String(b.created_at || "").localeCompare(String(a.created_at || "")),
            )[0];
            const isOnline = String(item.service_code) === "online";
            const status = String(item.status);
            const inquiry = Array.isArray(item.inquiries)
              ? item.inquiries[0]
              : item.inquiries;
            const kind = String(
              (inquiry as { request_kind?: string } | null)?.request_kind ||
                "scheduled",
            ) as RequestKind;
            const intake = (inquiry as { intake?: Record<string, unknown> } | null)
              ?.intake;
            const hasHold = Boolean(item.reservation_id);
            const when = hasHold
              ? formatWhen(
                  (reservation as { starts_at?: string } | null)?.starts_at,
                )
              : `${(inquiry as { preferred_date?: string } | null)?.preferred_date || "Date pending"} · ${String((inquiry as { preferred_time_local?: string } | null)?.preferred_time_local || "window pending")}`;
            const quotes = Array.isArray(item.quotes) ? item.quotes : item.quotes ? [item.quotes] : [];

            return (
              <li
                key={item.id}
                className={`owner-appt-card ${isOnline ? "is-online" : ""} ${focusId === item.id ? "is-focus" : ""}`}
                id={`appt-${item.id}`}
              >
                <div className="owner-appt-card-top">
                  <div className="owner-appt-card-copy">
                    <div className="owner-appt-card-title">
                      <span className="table-when">{when}</span>
                      <span className={`status-pill ${status}`}>
                        {status.replaceAll("_", " ")}
                      </span>
                      <span className="status-pill">{requestKindLabels[kind] || kind}</span>
                    </div>
                    <p className="owner-appt-card-service">
                      {serviceNames[item.service_code as Service] || item.service_code}
                      {item.zone_name ? (
                        <span className="portal-meta"> · {String(item.zone_name)}</span>
                      ) : null}
                    </p>
                    <p className="portal-meta">
                      {(contact as { full_name?: string } | null)?.full_name || "—"}
                      {" · "}
                      {item.act_count} act{Number(item.act_count) === 1 ? "" : "s"}
                      {intake?.signers ? ` · ${String(intake.signers)} signer(s)` : ""}
                      {intake?.witnesses ? ` · witnesses ${String(intake.witnesses)}` : ""}
                      {" · Est. $"}
                      {(((item.estimate_cents as number) || 0) / 100).toFixed(2)}
                    </p>
                    {quotes.length ? (
                      <p className="portal-meta">
                        Quotes:{" "}
                        {quotes
                          .map(
                            (q) =>
                              `${String((q as { status?: string }).status)} $${((((q as { total_cents?: number }).total_cents) || 0) / 100).toFixed(2)}`,
                          )
                          .join(" · ")}
                      </p>
                    ) : null}
                    {item.prep_notes ? (
                      <pre className="owner-intake-notes">{String(item.prep_notes)}</pre>
                    ) : null}
                    {Number(item.reschedule_count || 0) > 0 ? (
                      <p className="portal-meta">
                        Customer rescheduled {String(item.reschedule_count)} time
                        {Number(item.reschedule_count) === 1 ? "" : "s"} — new
                        time is a hold until you confirm.
                      </p>
                    ) : null}
                    {!hasHold ? (
                      <p className="portal-meta">
                        No time held — reply to offer a slot before confirming.
                      </p>
                    ) : null}
                  </div>
                  <div className="portal-actions owner-appt-actions">
                    <button
                      type="button"
                      className="button button-outline-dark"
                      onClick={() => onComposeQuote(item.id)}
                    >
                      Quote
                    </button>
                    {hasHold ? (
                      <button
                        type="button"
                        className="button button-navy"
                        onClick={() => setStatus(item.id, "confirmed")}
                      >
                        Confirm
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="button button-outline-dark"
                      onClick={() => setStatus(item.id, "awaiting_review")}
                    >
                      Review
                    </button>
                    <button
                      type="button"
                      className="button button-outline-dark"
                      onClick={() => setStatus(item.id, "in_progress")}
                    >
                      In progress
                    </button>
                    <button
                      type="button"
                      className="button button-outline-dark"
                      onClick={() => setStatus(item.id, "completed")}
                    >
                      Complete
                    </button>
                    <button
                      type="button"
                      className="button button-outline-dark"
                      onClick={() => setStatus(item.id, "cancelled")}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
                {isOnline ? (
                  <OwnerRonPanel
                    appointmentId={item.id}
                    appointmentStatus={status}
                    sessionStatus={
                      (ronSession as { status?: string } | null)?.status
                    }
                    eligibilityStatus={
                      (ronSession as { eligibility_status?: string } | null)
                        ?.eligibility_status
                    }
                    eligibilityNote={
                      (ronSession as { eligibility_note?: string } | null)
                        ?.eligibility_note
                    }
                    quoteAccepted={quotes.some(
                      (q) => (q as { status?: string }).status === "accepted",
                    )}
                    quoteStatus={
                      (quotes[0] as { status?: string } | undefined)?.status
                    }
                    providerName={latestRef?.provider_name}
                    externalRef={latestRef?.external_ref}
                    ronAttestations={
                      (intake?.ron as Record<string, unknown> | undefined) || null
                    }
                    onSaved={() => {
                      onError("");
                      refresh();
                    }}
                    onError={onError}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
