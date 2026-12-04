"use client";
import { useEffect, useState, useTransition } from "react";
import {
  deleteAvailabilityExceptionAction,
  deleteAvailabilityRuleAction,
  listAvailabilityAction,
  saveAvailabilityExceptionAction,
  saveAvailabilityRuleAction,
  saveOwnerSettingsAction,
  listOwnerSettingsAction,
} from "@/app/actions/owner-ops";
import { Icon } from "@/components/Icon";
import { WEEKDAY_LABELS } from "@/lib/availability/windows";
import { localDate } from "@/lib/site-config";

export function OwnerAvailability({
  onError,
}: {
  onError: (message: string) => void;
}) {
  const [rules, setRules] = useState<
    Awaited<ReturnType<typeof listAvailabilityAction>>["rules"]
  >([]);
  const [exceptions, setExceptions] = useState<
    Awaited<ReturnType<typeof listAvailabilityAction>>["exceptions"]
  >([]);
  const [pending, startTransition] = useTransition();
  const [weekday, setWeekday] = useState(1);
  const [startLocal, setStartLocal] = useState("18:00");
  const [endLocal, setEndLocal] = useState("21:00");
  const [day, setDay] = useState(localDate());
  const [closed, setClosed] = useState(true);
  const [overrideStart, setOverrideStart] = useState("09:00");
  const [overrideEnd, setOverrideEnd] = useState("17:00");
  const [note, setNote] = useState("");
  const [minNotice, setMinNotice] = useState("4");
  const [holdMinutes, setHoldMinutes] = useState("15");
  const [maxPerDay, setMaxPerDay] = useState("");
  const [horizon, setHorizon] = useState("45");

  function refresh() {
    startTransition(async () => {
      const [avail, settings] = await Promise.all([
        listAvailabilityAction(),
        listOwnerSettingsAction(),
      ]);
      if (!avail.ok) onError(avail.error);
      if (!settings.ok) onError(settings.error);
      setRules(avail.rules);
      setExceptions(avail.exceptions);
      if (settings.settings) {
        setMinNotice(String(settings.settings.minNoticeHours));
        setHoldMinutes(String(settings.settings.holdMinutes));
        setMaxPerDay(
          settings.settings.maxPerDay > 0 ? String(settings.settings.maxPerDay) : "",
        );
        setHorizon(String(settings.settings.bookingHorizonDays));
      }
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
          <Icon name="clock" size={20} />
        </span>
        <h2>Availability</h2>
      </div>
      <p className="portal-meta">
        Recurring weekly windows and one-time overrides. Times are America/New_York
        wall times. Multiple windows on the same weekday are all offered.
      </p>

      <form
        className="portal-form owner-form-wide"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await saveAvailabilityRuleAction({
              weekday,
              startLocal,
              endLocal,
            });
            if (!res.ok) onError(res.error);
            refresh();
          });
        }}
      >
        <label>
          Weekday
          <select value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
            {WEEKDAY_LABELS.map((label, index) => (
              <option key={label} value={index}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Start
          <input
            type="time"
            value={startLocal}
            onChange={(e) => setStartLocal(e.target.value)}
            required
          />
        </label>
        <label>
          End
          <input
            type="time"
            value={endLocal}
            onChange={(e) => setEndLocal(e.target.value)}
            required
          />
        </label>
        <button className="button button-navy" type="submit" disabled={pending}>
          Add weekly window
        </button>
      </form>

      <ul className="owner-appt-list">
        {rules.map((rule) => (
          <li key={rule.id} className="owner-appt-card owner-rule-row">
            <span>
              {WEEKDAY_LABELS[rule.weekday]} {String(rule.start_local).slice(0, 5)}–
              {String(rule.end_local).slice(0, 5)}
            </span>
            <button
              type="button"
              className="portal-ghost-btn"
              onClick={() => {
                startTransition(async () => {
                  const res = await deleteAvailabilityRuleAction(rule.id);
                  if (!res.ok) onError(res.error);
                  refresh();
                });
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <form
        className="portal-form owner-form-wide"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await saveAvailabilityExceptionAction({
              day,
              isClosed: closed,
              startLocal: overrideStart,
              endLocal: overrideEnd,
              note,
            });
            if (!res.ok) onError(res.error);
            refresh();
          });
        }}
      >
        <label>
          One-time date
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} required />
        </label>
        <label className="owner-check">
          <input
            type="checkbox"
            checked={closed}
            onChange={(e) => setClosed(e.target.checked)}
          />
          Closed all day
        </label>
        {!closed ? (
          <>
            <label>
              Override start
              <input
                type="time"
                value={overrideStart}
                onChange={(e) => setOverrideStart(e.target.value)}
              />
            </label>
            <label>
              Override end
              <input
                type="time"
                value={overrideEnd}
                onChange={(e) => setOverrideEnd(e.target.value)}
              />
            </label>
          </>
        ) : null}
        <label>
          Note
          <input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button className="button button-outline-dark" type="submit" disabled={pending}>
          Save override
        </button>
      </form>
      <ul className="owner-appt-list">
        {exceptions.map((row) => (
          <li key={row.id} className="owner-appt-card owner-rule-row">
            <span>
              {row.day} · {row.is_closed ? "Closed" : `${row.start_local}–${row.end_local}`}
              {row.note ? ` · ${row.note}` : ""}
            </span>
            <button
              type="button"
              className="portal-ghost-btn"
              onClick={() => {
                startTransition(async () => {
                  const res = await deleteAvailabilityExceptionAction(row.id);
                  if (!res.ok) onError(res.error);
                  refresh();
                });
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <form
        className="portal-form owner-form-wide"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const parsed = maxPerDay.trim() === "" ? null : Number(maxPerDay);
            const res = await saveOwnerSettingsAction({
              minNoticeHours: Number(minNotice) || 0,
              holdMinutes: Number(holdMinutes) || 15,
              maxPerDay: parsed === null || Number.isNaN(parsed) ? null : parsed,
              bookingHorizonDays: Number(horizon) || 45,
            });
            if (!res.ok) onError(res.error);
          });
        }}
      >
        <label>
          Minimum notice (hours)
          <input
            type="number"
            min={0}
            value={minNotice}
            onChange={(e) => setMinNotice(e.target.value)}
          />
        </label>
        <label>
          Hold length (minutes)
          <input
            type="number"
            min={5}
            value={holdMinutes}
            onChange={(e) => setHoldMinutes(e.target.value)}
          />
        </label>
        <label>
          Max appointments per day
          <input
            type="number"
            min={0}
            placeholder="Unlimited"
            value={maxPerDay}
            onChange={(e) => setMaxPerDay(e.target.value)}
          />
        </label>
        <label>
          Booking horizon (days)
          <input
            type="number"
            min={7}
            max={180}
            value={horizon}
            onChange={(e) => setHorizon(e.target.value)}
          />
        </label>
        <button className="button button-navy" type="submit" disabled={pending}>
          Save booking windows
        </button>
      </form>
    </div>
  );
}
