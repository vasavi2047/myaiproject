import mongoose from "mongoose";
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  emailNormalized: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  status: { type: String, enum: ["ACTIVE", "DISABLED"], default: "ACTIVE", index: true },
  emailVerifiedAt: { type: Date, default: null },
  lastLoginAt: { type: Date, default: null }
}, { timestamps: true });
userSchema.methods.toSafeJSON = function () { return { id: this._id, name: this.name, email: this.emailNormalized, status: this.status }; };
export default mongoose.models.User || mongoose.model("User", userSchema);