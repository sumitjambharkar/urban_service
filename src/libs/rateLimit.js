// Small in-memory sliding-window limiter, keyed per client (IP). It is a first line
// of defence per server instance; per-account lockouts (see twoFactor.js) are
// persisted in the database and hold across instances.
const buckets = new Map();

export function rateLimit(key, { limit = 10, windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return { ok: true };
}

export const clientIp = (request) =>
  (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";

export const tooMany = (retryAfter) =>
  Response.json({ message: "Too many attempts. Please try again later.", error: "Too many attempts. Please try again later." }, { status: 429, headers: { "Retry-After": String(retryAfter) } });
