import { siteConfig } from "@/lib/site-config";

/** North American 555-01xx numbers are reserved fictional placeholders. */
export function isVerifiedPublicPhone(phone = siteConfig.phone): boolean {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return false;
  const national = digits.slice(-10);
  return !/^55501/.test(national.slice(3));
}

export function verifiedTelephone(): string | undefined {
  if (!isVerifiedPublicPhone()) return undefined;
  const digits = siteConfig.phone.replace(/\D/g, "");
  const national = digits.slice(-10);
  return `+1${national}`;
}

export const verifiedLocality = {
  addressLocality: "Orlando",
  addressRegion: "FL",
  addressCountry: "US",
} as const;
