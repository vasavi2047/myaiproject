import mongoose from "mongoose";
const organizationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  status: { type: String, enum: ["ACTIVE", "SUSPENDED"], default: "ACTIVE", index: true },
  createdByUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });
export default mongoose.models.Organization || mongoose.model("Organization", organizationSchema);