"use client";
import { useState, useTransition } from "react";
import { cancelAppointmentAction } from "@/app/actions/appointment";
import { Icon } from "@/components/Icon";
import Toast, { useToast } from "@/components/Toast";

export function CancelAppointment({ token }: { token: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const { toast, ticket, show, dismiss } = useToast();

  function submit() {
    startTransition(async () => {
      const result = await cancelAppointmentAction({ token });
      if (!result.ok) {
        setError(result.error);
        show({ tone: "error", title: "Couldn’t cancel", detail: result.error });
        return;
      }
      setDone(true);
      show({
        tone: "info",
        title: "Request cancelled",
        detail: "Any held time was released. This is not a new booking.",
      });
    });
  }

  if (done) {
    return (
      <div className="portal-card appointment-card">
        <p className="portal-eyebrow">CANCELLED</p>
        <h2>This request is cancelled</h2>
        <p className="portal-meta">
          Any held time was released. Start a new request from the homepage if
          you still need a notary.
        </p>
      </div>
    );
  }

  return (
    <div className="portal-card appointment-card">
      <Toast toast={toast} ticket={ticket} onDismiss={dismiss} />
      <p className="portal-eyebrow">NO LONGER NEEDED?</p>
      <h2>Cancel this request</h2>
      <p className="portal-meta">
        Cancelling releases any held time. It does not create a new appointment.
      </p>
      <label className="reschedule-confirm">
        <input
          type="checkbox"
          checked={confirm}
          onChange={(event) => setConfirm(event.target.checked)}
        />
        <span>I understand this releases the current hold or request.</span>
      </label>
      {error ? (
        <p className="owner-alert" role="alert">
          <Icon name="shield" size={16} />
          <span>{error}</span>
        </p>
      ) : null}
      <button
        type="button"
        className="button button-outline-dark"
        disabled={!confirm || pending}
        onClick={submit}
      >
        {pending ? <span className="wait-dot" aria-hidden="true" /> : null}
        {pending ? "Cancelling…" : "Cancel request"}
      </button>
    </div>
  );
}
