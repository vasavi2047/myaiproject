import mongoose from "mongoose";
export const ROLES = ["ADMIN", "SALES_MANAGER", "SALES_REPRESENTATIVE", "MARKETING_MANAGER"];
const membershipSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  role: { type: String, enum: ROLES, required: true },
  status: { type: String, enum: ["INVITED", "ACTIVE", "SUSPENDED", "LEFT"], default: "ACTIVE", index: true },
  invitedByMembershipId: { type: mongoose.Schema.Types.ObjectId, ref: "OrganizationMembership", default: null },
  joinedAt: { type: Date, default: Date.now }
}, { timestamps: true });
membershipSchema.index({ organizationId: 1, userId: 1 }, { unique: true });
membershipSchema.index({ userId: 1, status: 1 });
membershipSchema.index({ organizationId: 1, role: 1, status: 1 });
export default mongoose.models.OrganizationMembership || mongoose.model("OrganizationMembership", membershipSchema);