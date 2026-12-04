"use client";
import { useEffect, useState, useTransition } from "react";
import { listPriceRulesAction, savePriceRuleAction } from "@/app/actions/owner-ops";
import { Icon } from "@/components/Icon";
import {
  PRICE_CATEGORIES,
  priceCategoryLabels,
  type PriceCategory,
} from "@/lib/pricing/rules";
import { formatMoneyCents, serviceNames, type Service } from "@/lib/site-config";

export function OwnerPricing({ onError }: { onError: (message: string) => void }) {
  const [items, setItems] = useState<
    Awaited<ReturnType<typeof listPriceRulesAction>>["items"]
  >([]);
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    id: "",
    serviceCode: "mobile" as Service,
    label: "",
    amount: "10.00",
    perAct: true,
    active: true,
    category: "notarial" as PriceCategory,
  });

  function refresh() {
    startTransition(async () => {
      const res = await listPriceRulesAction();
      if (!res.ok) onError(res.error);
      setItems(res.items);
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
          <Icon name="spark" size={20} />
        </span>
        <h2>Pricing rules</h2>
      </div>
      <p className="portal-meta">
        Publish itemized rules the quote composer can reuse. Notarial per-act
        amounts cannot exceed Florida statutory caps. Rules do not auto-add
        extras onto a customer total.
      </p>
      <form
        className="portal-form owner-form-wide"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await savePriceRuleAction({
              id: form.id || undefined,
              serviceCode: form.serviceCode,
              label: form.label,
              amountCents: Math.round(Number(form.amount) * 100),
              perAct: form.perAct,
              active: form.active,
              category: form.category,
            });
            if (!res.ok) {
              onError(res.error);
              return;
            }
            setForm({
              ...form,
              id: "",
              label: "",
            });
            refresh();
          });
        }}
      >
        <label>
          Service
          <select
            value={form.serviceCode}
            onChange={(e) =>
              setForm({ ...form, serviceCode: e.target.value as Service })
            }
          >
            {(Object.keys(serviceNames) as Service[]).map((code) => (
              <option key={code} value={code}>
                {serviceNames[code]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select
            value={form.category}
            onChange={(e) =>
              setForm({ ...form, category: e.target.value as PriceCategory })
            }
          >
            {PRICE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {priceCategoryLabels[cat]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Label
          <input
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            required
          />
        </label>
        <label>
          Amount (USD)
          <input
            type="number"
            min={0}
            step="0.01"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
          />
        </label>
        <label className="owner-check">
          <input
            type="checkbox"
            checked={form.perAct}
            onChange={(e) => setForm({ ...form, perAct: e.target.checked })}
          />
          Per notarial act
        </label>
        <label className="owner-check">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
          />
          Published for quoting
        </label>
        <button className="button button-navy" type="submit" disabled={pending}>
          {form.id ? "Update rule" : "Add rule"}
        </button>
      </form>
      <ul className="owner-appt-list">
        {items.map((row) => (
          <li key={row.id} className="owner-appt-card">
            <div className="owner-appt-card-title">
              <strong>{row.label}</strong>
              <span className={`status-pill ${row.active ? "ready" : "unavailable"}`}>
                {row.active ? "Published" : "Hidden"}
              </span>
            </div>
            <p className="portal-meta">
              {serviceNames[row.service_code as Service] || row.service_code} ·{" "}
              {priceCategoryLabels[row.category as PriceCategory] || row.category} ·{" "}
              {formatMoneyCents(Number(row.amount_cents) || 0)}
              {row.per_act ? " / act" : ""}
            </p>
            <button
              type="button"
              className="button button-outline-dark"
              onClick={() =>
                setForm({
                  id: row.id,
                  serviceCode: row.service_code as Service,
                  label: String(row.label),
                  amount: ((Number(row.amount_cents) || 0) / 100).toFixed(2),
                  perAct: Boolean(row.per_act),
                  active: Boolean(row.active),
                  category: (row.category as PriceCategory) || "other",
                })
              }
            >
              Edit
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
