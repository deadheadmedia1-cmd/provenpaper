"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { listOwnerAppointmentsAction } from "@/app/actions/owner";
import {
  listOwnerQuotesAction,
  listPriceRulesAction,
  saveQuoteDraftAction,
  sendQuoteAction,
  voidQuoteAction,
} from "@/app/actions/owner-ops";
import { Icon } from "@/components/Icon";
import {
  PRICE_CATEGORIES,
  priceCategoryLabels,
  quoteTotalCents,
  type PriceCategory,
} from "@/lib/pricing/rules";
import { formatMoneyCents, serviceNames, type Service } from "@/lib/site-config";
import type { ToastPayload } from "@/components/Toast";

type Line = {
  label: string;
  amountCents: number;
  quantity: number;
  category: PriceCategory;
};

export function OwnerQuotes({
  onError,
  onNotice,
  appointmentId,
}: {
  onError: (message: string) => void;
  onNotice?: (toast: ToastPayload) => void;
  appointmentId?: string;
}) {
  const [quotes, setQuotes] = useState<
    Awaited<ReturnType<typeof listOwnerQuotesAction>>["items"]
  >([]);
  const [appointments, setAppointments] = useState<
    Awaited<ReturnType<typeof listOwnerAppointmentsAction>>["items"]
  >([]);
  const [prices, setPrices] = useState<
    Awaited<ReturnType<typeof listPriceRulesAction>>["items"]
  >([]);
  const [selectedAppointment, setSelectedAppointment] = useState(appointmentId || "");
  const [quoteId, setQuoteId] = useState<string | undefined>();
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [pending, startTransition] = useTransition();

  function refresh() {
    startTransition(async () => {
      const [q, a, p] = await Promise.all([
        listOwnerQuotesAction(),
        listOwnerAppointmentsAction(),
        listPriceRulesAction(),
      ]);
      if (!q.ok) onError(q.error);
      if (!a.ok) onError(a.error);
      if (!p.ok) onError(p.error);
      setQuotes(q.items);
      setAppointments(a.items);
      setPrices(p.items);
    });
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (appointmentId) setSelectedAppointment(appointmentId);
  }, [appointmentId]);

  const selected = appointments.find((row) => row.id === selectedAppointment);
  const catalog = useMemo(
    () =>
      prices.filter(
        (row) =>
          row.active &&
          (!selected || String(row.service_code) === String(selected.service_code)),
      ),
    [prices, selected],
  );
  const total = quoteTotalCents(
    lines.map((line) => ({
      label: line.label,
      amount_cents: line.amountCents,
      quantity: line.quantity,
      category: line.category,
    })),
  );

  function loadFromCatalog() {
    if (!selected) return;
    const actCount = Number(selected.act_count) || 1;
    const next = catalog.map((row) => ({
      label: String(row.label),
      amountCents: Number(row.amount_cents) || 0,
      quantity: row.per_act ? actCount : 1,
      category: (row.category as PriceCategory) || "other",
    }));
    setLines(
      next.length
        ? next
        : [
            {
              label: "Notarial act",
              amountCents: 1000,
              quantity: actCount,
              category: "notarial",
            },
          ],
    );
    setQuoteId(undefined);
    setNote("");
  }

  return (
    <div className="portal-card">
      <div className="portal-card-title-row">
        <span className="portal-card-icon" aria-hidden="true">
          <Icon name="document" size={20} />
        </span>
        <h2>Quotes</h2>
      </div>
      <p className="portal-meta">
        Itemize statutory notarial fees separately from travel, printing, and
        coordination. Sending a quote does not confirm the appointment.
      </p>

      <form
        className="portal-form owner-form-wide"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await saveQuoteDraftAction({
              quoteId,
              appointmentId: selectedAppointment,
              note,
              items: lines,
            });
            if (!res.ok) {
              onError(res.error);
              return;
            }
            setQuoteId(res.quoteId);
            onNotice?.({
              tone: "success",
              title: "Draft saved",
              detail: "Sending a quote still does not confirm the appointment.",
            });
            refresh();
          });
        }}
      >
        <label>
          Appointment
          <select
            value={selectedAppointment}
            onChange={(e) => {
              setSelectedAppointment(e.target.value);
              setQuoteId(undefined);
            }}
            required
          >
            <option value="">Select a request</option>
            {appointments.map((row) => {
              const contact = Array.isArray(row.contacts)
                ? row.contacts[0]
                : row.contacts;
              return (
                <option key={row.id} value={row.id}>
                  {serviceNames[row.service_code as Service] || row.service_code} ·{" "}
                  {(contact as { full_name?: string } | null)?.full_name || "Customer"}{" "}
                  · {String(row.status)}
                </option>
              );
            })}
          </select>
        </label>
        <button
          type="button"
          className="button button-outline-dark"
          onClick={loadFromCatalog}
          disabled={!selectedAppointment}
        >
          Prefill from price rules
        </button>
        {lines.map((line, index) => (
          <div key={`${line.label}-${index}`} className="owner-quote-line">
            <label>
              Line
              <input
                value={line.label}
                onChange={(e) => {
                  const next = [...lines];
                  next[index] = { ...line, label: e.target.value };
                  setLines(next);
                }}
              />
            </label>
            <label>
              Category
              <select
                value={line.category}
                onChange={(e) => {
                  const next = [...lines];
                  next[index] = {
                    ...line,
                    category: e.target.value as PriceCategory,
                  };
                  setLines(next);
                }}
              >
                {PRICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {priceCategoryLabels[cat]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Amount (USD)
              <input
                type="number"
                min={0}
                step="0.01"
                value={(line.amountCents / 100).toFixed(2)}
                onChange={(e) => {
                  const next = [...lines];
                  next[index] = {
                    ...line,
                    amountCents: Math.round(Number(e.target.value) * 100),
                  };
                  setLines(next);
                }}
              />
            </label>
            <label>
              Qty
              <input
                type="number"
                min={1}
                value={line.quantity}
                onChange={(e) => {
                  const next = [...lines];
                  next[index] = {
                    ...line,
                    quantity: Number(e.target.value) || 1,
                  };
                  setLines(next);
                }}
              />
            </label>
            <button
              type="button"
              className="portal-ghost-btn"
              onClick={() => setLines(lines.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className="button button-outline-dark"
          onClick={() =>
            setLines([
              ...lines,
              {
                label: "",
                amountCents: 0,
                quantity: 1,
                category: "other",
              },
            ])
          }
        >
          Add line
          <Icon name="plus" size={16} />
        </button>
        <label>
          Note to customer
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="No document contents or ID numbers."
          />
        </label>
        <p className="portal-meta">
          Quote total {formatMoneyCents(total)}. Stripe live charging stays off.
        </p>
        <div className="portal-actions">
          <button className="button button-outline-dark" type="submit" disabled={pending}>
            Save draft
          </button>
          <button
            className="button button-navy"
            type="button"
            disabled={pending || !quoteId}
            onClick={() => {
              if (!quoteId) return;
              startTransition(async () => {
                const res = await sendQuoteAction(quoteId);
                if (!res.ok) {
                  onError(res.error);
                  return;
                }
                onNotice?.({
                  tone: "success",
                  title: "Quote sent",
                  detail: "The customer can accept it from their appointment page. That is not a confirmation.",
                });
                refresh();
              });
            }}
          >
            Send quote
          </button>
        </div>
      </form>

      {!quotes.length ? (
        <div className="portal-empty">No quotes yet.</div>
      ) : (
        <ul className="owner-appt-list">
          {quotes.map((quote) => {
            const appt = Array.isArray(quote.appointments)
              ? quote.appointments[0]
              : quote.appointments;
            const contact = appt
              ? Array.isArray(
                  (appt as { contacts?: unknown }).contacts,
                )
                ? (appt as { contacts: Array<{ full_name?: string }> }).contacts[0]
                : (appt as { contacts?: { full_name?: string } }).contacts
              : null;
            return (
              <li key={quote.id} className="owner-appt-card">
                <div className="owner-appt-card-title">
                  <span className={`status-pill ${quote.status}`}>{quote.status}</span>
                  <strong>{formatMoneyCents(Number(quote.total_cents) || 0)}</strong>
                </div>
                <p className="portal-meta">
                  {(contact as { full_name?: string } | null)?.full_name || "Customer"}
                  {appt
                    ? ` · ${serviceNames[(appt as { service_code: Service }).service_code] || (appt as { service_code: string }).service_code}`
                    : ""}
                </p>
                <div className="portal-actions">
                  <button
                    type="button"
                    className="button button-outline-dark"
                    onClick={() => {
                      setSelectedAppointment(String(quote.appointment_id));
                      setQuoteId(quote.id);
                      setNote(String(quote.note || ""));
                      const items = Array.isArray(quote.quote_items)
                        ? quote.quote_items
                        : [];
                      setLines(
                        items.map((item) => ({
                          label: String(item.label),
                          amountCents: Number(item.amount_cents) || 0,
                          quantity: Number(item.quantity) || 1,
                          category: (item.category as PriceCategory) || "other",
                        })),
                      );
                    }}
                  >
                    Edit
                  </button>
                  {quote.status !== "accepted" && quote.status !== "void" ? (
                    <button
                      type="button"
                      className="button button-outline-dark"
                      onClick={() => {
                        startTransition(async () => {
                          const res = await voidQuoteAction(quote.id);
                          if (!res.ok) {
                            onError(res.error);
                            return;
                          }
                          onNotice?.({
                            tone: "info",
                            title: "Quote voided",
                            detail: "This quote can no longer be accepted.",
                          });
                          refresh();
                        });
                      }}
                    >
                      Void
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
