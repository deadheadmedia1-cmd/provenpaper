"use client";
import { useEffect, useState, useTransition } from "react";
import { listOwnerMetricsAction } from "@/app/actions/owner-ops";
import { Icon } from "@/components/Icon";
import { formatMoneyCents, serviceNames, type Service } from "@/lib/site-config";

export function OwnerAnalytics({ onError }: { onError: (message: string) => void }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Awaited<ReturnType<typeof listOwnerMetricsAction>> | null>(
    null,
  );
  const [pending, startTransition] = useTransition();

  function refresh(nextDays = days) {
    startTransition(async () => {
      const res = await listOwnerMetricsAction({ days: nextDays });
      if (!res.ok) onError(res.error);
      setData(res);
    });
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = data?.current;

  return (
    <div className="portal-card">
      <div className="portal-card-head">
        <div className="portal-card-head-copy">
          <div className="portal-card-title-row">
            <span className="portal-card-icon" aria-hidden="true">
              <Icon name="globe" size={20} />
            </span>
            <h2>Analytics</h2>
          </div>
          <p className="portal-meta">
            Completed-job estimates are shown by service and area. Collected
            Stripe totals stay in Overview as actual revenue.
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
      {pending && !current ? <p className="slot-loading">Loading analytics…</p> : null}
      {current ? (
        <>
          <h3 className="owner-subhead">By service (completed estimates)</h3>
          <ul className="owner-stat-list">
            {Object.entries(current.revenueByService).map(([code, cents]) => (
              <li key={code}>
                <span>{serviceNames[code as Service] || code}</span>
                <strong>{formatMoneyCents(cents)}</strong>
              </li>
            ))}
            {!Object.keys(current.revenueByService).length ? (
              <li>No completed jobs in this range.</li>
            ) : null}
          </ul>
          <h3 className="owner-subhead">By service area</h3>
          <ul className="owner-stat-list">
            {Object.entries(current.revenueByArea).map(([area, cents]) => (
              <li key={area}>
                <span>{area}</span>
                <strong>{formatMoneyCents(cents)}</strong>
              </li>
            ))}
            {!Object.keys(current.revenueByArea).length ? (
              <li>No completed jobs in this range.</li>
            ) : null}
          </ul>
        </>
      ) : null}
    </div>
  );
}
