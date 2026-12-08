import { Router } from "express";
import mongoose from "mongoose";
import crypto from "node:crypto";
import Organization from "../models/Organization.js";
import Membership from "../models/OrganizationMembership.js";
import Invitation from "../models/Invitation.js";
import User from "../models/User.js";
import { authenticate, requireTenant, allowRoles } from "../middleware/auth.js";
import { randomToken, sha256 } from "../utils/security.js";
const router = Router();
router.use(authenticate);

router.get("/me/organizations", async (req, res, next) => {
  try {
    const rows = await Membership.find({ userId: req.user._id, status: "ACTIVE" }).populate("organizationId").lean();
    res.json({ success: true, data: rows.filter(m => m.organizationId?.status === "ACTIVE").map(m => ({ membershipId: m._id, role: m.role, organization: { id: m.organizationId._id, name: m.organizationId.name, slug: m.organizationId.slug } })) });
  } catch (e) { next(e); }
});

router.post("/", async (req, res, next) => {
  const name = String(req.body?.organizationName || "").trim();
  if (!name || name.length > 120) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Organization name is required (max 120 characters)." } });
  let session;
  try {
    session = await mongoose.startSession();
    let result;
    await session.withTransaction(async () => {
      const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "workspace";
      const organization = await Organization.create([{ name, slug: `${slugBase}-${crypto.randomBytes(4).toString("hex")}`, createdByUserId: req.user._id }], { session }).then(x => x[0]);
      const membership = await Membership.create([{ organizationId: organization._id, userId: req.user._id, role: "ADMIN", status: "ACTIVE" }], { session }).then(x => x[0]);
      result = { organization: { id: organization._id, name: organization.name, slug: organization.slug }, membershipId: membership._id, role: membership.role };
    });
    res.status(201).json({ success: true, data: result });
  } catch (e) { next(e); } finally { if (session) await session.endSession(); }
});

router.post("/:organizationId/invitations", requireTenant, allowRoles("ADMIN"), async (req, res, next) => {
  try {
    if (String(req.params.organizationId) !== String(req.tenant.organizationId)) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Organization not found." } });
    const emailNormalized = String(req.body?.email || "").trim().toLowerCase();
    const role = req.body?.role;
    if (!/^\S+@\S+\.\S+$/.test(emailNormalized) || !["SALES_MANAGER", "SALES_REPRESENTATIVE", "MARKETING_MANAGER"].includes(role)) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Valid email and non-Admin role are required." } });
    const token = randomToken();
    const invitation = await Invitation.create({ organizationId: req.tenant.organizationId, emailNormalized, role, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 72 * 3600000), invitedByMembershipId: req.tenant.membershipId });
    res.status(201).json({ success: true, data: { invitationId: invitation._id, expiresAt: invitation.expiresAt, invitationToken: token, delivery: "One-time token shown only to the authorized Admin; deliver it securely to the invitee." } });
  } catch (e) { next(e); }
});

router.post("/invitations/accept", async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const raw = String(req.body?.token || "");
    if (!raw) return res.status(400).json({ success: false, error: { code: "TOKEN_REQUIRED", message: "Invitation token is required." } });
    let result;
    await session.withTransaction(async () => {
      const invite = await Invitation.findOne({ tokenHash: sha256(raw), status: "PENDING", expiresAt: { $gt: new Date() } }).session(session);
      if (!invite) throw Object.assign(new Error("Invitation is invalid, expired, or already used."), { status: 400, code: "INVITATION_INVALID" });
      const user = await User.findById(req.user._id).session(session);
      if (!user || user.status !== "ACTIVE" || user.emailNormalized !== invite.emailNormalized) throw Object.assign(new Error("Sign in with the email address that received this invitation."), { status: 403, code: "INVITATION_EMAIL_MISMATCH" });
      const existing = await Membership.findOne({ organizationId: invite.organizationId, userId: user._id }).session(session);
      if (existing) throw Object.assign(new Error("You already have a membership in this organization."), { status: 409, code: "MEMBERSHIP_EXISTS" });
      const membership = await Membership.create([{ organizationId: invite.organizationId, userId: user._id, role: invite.role, status: "ACTIVE", invitedByMembershipId: invite.invitedByMembershipId }], { session }).then(x => x[0]);
      invite.status = "ACCEPTED"; invite.acceptedByUserId = user._id; invite.acceptedAt = new Date(); await invite.save({ session });
      result = { membershipId: membership._id, organizationId: invite.organizationId, role: membership.role };
    });
    res.status(200).json({ success: true, data: result });
  } catch (e) { next(e); } finally { await session.endSession(); }
});

router.get("/:organizationId/members", requireTenant, allowRoles("ADMIN"), async (req, res, next) => {
  try {
    if (String(req.params.organizationId) !== String(req.tenant.organizationId)) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Organization not found." } });
    const rows = await Membership.find({ organizationId: req.tenant.organizationId }).populate("userId", "name emailNormalized status").lean();
    res.json({ success: true, data: rows.map(m => ({ membershipId: m._id, role: m.role, status: m.status, user: { id: m.userId._id, name: m.userId.name, email: m.userId.emailNormalized } })) });
  } catch (e) { next(e); }
});

router.patch("/:organizationId/members/:membershipId", requireTenant, allowRoles("ADMIN"), async (req, res, next) => {
  try {
    if (String(req.params.organizationId) !== String(req.tenant.organizationId)) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Organization not found." } });
    const { role, status } = req.body || {};
    const allowedRoles = ["ADMIN", "SALES_MANAGER", "SALES_REPRESENTATIVE", "MARKETING_MANAGER"];
    const allowedStatus = ["ACTIVE", "SUSPENDED", "LEFT"];
    if ((role && !allowedRoles.includes(role)) || (status && !allowedStatus.includes(status))) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid role or membership status." } });
    const target = await Membership.findOne({ _id: req.params.membershipId, organizationId: req.tenant.organizationId });
    if (!target) return res.status(404).json({ success: false, error: { code: "MEMBERSHIP_NOT_FOUND", message: "Membership not found." } });
    if (String(target._id) === String(req.tenant.membershipId) && status === "SUSPENDED") return res.status(400).json({ success: false, error: { code: "SELF_SUSPENSION_BLOCKED", message: "You cannot suspend your own active membership." } });
    if (target.role === "ADMIN" && (role && role !== "ADMIN" || status && status !== "ACTIVE")) {
      const adminCount = await Membership.countDocuments({ organizationId: req.tenant.organizationId, role: "ADMIN", status: "ACTIVE" });
      if (adminCount <= 1) return res.status(409).json({ success: false, error: { code: "LAST_ADMIN_REQUIRED", message: "An organization must retain at least one active Admin." } });
    }
    if (role) target.role = role;
    if (status) target.status = status;
    await target.save();
    res.json({ success: true, data: { membershipId: target._id, role: target.role, status: target.status } });
  } catch (e) { next(e); }
});
export default router;