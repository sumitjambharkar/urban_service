import { NextResponse } from "next/server";
import { authorize, fail } from "@/libs/guard";
import { reauthenticate } from "@/libs/reauth";
import { rateLimit, tooMany } from "@/libs/rateLimit";
import { generateBackupCodes } from "@/libs/twoFactor";
import User from "@/model/User";

export const dynamic = "force-dynamic";

// Regenerate recovery codes (invalidates all previous ones). Needs password + OTP.
export async function POST(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const limit = rateLimit(`2fa-codes:${auth.user._id}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!limit.ok) return tooMany(limit.retryAfter);

  const { password, code } = await request.json().catch(() => ({}));
  const re = await reauthenticate(auth.user._id, { password, code, requireCode: true });
  if (re.error) return re.error;
  if (!re.user.twoFactor?.enabled) return fail("Two-factor authentication is not enabled.");

  const { plain, hashed } = generateBackupCodes();
  await User.updateOne({ _id: re.user._id }, { $set: { "twoFactor.backupCodes": hashed } });
  return NextResponse.json({ ok: true, backupCodes: plain });
}
