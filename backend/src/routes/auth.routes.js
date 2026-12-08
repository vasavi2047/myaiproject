import { Router } from "express";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import Membership from "../models/OrganizationMembership.js";
import RefreshSession from "../models/RefreshSession.js";
import { authenticate } from "../middleware/auth.js";
import { requireTrustedOrigin } from "../middleware/trusted-origin.js";
import { env } from "../config/env.js";
import { randomToken, sha256, signAccessToken, refreshCookieOptions } from "../utils/security.js";
const router = Router();
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: "draft-7", legacyHeaders: false });
const normalizeEmail = email => String(email || "").trim().toLowerCase();
const safeMembership = m => ({ membershipId: m._id, organization: { id: m.organizationId._id, name: m.organizationId.name, slug: m.organizationId.slug }, role: m.role });
const setRefreshCookie = (res, token) => res.cookie(env.refreshCookieName, token, refreshCookieOptions());
const clearRefreshCookie = res => res.clearCookie(env.refreshCookieName, { ...refreshCookieOptions(), maxAge: undefined });
async function issueSession(userId, res, session) {
  const raw = randomToken();
  await new RefreshSession({ userId, tokenHash: sha256(raw), tokenFamilyId: randomToken(), expiresAt: new Date(Date.now() + 7 * 86400000) }).save({ session });
  setRefreshCookie(res, raw);
  return signAccessToken(userId);
}
router.post("/register-organization", authLimit, requireTrustedOrigin, async (req, res, next) => {
  let session;
  try {
    const { organizationName, name, email, password } = req.body || {};
    if (!organizationName?.trim() || !name?.trim() || !/^\S+@\S+\.\S+$/.test(normalizeEmail(email)) || typeof password !== "string" || password.length < 10 || password.length > 72) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Provide organization name, name, valid email and a 10–72 character password." } });
    if (Object.hasOwn(req.body, "role") || Object.hasOwn(req.body, "organizationId")) return res.status(400).json({ success: false, error: { code: "PRIVILEGED_FIELDS_NOT_ALLOWED", message: "Role and organizationId cannot be set during public registration." } });
    session = await mongoose.startSession();
    let data;
    await session.withTransaction(async () => {
      const emailNormalized = normalizeEmail(email);
      if (await User.exists({ emailNormalized }).session(session)) throw Object.assign(new Error("An account with this email already exists. Sign in to create another organization."), { status: 409, code: "EMAIL_EXISTS" });
      const user = (await User.create([{ name: name.trim(), emailNormalized, passwordHash: await bcrypt.hash(password, 12) }], { session }))[0];
      const slugBase = organizationName.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "workspace";
      const organization = (await Organization.create([{ name: organizationName.trim(), slug: `${slugBase}-${randomToken().slice(0, 8).toLowerCase()}`, createdByUserId: user._id }], { session }))[0];
      const membership = (await Membership.create([{ organizationId: organization._id, userId: user._id, role: "ADMIN", status: "ACTIVE" }], { session }))[0];
      const accessToken = await issueSession(user._id, res, session);
      data = { user: user.toSafeJSON(), accessToken, organizations: [{ membershipId: membership._id, organization: { id: organization._id, name: organization.name, slug: organization.slug }, role: membership.role }], activeOrganizationId: organization._id };
    });
    return res.status(201).json({ success: true, data });
  } catch (error) { clearRefreshCookie(res); return next(error); }
  finally { if (session) await session.endSession(); }
});
router.post("/login", authLimit, requireTrustedOrigin, async (req, res, next) => {
  try {
    const user = await User.findOne({ emailNormalized: normalizeEmail(req.body?.email) }).select("+passwordHash");
    if (!user || user.status !== "ACTIVE" || !(await bcrypt.compare(String(req.body?.password || ""), user.passwordHash))) return res.status(401).json({ success: false, error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." } });
    user.lastLoginAt = new Date(); await user.save();
    const memberships = await Membership.find({ userId: user._id, status: "ACTIVE" }).populate("organizationId").lean();
    const accessToken = await issueSession(user._id, res);
    return res.json({ success: true, data: { user: user.toSafeJSON(), accessToken, organizations: memberships.filter(m => m.organizationId?.status === "ACTIVE").map(safeMembership) } });
  } catch (error) { return next(error); }
});
router.post("/refresh", authLimit, requireTrustedOrigin, async (req, res, next) => {
  const session = await mongoose.startSession();
  let reusedFamilyId = null;
  try {
    const raw = req.cookies?.[env.refreshCookieName];
    if (!raw) { clearRefreshCookie(res); return res.status(401).json({ success: false, error: { code: "REFRESH_REQUIRED", message: "Refresh session is missing." } }); }
    let accessToken;
    await session.withTransaction(async () => {
      const current = await RefreshSession.findOne({ tokenHash: sha256(raw) }).session(session);
      if (!current) throw Object.assign(new Error("Refresh session is invalid."), { status: 401, code: "REFRESH_INVALID" });
      if (current.revokedAt) { reusedFamilyId = current.tokenFamilyId; return; }
      if (current.expiresAt <= new Date()) throw Object.assign(new Error("Refresh session expired."), { status: 401, code: "REFRESH_EXPIRED" });
      const user = await User.findById(current.userId).session(session);
      if (!user || user.status !== "ACTIVE") throw Object.assign(new Error("Account is unavailable."), { status: 401, code: "ACCOUNT_INACTIVE" });
      const nextRaw = randomToken();
      const replacement = (await RefreshSession.create([{ userId: user._id, tokenHash: sha256(nextRaw), tokenFamilyId: current.tokenFamilyId, expiresAt: new Date(Date.now() + 7 * 86400000) }], { session }))[0];
      current.revokedAt = new Date(); current.replacedBySessionId = replacement._id; current.lastUsedAt = new Date(); await current.save({ session });
      setRefreshCookie(res, nextRaw); accessToken = signAccessToken(user._id);
    });
    if (reusedFamilyId) {
      await RefreshSession.updateMany({ tokenFamilyId: reusedFamilyId, revokedAt: null }, { $set: { revokedAt: new Date() } });
      clearRefreshCookie(res);
      return res.status(401).json({ success: false, error: { code: "REFRESH_REUSE", message: "Refresh token reuse detected; this session family was revoked." } });
    }
    return res.json({ success: true, data: { accessToken } });
  } catch (error) { clearRefreshCookie(res); return next(error); }
  finally { await session.endSession(); }
});
router.post("/logout", requireTrustedOrigin, async (req, res, next) => {
  try { const raw = req.cookies?.[env.refreshCookieName]; if (raw) await RefreshSession.updateOne({ tokenHash: sha256(raw), revokedAt: null }, { $set: { revokedAt: new Date() } }); clearRefreshCookie(res); return res.json({ success: true, data: { message: "Signed out." } }); } catch (e) { return next(e); }
});
router.post("/logout-all", authenticate, async (req, res, next) => {
  try { await RefreshSession.updateMany({ userId: req.user._id, revokedAt: null }, { $set: { revokedAt: new Date() } }); clearRefreshCookie(res); return res.json({ success: true, data: { message: "All sessions revoked." } }); } catch (e) { return next(e); }
});
router.get("/me", authenticate, async (req, res, next) => {
  try { const memberships = await Membership.find({ userId: req.user._id, status: "ACTIVE" }).populate("organizationId").lean(); return res.json({ success: true, data: { user: req.user.toSafeJSON(), organizations: memberships.filter(m => m.organizationId?.status === "ACTIVE").map(safeMembership) } }); } catch (e) { return next(e); }
});
router.post("/change-password", authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof newPassword !== "string" || newPassword.length < 10 || newPassword.length > 72) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "New password must contain 10–72 characters." } });
    const user = await User.findById(req.user._id).select("+passwordHash");
    if (!(await bcrypt.compare(String(currentPassword || ""), user.passwordHash))) return res.status(400).json({ success: false, error: { code: "CURRENT_PASSWORD_INVALID", message: "Current password is incorrect." } });
    user.passwordHash = await bcrypt.hash(newPassword, 12); await user.save();
    await RefreshSession.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    clearRefreshCookie(res);
    return res.json({ success: true, data: { message: "Password changed. Sign in again." } });
  } catch (e) { return next(e); }
});
export default router;