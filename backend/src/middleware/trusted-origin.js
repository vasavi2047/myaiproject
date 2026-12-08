import { env } from "../config/env.js";

/**
 * SameSite cookies are the primary browser defense; this Origin allowlist is
 * an additional CSRF boundary for endpoints that authenticate with cookies.
 * Requests without Origin remain available to non-browser API clients.
 */
export function requireTrustedOrigin(req, res, next) {
  const origin = req.get("origin");
  if (!origin) return next();
  if (origin === "null" || !env.clientOrigins.includes(origin)) {
    return res.status(403).json({
      success: false,
      error: { code: "UNTRUSTED_ORIGIN", message: "This request origin is not allowed." }
    });
  }
  return next();
}
