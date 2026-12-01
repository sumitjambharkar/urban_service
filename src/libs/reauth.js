import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import User from "@/model/User";
import { SECRET_FIELDS, isLocked, lockedSeconds, recordFailure, clearFailures, verifySecondFactor } from "@/libs/twoFactor";

const err = (message, status = 400, headers) => NextResponse.json({ error: message, message }, { status, headers });

// Loads the user with secret fields and re-checks their password (and optionally
// a TOTP / recovery code). Failures count toward the account lockout.
// Returns { user } or { error: NextResponse }.
export async function reauthenticate(userId, { password, code, requireCode = false }) {
  const user = await User.findById(userId).select(`+password ${SECRET_FIELDS}`);
  if (!user) return { error: err("Account not found", 404) };
  if (isLocked(user)) {
    const wait = lockedSeconds(user);
    return { error: err(`Too many failed attempts. Try again in ${Math.ceil(wait / 60)} minute(s).`, 429, { "Retry-After": String(wait) }) };
  }
  if (typeof password !== "string" || !password || !(await bcrypt.compare(password, user.password))) {
    await recordFailure(user._id);
    return { error: err("Current password is incorrect.", 400) };
  }
  if (requireCode) {
    if (typeof code !== "string" || !code.trim() || code.length > 32) {
      return { error: err("Enter a code from your authenticator app or a recovery code.") };
    }
    if (!(await verifySecondFactor(user, code))) {
      await recordFailure(user._id);
      return { error: err("Invalid verification code.", 400) };
    }
  }
  await clearFailures(user._id);
  return { user };
}
