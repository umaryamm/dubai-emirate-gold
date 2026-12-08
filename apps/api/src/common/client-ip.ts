import type { Request } from "express";

/**
 * The website (Next.js server) calls the API on behalf of visitors, so every request
 * would look like it comes from the web server. The web server sends the visitor's IP
 * in x-forwarded-for together with a shared secret (x-internal-key). We only trust
 * x-forwarded-for when the secret matches, so outsiders can't fake their IP.
 */
export function clientIp(req: Request): string {
  const key = process.env.INTERNAL_API_KEY;
  if (key && req.headers["x-internal-key"] === key) {
    const fwd = req.headers["x-forwarded-for"];
    const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.ip ?? req.socket.remoteAddress ?? "unknown";
}
