import mongoose from "mongoose";
import { ROLES } from "./OrganizationMembership.js";
const schema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  emailNormalized: { type: String, required: true, lowercase: true, trim: true },
  role: { type: String, enum: ROLES.filter(r => r !== "ADMIN"), required: true },
  tokenHash: { type: String, required: true, unique: true },
  status: { type: String, enum: ["PENDING", "ACCEPTED", "REVOKED", "EXPIRED"], default: "PENDING" },
  expiresAt: { type: Date, required: true },
  invitedByMembershipId: { type: mongoose.Schema.Types.ObjectId, ref: "OrganizationMembership", required: true },
  acceptedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  acceptedAt: { type: Date, default: null }
}, { timestamps: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.models.Invitation || mongoose.model("Invitation", schema);