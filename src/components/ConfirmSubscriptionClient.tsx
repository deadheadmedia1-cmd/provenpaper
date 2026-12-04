"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { confirmMarketingAction } from "@/app/actions/marketing";
import { Icon } from "@/components/Icon";

type Result =
  | { ok: true; email: string }
  | { ok: false; error: string }
  | null;

export default function ConfirmSubscriptionClient({ token }: { token: string }) {
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();

  function onConfirm() {
    startTransition(async () => {
      const next = await confirmMarketingAction(token);
      setResult(next);
    });
  }

  if (result?.ok) {
    return (
      <div className="portal-status-card portal-status-card--success portal-status-enter">
        <div className="portal-status-icon portal-status-icon--success" aria-hidden>
          <Icon name="check" size={28} />
        </div>
        <p className="portal-eyebrow">Mailing list</p>
        <h1 className="portal-status-title">You&apos;re on the list</h1>
        <p className="portal-lead">
          Thanks — <strong className="portal-email">{result.email}</strong> is
          confirmed for practical notary updates. We&apos;ll keep messages useful
          and easy to leave anytime.
        </p>
        <div className="portal-status-actions">
          <Link className="button button-navy" href="/#booking">
            Book a notary
          </Link>
          <Link className="button button-outline-dark" href="/">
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
        <h1 className="portal-status-title">Confirmation didn&apos;t go through</h1>
        <p className="portal-lead">{result.error}</p>
        <div className="portal-status-actions">
          <Link className="button button-navy" href="/#newsletter">
            Try signing up again
          </Link>
          <Link className="button button-outline-dark" href="/">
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
      <p className="portal-eyebrow">One last step</p>
      <h1 className="portal-status-title">Confirm your subscription</h1>
      <p className="portal-lead">
        Finish double opt-in with the button below. We ask for a click so
        automated email scanners cannot confirm for you.
      </p>
      <ul className="portal-status-points">
        <li>
          <span className="portal-status-point-icon" aria-hidden>
            <Icon name="shield" size={16} />
          </span>
          No spam — practical notary updates only
        </li>
        <li>
          <span className="portal-status-point-icon" aria-hidden>
            <Icon name="lock" size={16} />
          </span>
          Unsubscribe anytime from any message
        </li>
      </ul>
      <div className="portal-status-actions">
        <button
          type="button"
          className="button button-navy"
          disabled={pending}
          onClick={onConfirm}
        >
          {pending ? "Confirming…" : "Confirm email preferences"}
        </button>
        <Link className="portal-text-link" href="/">
          Not now — return home
        </Link>
      </div>
    </div>
  );
}
