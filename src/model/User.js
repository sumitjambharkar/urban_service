import mongoose, { Schema } from "mongoose";

const userSchema = new Schema(
  {
    name: String,
    email: String,
    password: String,
    // Users created before roles existed have no role and are treated as admin.
    role: { type: String, enum: ["admin", "editor"], default: "editor" },
    active: { type: Boolean, default: true },
    refreshToken: { type: String, default: null },
    // Two-factor authentication. Secret fields are select:false so they are never
    // loaded (or serialised) unless a query explicitly asks for them.
    twoFactor: {
      enabled: { type: Boolean, default: false },
      enabledAt: Date,
      secret: { type: String, select: false }, // AES-256-GCM encrypted TOTP secret
      pendingSecret: { type: String, select: false }, // during setup, before verification
      backupCodes: { type: [String], select: false }, // HMAC hashes, single-use
      lastUsedStep: { type: Number, select: false }, // TOTP replay protection
    },
    // Brute-force protection (shared by password and OTP failures)
    security: {
      failedAttempts: { type: Number, default: 0 },
      lockUntil: Date,
    },
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
