/** Launch provider: Proof Notary-Sourced Transactions (hosted, manual coordination). */
export const DEFAULT_RON_PROVIDER = "Proof NST" as const;

export const RON_PROVIDER_OPTIONS = [
  DEFAULT_RON_PROVIDER,
  "BlueNotary",
  "Other",
] as const;

export type RonProviderOption = (typeof RON_PROVIDER_OPTIONS)[number];

export type RonSessionStatus =
  | "unavailable"
  | "preparing"
  | "ready"
  | "completed"
  | "failed";

/** Hosts allowed for private participant-access URLs (https only). */
const ALLOWED_ACCESS_HOST_SUFFIXES = [
  "proof.com",
  "notarize.com",
  "bluenotary.us",
  "bluenotary.com",
] as const;

export function isAllowedRonAccessUrl(raw: string): { ok: true; href: string } | { ok: false; error: string } {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, error: "Enter a valid https URL from your RON provider." };
  }
  if (url.protocol !== "https:") {
    return { ok: false, error: "Signing-room links must use https." };
  }
  if (url.username || url.password) {
    return { ok: false, error: "URL must not include credentials." };
  }
  const host = url.hostname.toLowerCase();
  const allowed = ALLOWED_ACCESS_HOST_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`),
  );
  if (!allowed) {
    return {
      ok: false,
      error: `URL host must be a known provider domain (${ALLOWED_ACCESS_HOST_SUFFIXES.join(", ")}).`,
    };
  }
  return { ok: true, href: url.toString() };
}

export function providerDisplayName(providerName: string): string {
  if (providerName === DEFAULT_RON_PROVIDER || providerName.toLowerCase().includes("proof")) {
    return "Proof";
  }
  if (providerName.toLowerCase().includes("blue")) {
    return "BlueNotary";
  }
  return providerName;
}
