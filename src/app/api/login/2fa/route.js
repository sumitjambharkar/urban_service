import { NextResponse } from "next/server";
import User from "@/model/User";
import connectDatabase from "@/libs/database";
import { issueSession } from "@/libs/session";
import { rateLimit, clientIp, tooMany } from "@/libs/rateLimit";
import {
  SECRET_FIELDS,
  isLocked,
  lockedSeconds,
  recordFailure,
  clearFailures,
  verifyChallenge,
  verifySecondFactor,
} from "@/libs/twoFactor";

export const dynamic = "force-dynamic";

// Step 2 of login: exchange (challengeToken + OTP or recovery code) for a session.
export async function POST(request) {
  const limit = rateLimit(`login2fa:${clientIp(request)}`, { limit: 15, windowMs: 15 * 60 * 1000 });
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  }
  const { challengeToken, code } = body || {};
  if (typeof challengeToken !== "string" || typeof code !== "string" || !code.trim() || code.length > 32) {
    return NextResponse.json({ message: "Enter your verification code" }, { status: 400 });
  }

  let userId;
  try {
    userId = verifyChallenge(challengeToken);
  } catch (e) {
    return NextResponse.json({ message: "Your sign-in session expired. Please log in again.", expired: true }, { status: 401 });
  }

  await connectDatabase();
  const user = await User.findById(userId).select(SECRET_FIELDS);
  if (!user || user.active === false || !user.twoFactor?.enabled) {
    return NextResponse.json({ message: "Please log in again.", expired: true }, { status: 401 });
  }
  if (isLocked(user)) {
    const wait = lockedSeconds(user);
    return NextResponse.json(
      { message: `Too many failed attempts. Try again in ${Math.ceil(wait / 60)} minute(s).` },
      { status: 429, headers: { "Retry-After": String(wait) } }
    );
  }

  const method = await verifySecondFactor(user, code);
  if (!method) {
    await recordFailure(user._id);
    return NextResponse.json({ message: "Invalid verification code" }, { status: 401 });
  }

  await clearFailures(user._id);
  const extra = method === "backup"
    ? { usedRecoveryCode: true, recoveryCodesRemaining: Math.max(0, (user.twoFactor.backupCodes || []).length - 1) }
    : {};
  return issueSession(user, extra);
}
