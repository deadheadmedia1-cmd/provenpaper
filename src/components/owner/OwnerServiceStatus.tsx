"use client";
import { useEffect, useState, useTransition } from "react";
import { listOwnerServicesAction, setServicePublicStatusAction } from "@/app/actions/owner";
import { saveServiceTimingAction } from "@/app/actions/owner-ops";
import { Icon } from "@/components/Icon";
import {
  SERVICE_PUBLIC_STATUSES,
  serviceStatusLabels,
  type ServicePublicStatus,
} from "@/lib/booking/catalog";

type ServiceRow = {
  code: string;
  name: string;
  public_status: string;
  duration_minutes: number;
  buffer_before_minutes: number;
  buffer_after_minutes: number;
};

export function OwnerServiceStatus({
  onError,
}: {
  onError: (message: string) => void;
}) {
  const [items, setItems] = useState<ServiceRow[]>([]);
  const [pending, startTransition] = useTransition();

  function refresh() {
    startTransition(async () => {
      const res = await listOwnerServicesAction();
      if (!res.ok) {
        onError(res.error);
        return;
      }
      setItems(
        res.items.map((row) => ({
          code: String(row.code),
          name: String(row.name),
          public_status: String(row.public_status || "active"),
          duration_minutes: Number(row.duration_minutes) || 60,
          buffer_before_minutes: Number(row.buffer_before_minutes) || 0,
          buffer_after_minutes: Number(row.buffer_after_minutes) || 0,
        })),
      );
    });
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="portal-card">
      <div className="portal-card-title-row">
        <span className="portal-card-icon" aria-hidden="true">
          <Icon name="shield" size={20} />
        </span>
        <h2>Services</h2>
      </div>
      <p className="portal-meta">
        Public booking follows these statuses. Changes are logged. Do not mark a
        service Active until its requirements are complete. Duration and travel
        buffers affect live slots.
      </p>
      <ul className="owner-service-status-list">
        {items.map((item) => (
          <li key={item.code} className="owner-service-row">
            <span>
              <strong>{item.name}</strong>
              <small>{item.code}</small>
            </span>
            <select
              aria-label={`${item.name} public status`}
              value={item.public_status}
              disabled={pending}
              onChange={(e) => {
                const next = e.target.value as ServicePublicStatus;
                startTransition(async () => {
                  const res = await setServicePublicStatusAction({
                    code: item.code,
                    publicStatus: next,
                  });
                  if (!res.ok) onError(res.error);
                  refresh();
                });
              }}
            >
              {SERVICE_PUBLIC_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {serviceStatusLabels[status]}
                </option>
              ))}
            </select>
            <label>
              Duration (min)
              <input
                type="number"
                min={15}
                value={item.duration_minutes}
                onChange={(e) =>
                  setItems((rows) =>
                    rows.map((row) =>
                      row.code === item.code
                        ? { ...row, duration_minutes: Number(e.target.value) || 15 }
                        : row,
                    ),
                  )
                }
              />
            </label>
            <label>
              Buffer before
              <input
                type="number"
                min={0}
                value={item.buffer_before_minutes}
                onChange={(e) =>
                  setItems((rows) =>
                    rows.map((row) =>
                      row.code === item.code
                        ? {
                            ...row,
                            buffer_before_minutes: Number(e.target.value) || 0,
                          }
                        : row,
                    ),
                  )
                }
              />
            </label>
            <label>
              Buffer after
              <input
                type="number"
                min={0}
                value={item.buffer_after_minutes}
                onChange={(e) =>
                  setItems((rows) =>
                    rows.map((row) =>
                      row.code === item.code
                        ? {
                            ...row,
                            buffer_after_minutes: Number(e.target.value) || 0,
                          }
                        : row,
                    ),
                  )
                }
              />
            </label>
            <button
              type="button"
              className="button button-outline-dark"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const res = await saveServiceTimingAction({
                    code: item.code,
                    durationMinutes: item.duration_minutes,
                    bufferBeforeMinutes: item.buffer_before_minutes,
                    bufferAfterMinutes: item.buffer_after_minutes,
                  });
                  if (!res.ok) onError(res.error);
                });
              }}
            >
              Save timing
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
