import dotenv from "dotenv";
dotenv.config({ path: process.env.ENV_FILE || "../.env" });
dotenv.config();
const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a valid TCP port.");
const requiredSecret = process.env.JWT_ACCESS_SECRET || "";
const sameSite = (process.env.REFRESH_COOKIE_SAME_SITE || "lax").toLowerCase();
if (!["lax", "strict", "none"].includes(sameSite)) throw new Error("REFRESH_COOKIE_SAME_SITE must be lax, strict, or none.");
if (sameSite === "none" && process.env.NODE_ENV !== "production") throw new Error("SameSite=None requires production Secure cookies.");
if (process.env.NODE_ENV === "production" && requiredSecret.length < 32) throw new Error("JWT_ACCESS_SECRET must contain at least 32 characters in production.");
export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  port,
  mongoUri: process.env.MONGODB_URI || "",
  clientOrigins: (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",").map(x => x.trim()).filter(Boolean),
  jwtAccessSecret: requiredSecret || "development-only-change-this-secret-before-deploying",
  jwtIssuer: process.env.JWT_ISSUER || "marketpulse-api",
  jwtAudience: process.env.JWT_AUDIENCE || "marketpulse-client",
  refreshCookieName: "mp_refresh",
  refreshCookieSecure: process.env.NODE_ENV === "production",
  refreshCookieSameSite: sameSite
});