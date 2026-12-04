"use client";
import { useEffect, useState, useTransition } from "react";
import { listOwnerCustomersAction } from "@/app/actions/owner-ops";
import { Icon } from "@/components/Icon";

export function OwnerCustomers({ onError }: { onError: (message: string) => void }) {
  const [items, setItems] = useState<
    Awaited<ReturnType<typeof listOwnerCustomersAction>>["items"]
  >([]);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    startTransition(async () => {
      const res = await listOwnerCustomersAction();
      if (!res.ok) onError(res.error);
      setItems(res.items);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="portal-card">
      <div className="portal-card-title-row">
        <span className="portal-card-icon" aria-hidden="true">
          <Icon name="heart" size={20} />
        </span>
        <h2>Customers</h2>
      </div>
      <p className="portal-meta">
        Bookers on file. Identity documents are never stored in this portal.
      </p>
      {pending && !items.length ? (
        <p className="slot-loading">Loading customers…</p>
      ) : !items.length ? (
        <div className="portal-empty">No contacts yet.</div>
      ) : (
        <ul className="owner-appt-list">
          {items.map((row) => {
            const channels = Array.isArray(row.contact_channels)
              ? row.contact_channels
              : [];
            return (
              <li key={row.id} className="owner-appt-card">
                <strong>{row.full_name}</strong>
                <p className="portal-meta">
                  {channels
                    .map(
                      (ch) =>
                        `${(ch as { channel_type: string }).channel_type}: ${(ch as { value: string }).value}`,
                    )
                    .join(" · ") || "No channel on file"}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
