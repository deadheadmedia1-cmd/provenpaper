"use client";
import { useState, useTransition } from "react";
import { respondToQuoteAction } from "@/app/actions/quotes";
import { formatMoneyCents } from "@/lib/site-config";
import { priceCategoryLabels, type PriceCategory } from "@/lib/pricing/rules";
import { Icon } from "@/components/Icon";
import Toast, { useToast } from "@/components/Toast";

type QuoteItem = {
  id: string;
  label: string;
  amount_cents: number;
  quantity: number;
  category?: string | null;
};

export function QuoteRespond({
  token,
  quote,
}: {
  token: string;
  quote: {
    id: string;
    status: string;
    total_cents: number;
    note?: string | null;
    quote_items?: QuoteItem[] | QuoteItem | null | unknown;
  };
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const { toast, ticket, show, dismiss } = useToast();
  const items = Array.isArray(quote.quote_items)
    ? quote.quote_items
    : quote.quote_items
      ? [quote.quote_items]
      : [];
  const awaiting = quote.status === "sent";

  function respond(accept: boolean) {
    setError("");
    startTransition(async () => {
      const res = await respondToQuoteAction({
        token,
        quoteId: quote.id,
        accept,
      });
      if (!res.ok) {
        setError(res.error);
        show({ tone: "error", title: "Couldn’t update quote", detail: res.error });
        return;
      }
      const next = accept
        ? "Quote accepted. This is not a confirmed appointment until the notary confirms a time."
        : "Quote declined. The notary will follow up if another option is available.";
      setMessage(next);
      show({
        tone: accept ? "success" : "info",
        title: accept ? "Quote accepted" : "Quote declined",
        detail: next,
      });
    });
  }

  return (
    <div className="portal-card appointment-card">
      <Toast toast={toast} ticket={ticket} onDismiss={dismiss} />
      <p className="portal-eyebrow">ITEMIZED QUOTE</p>
      <h2>Review this quote</h2>
      <p className="portal-meta">
        Accepting a quote is not a confirmed booking and does not charge a card.
      </p>
      <ul className="quote-lines">
        {items.map((item) => (
          <li key={item.id}>
            <span>
              {item.label}
              <small>
                {item.category
                  ? priceCategoryLabels[item.category as PriceCategory] || item.category
                  : ""}
                {item.quantity > 1 ? ` · ×${item.quantity}` : ""}
              </small>
            </span>
            <strong>
              {formatMoneyCents((item.amount_cents || 0) * (item.quantity || 1))}
            </strong>
          </li>
        ))}
      </ul>
      <p className="quote-total">
        Total {formatMoneyCents(quote.total_cents || 0)}
      </p>
      {quote.note ? <p className="portal-lead">{quote.note}</p> : null}
      {error ? (
        <p className="owner-alert" role="alert">
          <Icon name="shield" size={16} />
          <span>{error}</span>
        </p>
      ) : null}
      {message ? (
        <p className="owner-ron-notice" role="status">
          {message}
        </p>
      ) : null}
      {awaiting && !message ? (
        <div className="portal-actions">
          <button
            type="button"
            className="button button-navy"
            disabled={pending}
            onClick={() => respond(true)}
          >
            {pending ? "Saving…" : "Accept quote"}
          </button>
          <button
            type="button"
            className="button button-outline-dark"
            disabled={pending}
            onClick={() => respond(false)}
          >
            {pending ? "Saving…" : "Decline quote"}
          </button>
        </div>
      ) : (
        <p className="portal-meta">Status: {quote.status.replaceAll("_", " ")}</p>
      )}
    </div>
  );
}
