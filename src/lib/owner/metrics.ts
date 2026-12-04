export type AppointmentMetricRow = {
  status: string;
  service_code: string;
  zone_name: string | null;
  estimate_cents: number | null;
  created_at: string;
  booker_contact_id: string | null;
};

export type QuoteMetricRow = {
  status: string;
  total_cents: number;
  created_at: string;
};

export type PaymentMetricRow = {
  status: string;
  amount_cents: number;
  created_at: string;
};

function inRange(iso: string, fromIso: string, toIso: string) {
  return iso >= fromIso && iso < toIso;
}

function countBy<T>(rows: T[], key: (row: T) => string) {
  const map: Record<string, number> = {};
  for (const row of rows) {
    const k = key(row) || "—";
    map[k] = (map[k] || 0) + 1;
  }
  return map;
}

export function computeOwnerMetrics(input: {
  appointments: AppointmentMetricRow[];
  quotes: QuoteMetricRow[];
  payments: PaymentMetricRow[];
  fromIso: string;
  toIso: string;
}) {
  const appts = input.appointments.filter((row) =>
    inRange(row.created_at, input.fromIso, input.toIso),
  );
  const quotes = input.quotes.filter((row) =>
    inRange(row.created_at, input.fromIso, input.toIso),
  );
  const payments = input.payments.filter((row) =>
    inRange(row.created_at, input.fromIso, input.toIso),
  );

  const byStatus = countBy(appts, (row) => row.status);
  const requested =
    (byStatus.requested || 0) +
    (byStatus.awaiting_review || 0) +
    (byStatus.quote_sent || 0) +
    (byStatus.awaiting_acceptance || 0) +
    (byStatus.awaiting_payment || 0);
  const confirmed = byStatus.confirmed || 0;
  const completed = byStatus.completed || 0;
  const cancelled = (byStatus.cancelled || 0) + (byStatus.declined || 0);

  const paid = payments.filter((row) => row.status === "paid");
  const actualRevenueCents = paid.reduce((sum, row) => sum + row.amount_cents, 0);
  const pendingEstimateCents = appts
    .filter((row) =>
      ["requested", "awaiting_review", "quote_sent", "awaiting_acceptance", "awaiting_payment"].includes(
        row.status,
      ),
    )
    .reduce((sum, row) => sum + (row.estimate_cents || 0), 0);

  const sentQuotes = quotes.filter((row) =>
    ["sent", "accepted", "void"].includes(row.status),
  );
  const acceptedQuotes = quotes.filter((row) => row.status === "accepted");
  const quoteAcceptanceRate =
    sentQuotes.length === 0 ? null : acceptedQuotes.length / sentQuotes.length;

  const conversionRate = appts.length === 0 ? null : confirmed / appts.length;

  const contacts = new Set(
    appts.map((row) => row.booker_contact_id).filter(Boolean) as string[],
  );
  const repeatCustomers = [...contacts].filter((id) => {
    const lifetime = input.appointments.filter((row) => row.booker_contact_id === id)
      .length;
    return lifetime > 1;
  }).length;

  const outstandingCents = payments
    .filter((row) => row.status === "pending")
    .reduce((sum, row) => sum + row.amount_cents, 0);

  const revenueByService: Record<string, number> = {};
  for (const row of appts.filter((item) => item.status === "completed")) {
    const key = row.service_code;
    revenueByService[key] = (revenueByService[key] || 0) + (row.estimate_cents || 0);
  }
  for (const row of paid) {
    void row;
  }

  const revenueByArea: Record<string, number> = {};
  for (const row of appts.filter((item) => item.status === "completed")) {
    const key = row.zone_name || "—";
    revenueByArea[key] = (revenueByArea[key] || 0) + (row.estimate_cents || 0);
  }

  return {
    newRequests: requested,
    confirmed,
    completed,
    cancelled,
    total: appts.length,
    actualRevenueCents,
    pendingEstimateCents,
    averageRevenueCents: completed === 0 ? 0 : Math.round(actualRevenueCents / completed),
    quoteAcceptanceRate,
    conversionRate,
    revenueByService,
    revenueByArea,
    repeatCustomers,
    outstandingCents,
    byStatus,
  };
}
