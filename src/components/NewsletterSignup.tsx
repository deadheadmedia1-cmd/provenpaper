"use client";
import { useEffect, useState, useTransition } from "react";
import { subscribeMarketingAction } from "@/app/actions/marketing";
import Toast, { useToast } from "./Toast";

export default function NewsletterSignup({
  title = "Get practical notary updates",
  description = "Occasional tips for smoother appointments, scheduling windows, and Central Florida service notes—never spam. Confirm by email; leave anytime.",
  buttonLabel = "Keep me in the loop",
  source = "newsletter_band",
  className = "newsletter-band",
}: {
  title?: string;
  description?: string;
  buttonLabel?: string;
  source?: string;
  className?: string;
}) {
  const [email, setEmail] = useState("");
  const { toast, ticket, show: setToast, dismiss: dismissToast } = useToast();
  const [pending, startTransition] = useTransition();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  const soon = className.includes("soon-launch");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setToast({
        tone: "error",
        title: "Email needed",
        detail: "Enter a valid email so we can send the confirmation link.",
      });
      return;
    }
    startTransition(async () => {
      const result = await subscribeMarketingAction(value, source);
      if (result.ok) {
        setEmail("");
        setToast({
          tone: "success",
          title: "Email sent",
          detail:
            "We’ve sent a confirmation link to your inbox. It expires in about 24 hours.",
          actionLabel: "Got it",
          onAction: () => undefined,
        });
      } else {
        setToast({
          tone: "error",
          title: "Could not subscribe",
          detail: result.error,
        });
      }
    });
  }

  return (
    <section
      id="newsletter"
      className={className}
      aria-labelledby="newsletter-title"
    >
      <Toast toast={toast} ticket={ticket} onDismiss={dismissToast} />
      <div className="newsletter-inner">
        <h3 id="newsletter-title">{title}</h3>
        <p>{description}</p>
        {ready ? (
          <form className="newsletter-form" onSubmit={onSubmit} noValidate>
            <input
              type="email"
              required
              name="newsletter-email"
              autoComplete="off"
              data-lpignore="true"
              data-1p-ignore="true"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Email for mailing list"
            />
            <button
              className={`button ${soon ? "button-gold" : "button-navy"}`}
              type="submit"
              disabled={pending}
            >
              {pending ? (
                <span className="wait-dot" aria-hidden="true" />
              ) : null}
              {pending ? "Sending…" : buttonLabel}
            </button>
          </form>
        ) : (
          <div className="newsletter-form" aria-hidden="true">
            <div className="newsletter-form-placeholder" />
          </div>
        )}
      </div>
    </section>
  );
}
