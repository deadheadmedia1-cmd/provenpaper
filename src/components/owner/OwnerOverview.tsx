"use client";
import { useEffect, useState, useTransition } from "react";
import { listOwnerMetricsAction } from "@/app/actions/owner-ops";
import { Icon } from "@/components/Icon";
import { formatMoneyCents } from "@/lib/site-config";

function pct(value: number | null) {
  if (value === null) return "—";
  return `${Math.round(value * 100)}%`;
}

function delta(current: number, previous: number) {
  const diff = current - previous;
  if (diff === 0) return "same as prior period";
  return `${diff > 0 ? "+" : ""}${diff} vs prior period`;
}

export function OwnerOverview({
  onOpenSection,
}: {
  onOpenSection: (section: "bookings" | "quotes" | "analytics") => void;
}) {
  const [days, setDays] = useState(30);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [data, setData] = useState<Awaited<ReturnType<typeof listOwnerMetricsAction>> | null>(
    null,
  );

  function refresh(nextDays = days) {
    startTransition(async () => {
      const res = await listOwnerMetricsAction({ days: nextDays });
      if (!res.ok) setError(res.error);
      else setError("");
      setData(res);
    });
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = data?.current;
  const previous = data?.previous;

  return (
    <div className="portal-card">
      <div className="portal-card-head">
        <div className="portal-card-head-copy">
          <div className="portal-card-title-row">
            <span className="portal-card-icon" aria-hidden="true">
              <Icon name="spark" size={20} />
            </span>
            <h2>Overview</h2>
          </div>
          <p className="portal-meta">
            Actual collected revenue is listed separately from estimates and
            unaccepted quotes. Holds are not confirmed appointments.
          </p>
        </div>
        <label className="owner-inline-label">
          Range
          <select
            value={days}
            onChange={(e) => {
              const next = Number(e.target.value);
              setDays(next);
              refresh(next);
            }}
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
          </select>
        </label>
      </div>
      {error ? (
        <p className="owner-alert" role="alert">
          {error}
        </p>
      ) : null}
      {pending && !current ? <p className="slot-loading">Loading metrics…</p> : null}
      {current && previous ? (
        <div className="owner-metric-grid">
          <button type="button" className="owner-metric" onClick={() => onOpenSection("bookings")}>
            <span>New requests</span>
            <strong>{current.newRequests}</strong>
            <small>{delta(current.newRequests, previous.newRequests)}</small>
          </button>
          <div className="owner-metric">
            <span>Confirmed</span>
            <strong>{current.confirmed}</strong>
            <small>{delta(current.confirmed, previous.confirmed)}</small>
          </div>
          <div className="owner-metric">
            <span>Completed</span>
            <strong>{current.completed}</strong>
            <small>{delta(current.completed, previous.completed)}</small>
          </div>
          <div className="owner-metric">
            <span>Cancelled / declined</span>
            <strong>{current.cancelled}</strong>
            <small>{delta(current.cancelled, previous.cancelled)}</small>
          </div>
          <div className="owner-metric">
            <span>Actual revenue</span>
            <strong>{formatMoneyCents(current.actualRevenueCents)}</strong>
            <small>Collected payments only</small>
          </div>
          <div className="owner-metric">
            <span>Pending estimates</span>
            <strong>{formatMoneyCents(current.pendingEstimateCents)}</strong>
            <small>Not revenue</small>
          </div>
          <button type="button" className="owner-metric" onClick={() => onOpenSection("quotes")}>
            <span>Quote acceptance</span>
            <strong>{pct(current.quoteAcceptanceRate)}</strong>
            <small>Sent quotes in this range</small>
          </button>
          <div className="owner-metric">
            <span>Booking conversion</span>
            <strong>{pct(current.conversionRate)}</strong>
            <small>Confirmed ÷ requests</small>
          </div>
          <div className="owner-metric">
            <span>Repeat customers</span>
            <strong>{current.repeatCustomers}</strong>
            <small>More than one appointment</small>
          </div>
          <div className="owner-metric">
            <span>Outstanding payments</span>
            <strong>{formatMoneyCents(current.outstandingCents)}</strong>
            <small>Pending Stripe rows</small>
          </div>
        </div>
      ) : null}
    </div>
  );
}
