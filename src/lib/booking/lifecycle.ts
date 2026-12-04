const TERMINAL = new Set([
  "cancelled",
  "completed",
  "expired",
  "declined",
  "no_show",
]);

const IN_SESSION = new Set(["in_progress"]);

export function canCustomerCancel(status: string): boolean {
  return !TERMINAL.has(status) && !IN_SESSION.has(status);
}

export function canCustomerReschedule(status: string): boolean {
  return canCustomerCancel(status);
}

/** A customer-picked time is always a hold. Confirmed times drop back to review. */
export function statusAfterCustomerReschedule(current: string): string {
  if (current === "confirmed") return "awaiting_review";
  return current;
}

export function isBusinessAccountsLive(flag: unknown): boolean {
  return flag === true;
}
