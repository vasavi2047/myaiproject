import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
export const sha256 = value => crypto.createHash("sha256").update(value).digest("hex");
export const randomToken = () => crypto.randomBytes(48).toString("base64url");
export function signAccessToken(userId) {
  return jwt.sign({ tokenType: "access" }, env.jwtAccessSecret, { subject: String(userId), issuer: env.jwtIssuer, audience: env.jwtAudience, expiresIn: "15m", algorithm: "HS256" });
}
export function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.jwtAccessSecret, { issuer: env.jwtIssuer, audience: env.jwtAudience, algorithms: ["HS256"] });
  if (payload.tokenType !== "access") throw new Error("Invalid token type.");
  return payload;
}
export function refreshCookieOptions() {
  return { httpOnly: true, secure: env.refreshCookieSecure, sameSite: env.refreshCookieSameSite, path: "/api/auth", maxAge: 7 * 24 * 60 * 60 * 1000 };
}