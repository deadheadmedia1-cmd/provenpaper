"use client";
import { useEffect, useState, useTransition } from "react";
import { createAvailabilityExceptionAction } from "@/app/actions/owner";
import { listCalendarReservationsAction } from "@/app/actions/owner-ops";
import { Icon } from "@/components/Icon";
import { localDate, serviceNames, type Service } from "@/lib/site-config";

function weekBounds(anchor: string) {
  const date = new Date(`${anchor}T12:00:00`);
  const day = date.getDay();
  const start = new Date(date);
  start.setDate(date.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  const iso = (d: Date) => d.toISOString();
  return { from: iso(start), to: iso(end), start };
}

export function OwnerCalendar({ onError }: { onError: (message: string) => void }) {
  const [anchor, setAnchor] = useState(localDate());
  const [blockDay, setBlockDay] = useState(localDate());
  const [blockOk, setBlockOk] = useState("");
  const [items, setItems] = useState<
    Awaited<ReturnType<typeof listCalendarReservationsAction>>["items"]
  >([]);
  const [pending, startTransition] = useTransition();

  function refresh(nextAnchor = anchor) {
    const { from, to } = weekBounds(nextAnchor);
    startTransition(async () => {
      const res = await listCalendarReservationsAction({ from, to });
      if (!res.ok) onError(res.error);
      setItems(res.items);
    });
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function blockDaySubmit(e: React.FormEvent) {
    e.preventDefault();
    setBlockOk("");
    const result = await createAvailabilityExceptionAction({
      day: blockDay,
      isClosed: true,
      note: "Owner manual block",
    });
    if (!result.ok) {
      onError(result.error);
      return;
    }
    setBlockOk(`Closed day added for ${blockDay}.`);
  }

  return (
    <div className="portal-card">
      <div className="portal-card-title-row">
        <span className="portal-card-icon" aria-hidden="true">
          <Icon name="calendar" size={20} />
        </span>
        <h2>Calendar</h2>
      </div>
      <p className="portal-meta">
        One shared resource in America/New_York. Holds expire; only confirmed
        rows stay booked.
      </p>
      {blockOk ? (
        <p className="owner-ron-notice" role="status">
          {blockOk}
        </p>
      ) : null}
      <form className="portal-form owner-form-wide" onSubmit={blockDaySubmit}>
        <label>
          Block a day
          <div className="portal-date-field">
            <Icon name="calendar" size={18} />
            <input
              type="date"
              value={blockDay}
              onChange={(e) => setBlockDay(e.target.value)}
              required
              aria-label="Day to close"
            />
          </div>
        </label>
        <button className="button button-navy" type="submit">
          Add closed day
          <Icon name="plus" size={16} />
        </button>
      </form>
      <label className="owner-inline-label">
        Week of
        <input
          type="date"
          value={anchor}
          onChange={(e) => {
            setAnchor(e.target.value);
            refresh(e.target.value);
          }}
        />
      </label>
      {pending && !items.length ? (
        <p className="slot-loading">Loading week…</p>
      ) : !items.length ? (
        <div className="portal-empty">No holds or confirmed times this week.</div>
      ) : (
        <ul className="owner-appt-list">
          {items.map((row) => {
            const appt = Array.isArray(row.appointments)
              ? row.appointments[0]
              : row.appointments;
            return (
              <li key={row.id} className="owner-appt-card">
                <div className="owner-appt-card-title">
                  <span className="table-when">
                    {new Date(row.starts_at).toLocaleString("en-US", {
                      timeZone: "America/New_York",
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                  <span className={`status-pill ${row.status}`}>{row.status}</span>
                </div>
                <p className="portal-meta">
                  {appt
                    ? `${serviceNames[(appt as { service_code: Service }).service_code] || (appt as { service_code: string }).service_code} · ${(appt as { zone_name?: string }).zone_name || "—"}`
                    : "Reservation without an appointment row"}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
