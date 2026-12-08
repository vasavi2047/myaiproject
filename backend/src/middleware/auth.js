import User from "../models/User.js";
import Membership from "../models/OrganizationMembership.js";
import { verifyAccessToken } from "../utils/security.js";

export async function authenticate(req, res, next) {
  try {
    const header = req.get("authorization") || "";
    if (!header.startsWith("Bearer ")) return res.status(401).json({ success: false, error: { code: "AUTH_REQUIRED", message: "A valid access token is required." } });
    const payload = verifyAccessToken(header.slice(7));
    const user = await User.findById(payload.sub);
    if (!user || user.status !== "ACTIVE") return res.status(401).json({ success: false, error: { code: "ACCOUNT_INACTIVE", message: "This account is unavailable." } });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ success: false, error: { code: "INVALID_ACCESS_TOKEN", message: "The access token is invalid or expired." } });
  }
}

export async function requireTenant(req, res, next) {
  try {
    const organizationId = req.get("x-organization-id");
    if (!organizationId) return res.status(400).json({ success: false, error: { code: "ORGANIZATION_REQUIRED", message: "Select an organization using X-Organization-Id." } });
    if (!/^[a-f\\d]{24}$/i.test(organizationId)) return res.status(400).json({ success: false, error: { code: "INVALID_ORGANIZATION_ID", message: "Organization identifier is invalid." } });
    const membership = await Membership.findOne({ organizationId, userId: req.user._id, status: "ACTIVE" }).populate("organizationId");
    if (!membership || membership.organizationId?.status !== "ACTIVE") return res.status(403).json({ success: false, error: { code: "ORGANIZATION_ACCESS_DENIED", message: "You do not have an active membership in this organization." } });
    req.tenant = { organizationId: membership.organizationId._id, membershipId: membership._id, role: membership.role };
    return next();
  } catch (error) { return next(error); }
}

export function allowRoles(...roles) {
  return (req, res, next) => roles.includes(req.tenant?.role) ? next() : res.status(403).json({ success: false, error: { code: "FORBIDDEN", message: "Your organization role cannot perform this action." } });
}