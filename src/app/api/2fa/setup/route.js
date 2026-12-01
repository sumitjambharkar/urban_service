import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { authorize, fail } from "@/libs/guard";
import { reauthenticate } from "@/libs/reauth";
import { rateLimit, tooMany } from "@/libs/rateLimit";
import { encryptSecret, generateSecret, otpauthUrl } from "@/libs/twoFactor";
import { getSettings } from "@/libs/settings";
import User from "@/model/User";

export const dynamic = "force-dynamic";

// Step 1 of enabling 2FA: confirm password, create a pending secret, return QR.
export async function POST(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const limit = rateLimit(`2fa-setup:${auth.user._id}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!limit.ok) return tooMany(limit.retryAfter);

  const { password } = await request.json().catch(() => ({}));
  const re = await reauthenticate(auth.user._id, { password });
  if (re.error) return re.error;
  if (re.user.twoFactor?.enabled) return fail("Two-factor authentication is already enabled.");

  const secret = generateSecret();
  await User.updateOne({ _id: re.user._id }, { $set: { "twoFactor.pendingSecret": encryptSecret(secret) } });

  const { general } = await getSettings();
  const issuer = general?.siteName ? `${general.siteName} CMS` : "CMS Admin";
  const url = otpauthUrl({ secret, email: re.user.email, issuer });
  const qrDataUrl = await QRCode.toDataURL(url, { margin: 1, width: 220, errorCorrectionLevel: "M" });

  // The setup key is shown once so it can be typed in manually; it is never returned again.
  return NextResponse.json({ qrDataUrl, manualKey: secret.match(/.{1,4}/g).join(" "), issuer });
}
