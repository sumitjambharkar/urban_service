import { NextResponse } from "next/server";
import { authorize, fail } from "@/libs/guard";
import { reauthenticate } from "@/libs/reauth";
import { rateLimit, tooMany } from "@/libs/rateLimit";
import User from "@/model/User";

export const dynamic = "force-dynamic";

// Turning 2FA off needs the password AND a valid OTP / recovery code.
export async function POST(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const limit = rateLimit(`2fa-disable:${auth.user._id}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!limit.ok) return tooMany(limit.retryAfter);

  const { password, code } = await request.json().catch(() => ({}));
  const re = await reauthenticate(auth.user._id, { password, code, requireCode: true });
  if (re.error) return re.error;
  if (!re.user.twoFactor?.enabled) return fail("Two-factor authentication is not enabled.");

  await User.updateOne(
    { _id: re.user._id },
    {
      $set: { "twoFactor.enabled": false },
      $unset: {
        "twoFactor.secret": 1,
        "twoFactor.pendingSecret": 1,
        "twoFactor.backupCodes": 1,
        "twoFactor.lastUsedStep": 1,
        "twoFactor.enabledAt": 1,
      },
    }
  );
  return NextResponse.json({ ok: true });
}
