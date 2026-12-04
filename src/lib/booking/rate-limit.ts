const hits = new Map<string, number[]>();

export function allowAttempt(
  key: string,
  max: number,
  windowMs: number,
  now = Date.now(),
): boolean {
  const cutoff = now - windowMs;
  const prior = (hits.get(key) || []).filter((t) => t > cutoff);
  if (prior.length >= max) {
    hits.set(key, prior);
    return false;
  }
  prior.push(now);
  hits.set(key, prior);
  return true;
}

export function allowBookingAttempt(key: string, now = Date.now()): boolean {
  return allowAttempt(`book:${key}`, 8, 10 * 60 * 1000, now);
}

export function allowPortalAttempt(key: string, now = Date.now()): boolean {
  return allowAttempt(`portal:${key}`, 10, 10 * 60 * 1000, now);
}

export function allowMarketingAttempt(key: string, now = Date.now()): boolean {
  return allowAttempt(`mkt:${key}`, 5, 15 * 60 * 1000, now);
}
