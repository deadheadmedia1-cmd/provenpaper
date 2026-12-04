"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { unsubscribeMarketingAction } from "@/app/actions/marketing";
import { Icon } from "@/components/Icon";

type Result =
  | { ok: true; email: string }
  | { ok: false; error: string }
  | null;

export default function UnsubscribeClient({ token }: { token: string }) {
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();

  function onUnsubscribe() {
    startTransition(async () => {
      const next = await unsubscribeMarketingAction(token);
      setResult(next);
    });
  }

  if (result?.ok) {
    return (
      <div className="portal-status-card portal-status-enter">
        <div className="portal-status-icon" aria-hidden>
          <Icon name="check" size={28} />
        </div>
        <p className="portal-eyebrow">Mailing list</p>
        <h1 className="portal-status-title">You&apos;re unsubscribed</h1>
        <p className="portal-lead">
          <strong className="portal-email">{result.email}</strong> will no longer
          receive marketing emails. Transactional booking messages may still be
          sent when needed for an appointment.
        </p>
        <div className="portal-status-actions">
          <Link className="button button-navy" href="/">
            Return home
          </Link>
        </div>
      </div>
    );
  }

  if (result && !result.ok) {
    return (
      <div className="portal-status-card portal-status-card--error portal-status-enter">
        <div className="portal-status-icon portal-status-icon--error" aria-hidden>
          <Icon name="close" size={26} />
        </div>
        <p className="portal-eyebrow">Mailing list</p>
        <h1 className="portal-status-title">Unsubscribe failed</h1>
        <p className="portal-lead">{result.error}</p>
        <div className="portal-status-actions">
          <Link className="button button-navy" href="/">
            Return home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="portal-status-card portal-status-enter">
      <div className="portal-status-icon" aria-hidden>
        <Icon name="document" size={26} />
      </div>
      <p className="portal-eyebrow">Mailing list</p>
      <h1 className="portal-status-title">Leave the mailing list?</h1>
      <p className="portal-lead">
        Confirm below to stop marketing updates. You can subscribe again later
        from the homepage if you change your mind.
      </p>
      <div className="portal-status-actions">
        <button
          type="button"
          className="button button-navy"
          disabled={pending}
          onClick={onUnsubscribe}
        >
          {pending ? "Updating…" : "Unsubscribe"}
        </button>
        <Link className="portal-text-link" href="/">
          Keep me subscribed — return home
        </Link>
      </div>
    </div>
  );
}
