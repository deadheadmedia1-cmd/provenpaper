export const PRICE_CATEGORIES = [
  "notarial",
  "travel",
  "printing",
  "coordination",
  "time",
  "other",
] as const;
export type PriceCategory = (typeof PRICE_CATEGORIES)[number];

export const priceCategoryLabels: Record<PriceCategory, string> = {
  notarial: "Statutory notarial fee",
  travel: "Travel",
  printing: "Printing",
  coordination: "Coordination",
  time: "Additional time",
  other: "Other lawful ancillary",
};

/** Florida ordinary per-act caps in cents. Owner may not publish a higher notarial line. */
export const NOTARIAL_CAP_CENTS: Record<string, number> = {
  mobile: 1000,
  care: 1000,
  loan: 1000,
  online: 2500,
};

export type QuoteLine = {
  label: string;
  amount_cents: number;
  quantity: number;
  category?: string;
};

export function quoteTotalCents(items: QuoteLine[]): number {
  return items.reduce((sum, item) => {
    const qty = Number.isFinite(item.quantity) ? item.quantity : 0;
    const amount = Number.isFinite(item.amount_cents) ? item.amount_cents : 0;
    return sum + Math.round(amount) * Math.max(0, Math.round(qty));
  }, 0);
}

export function notarialCapError(input: {
  serviceCode: string;
  category: string;
  perAct: boolean;
  amountCents: number;
}): string | null {
  if (input.category !== "notarial") return null;
  const cap = NOTARIAL_CAP_CENTS[input.serviceCode] ?? 1000;
  if (input.perAct && input.amountCents > cap) {
    return `Notarial per-act lines cannot exceed $${(cap / 100).toFixed(0)} for ${input.serviceCode} (Fla. Stat. caps).`;
  }
  if (!input.perAct && input.amountCents > cap) {
    return "A notarial line that is not per-act still cannot exceed the statutory per-act cap. Split travel/coordination into their own categories.";
  }
  return null;
}

export function isPriceCategory(value: string): value is PriceCategory {
  return (PRICE_CATEGORIES as readonly string[]).includes(value);
}
