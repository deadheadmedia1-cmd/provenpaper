"use client";
import { useEffect, useState, useTransition } from "react";
import { listOwnerPaymentsAction } from "@/app/actions/owner-ops";
import { Icon } from "@/components/Icon";
import { formatMoneyCents } from "@/lib/site-config";

export function OwnerPayments({ onError }: { onError: (message: string) => void }) {
  const [items, setItems] = useState<
    Awaited<ReturnType<typeof listOwnerPaymentsAction>>["items"]
  >([]);
  const [chargingOff, setChargingOff] = useState(true);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    startTransition(async () => {
      const res = await listOwnerPaymentsAction();
      if (!res.ok) onError(res.error);
      setItems(res.items);
      setChargingOff(res.chargingOff !== false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="portal-card">
      <div className="portal-card-title-row">
        <span className="portal-card-icon" aria-hidden="true">
          <Icon name="lock" size={20} />
        </span>
        <h2>Payments</h2>
      </div>
      <p className="portal-meta">
        {chargingOff
          ? "Stripe live charging is off. These rows are evidence only — no customer cards are charged here."
          : "Live charging is enabled. Still treat uncaptured rows as pending, not collected revenue."}
      </p>
      {pending && !items.length ? (
        <p className="slot-loading">Loading payments…</p>
      ) : !items.length ? (
        <div className="portal-empty">No payment records.</div>
      ) : (
        <ul className="owner-appt-list">
          {items.map((row) => (
            <li key={row.id} className="owner-appt-card">
              <div className="owner-appt-card-title">
                <strong>{formatMoneyCents(Number(row.amount_cents) || 0)}</strong>
                <span className={`status-pill ${row.status}`}>{row.status}</span>
              </div>
              <p className="portal-meta">
                {row.provider} · {new Date(row.created_at).toLocaleString("en-US")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
