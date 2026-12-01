import { NextResponse } from "next/server";
import { authorize, fail } from "@/libs/guard";
import { rateLimit, tooMany } from "@/libs/rateLimit";
import User from "@/model/User";
import {
  SECRET_FIELDS,
  decryptSecret,
  matchTotp,
  generateBackupCodes,
  isLocked,
  lockedSeconds,
  recordFailure,
  clearFailures,
} from "@/libs/twoFactor";

export const dynamic = "force-dynamic";

// Step 2: verify the first OTP from the authenticator app, then switch 2FA on.
export async function POST(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const limit = rateLimit(`2fa-enable:${auth.user._id}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!limit.ok) return tooMany(limit.retryAfter);

  const { code } = await request.json().catch(() => ({}));
  if (typeof code !== "string" || !/^\d{3}\s?\d{3}$/.test(code.trim())) return fail("Enter the 6-digit code from your authenticator app.");

  const user = await User.findById(auth.user._id).select(SECRET_FIELDS);
  if (user.twoFactor?.enabled) return fail("Two-factor authentication is already enabled.");
  if (!user.twoFactor?.pendingSecret) return fail("Start setup first.");
  if (isLocked(user)) return fail(`Too many failed attempts. Try again in ${Math.ceil(lockedSeconds(user) / 60)} minute(s).`, 429);

  const step = matchTotp(decryptSecret(user.twoFactor.pendingSecret), code.trim().replace(/\s/g, ""));
  if (step === null) {
    await recordFailure(user._id);
    return fail("That code is not valid. Check the clock on your phone and try again.");
  }

  const { plain, hashed } = generateBackupCodes();
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        "twoFactor.enabled": true,
        "twoFactor.enabledAt": new Date(),
        "twoFactor.secret": user.twoFactor.pendingSecret,
        "twoFactor.backupCodes": hashed,
        "twoFactor.lastUsedStep": step,
      },
      $unset: { "twoFactor.pendingSecret": 1 },
    }
  );
  await clearFailures(user._id);
  return NextResponse.json({ ok: true, backupCodes: plain });
}
