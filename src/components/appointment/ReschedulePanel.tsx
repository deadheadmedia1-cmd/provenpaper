"use client";
import { useState, useTransition } from "react";
import { fetchAvailabilityAction } from "@/app/actions/booking";
import { rescheduleAppointmentAction } from "@/app/actions/appointment";
import { Icon } from "@/components/Icon";
import Toast, { useToast } from "@/components/Toast";
import { localDate } from "@/lib/site-config";
import type { Slot } from "@/lib/availability/slots";

export function ReschedulePanel({
  token,
  serviceCode,
  reservationId,
  currentWhen,
}: {
  token: string;
  serviceCode: string;
  reservationId?: string | null;
  currentWhen: string;
}) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(localDate());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const { toast, ticket, show, dismiss } = useToast();

  async function loadSlots(nextDate: string) {
    setLoading(true);
    setError("");
    const result = await fetchAvailabilityAction({
      serviceCode,
      dateLocal: nextDate,
      ignoreReservationId: reservationId || undefined,
    });
    setSlots(result.slots);
    setSelected("");
    if (result.error) setError(result.error);
    setLoading(false);
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && !slots.length) void loadSlots(date);
  }

  function submit() {
    if (!selected) {
      setError("Choose an available time.");
      show({
        tone: "error",
        title: "Time needed",
        detail: "Choose an available evening or weekend time.",
      });
      return;
    }
    startTransition(async () => {
      const result = await rescheduleAppointmentAction({
        token,
        startsAt: selected,
      });
      if (!result.ok) {
        setError(result.error);
        show({ tone: "error", title: "Couldn’t reschedule", detail: result.error });
        return;
      }
      show({
        tone: "success",
        title: "New time held",
        detail:
          "The previous time was released. This new time is a hold for review — not a confirmation.",
      });
    });
  }

  return (
    <div className="portal-card appointment-card">
      <Toast toast={toast} ticket={ticket} onDismiss={dismiss} />
      <p className="portal-eyebrow">CHANGE THIS REQUEST</p>
      <h2>Reschedule</h2>
      <p className="portal-meta">
        Current time: {currentWhen}. A new selection is a hold until the notary
        confirms it. This is never a self-confirmed appointment.
      </p>
      <button
        type="button"
        className="button button-outline-dark"
        onClick={toggle}
        aria-expanded={open}
      >
        {open ? "Hide times" : "Pick a new time"}
        <Icon name="calendar" size={16} />
      </button>
      {open ? (
        <div className="reschedule-form">
          <label className="field">
            <span>New date</span>
            <input
              type="date"
              min={localDate()}
              value={date}
              onChange={(event) => {
                const next = event.target.value;
                setDate(next);
                void loadSlots(next);
              }}
            />
          </label>
          {loading ? (
            <p className="slot-loading">
              <span className="wait-dot" aria-hidden="true" />
              Checking evening and weekend times…
            </p>
          ) : slots.length ? (
            <div className="time-grid" role="group" aria-label="Available times">
              {slots.map((slot) => (
                <button
                  key={slot.startsAt}
                  type="button"
                  className={selected === slot.startsAt ? "selected" : ""}
                  aria-pressed={selected === slot.startsAt}
                  onClick={() => setSelected(slot.startsAt)}
                >
                  {slot.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="portal-meta">
              No live times on this date. Try another evening or weekend day.
            </p>
          )}
          {error ? (
            <p className="owner-alert" role="alert">
              <Icon name="shield" size={16} />
              <span>{error}</span>
            </p>
          ) : null}
          <button
            type="button"
            className="button button-navy"
            disabled={pending || !selected}
            onClick={submit}
          >
            {pending ? <span className="wait-dot" aria-hidden="true" /> : null}
            {pending ? "Holding time…" : "Hold this new time"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
