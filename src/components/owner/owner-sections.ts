export const OWNER_SECTIONS = [
  "overview",
  "bookings",
  "calendar",
  "customers",
  "quotes",
  "services",
  "pricing",
  "availability",
  "payments",
  "analytics",
  "settings",
] as const;

export type OwnerSection = (typeof OWNER_SECTIONS)[number];

export const ownerSectionLabels: Record<OwnerSection, string> = {
  overview: "Overview",
  bookings: "Bookings",
  calendar: "Calendar",
  customers: "Customers",
  quotes: "Quotes",
  services: "Services",
  pricing: "Pricing",
  availability: "Availability",
  payments: "Payments",
  analytics: "Analytics",
  settings: "Settings",
};

export function isOwnerSection(value: string | null): value is OwnerSection {
  return Boolean(value && (OWNER_SECTIONS as readonly string[]).includes(value));
}
