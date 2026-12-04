export const siteConfig = {
  name: "Provenpaper",
  phone: process.env.NEXT_PUBLIC_PHONE || "4075550199",
  phoneDisplay: process.env.NEXT_PUBLIC_PHONE_DISPLAY || "(407) 555-0199",
  origin: process.env.NEXT_PUBLIC_SITE_URL || "https://provenpaper.com",
  bookingUrl: process.env.NEXT_PUBLIC_BOOKING_URL || "",
  areas: [
    "Orlando",
    "Winter Park",
    "Lake Mary",
    "Kissimmee",
    "Winter Garden",
    "Oviedo",
  ],
  surroundingCommunities: ["Winter Springs", "Sanford"],
};
export type Service = "mobile" | "online" | "loan" | "care";
export const serviceNames: Record<Service, string> = {
  mobile: "Mobile notarization",
  online: "Remote online notarization",
  loan: "Loan signing",
  care: "Hospital & senior care",
};

/** Published starting appointment totals (USD). Notarial acts itemized within quote. */
export const serviceStartingPrices: Record<
  Service,
  { fromCents: number; label: string; blurb: string }
> = {
  mobile: {
    fromCents: 1000,
    label: "$10 / act",
    blurb: "Florida statutory maximum for ordinary in-person notarial acts.",
  },
  online: {
    fromCents: 2500,
    label: "$25 / act",
    blurb:
      "Florida statutory maximum for online notarial acts. Hosted via Proof NST when live.",
  },
  loan: {
    fromCents: 17500,
    label: "From $175",
    blurb:
      "Professional signing coordination, standard printing, local travel, and document return. Final price confirmed after reviewing the package.",
  },
  care: {
    fromCents: 8500,
    label: "From $85",
    blurb:
      "Local travel, facility coordination, up to 30 minutes on-site, and one notarial act. Additional services quoted upfront.",
  },
};

/** Local travel radius for starting package prices (road miles). */
export const LOCAL_TRAVEL_MILES = 10;

/**
 * Hero ticker offerings — launch menu + extended ProvenPaper opportunities.
 * Sourced from docs/A notary business can earn.md (customer-facing labels).
 */
export const heroTickerServices = [
  "Mobile notary",
  "Group / workplace signings",
  "Loan signings",
  "Online notarization",
  "General notary",
  "After-hours & urgent mobile",
  "Hospital & senior facility visits",
  "Estate-document signing",
  "In-person electronic notary (IPEN)",
  "Construction & contractor documents",
  "Automotive & dealership notarization",
  "Family, adoption & school documents",
  "Business, insurance & financial documents",
  "Copy certification",
  "VIN verification",
  "Safe-deposit-box inventory",
  "Wedding officiant",
  "Oath administrator",
  "Jail & correctional-facility notary",
  "Office & walk-in notary",
  "Remote online notarization (RON)",
  "Contract RON for businesses",
  "Remote loan signing",
  "RON for travelers abroad",
  "Remote witness coordination",
  "Apostille facilitation",
  "Form I-9 authorized representative",
  "Document witness & coordinator",
  "Document concierge & courier",
  "Fingerprinting",
  "Process serving",
  "Field inspections",
  "Translation & interpretation",
  "Recurring business accounts",
  "Signing service coordination",
] as const;

export const appointmentStatusLabels: Record<string, string> = {
  requested: "Received — awaiting review",
  awaiting_review: "Under review",
  awaiting_payment: "Awaiting payment",
  quote_sent: "Quote sent",
  awaiting_acceptance: "Awaiting your acceptance",
  in_progress: "In progress",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
  no_show: "No-show",
  expired: "Expired",
  declined: "Declined",
};

export function formatMoneyCents(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
export function localDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function formatDate(value: string) {
  if (!value) return "Choose a date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(value + "T12:00:00Z"));
}
export function getBookingUrl(raw: string) {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}
