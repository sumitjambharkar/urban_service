import User from "@/model/User";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDatabase from "@/libs/database";
import { getTokenData } from "@/helpers/auth";
import { isAdminUser } from "@/libs/guard";

connectDatabase();

export const dynamic = "force-dynamic";

// Current user ("me")
export async function GET(req) {
  try {
    const userId = getTokenData(req);
    const user = await User.findById(userId).select("-password -refreshToken -security +twoFactor.backupCodes").lean();
    if (!user || user.active === false) throw new Error("Account not found or disabled");
    // Never expose 2FA secrets: only whether it is on and how many recovery codes remain.
    const { backupCodes, ...twoFactor } = user.twoFactor || {};
    const data = { ...user, twoFactor: { enabled: !!twoFactor.enabled, enabledAt: twoFactor.enabledAt || null, recoveryCodesRemaining: (backupCodes || []).length } };
    return NextResponse.json({ message: "User Found", data: { ...data, role: user.role || "admin", isAdmin: isAdminUser(user) } });
  } catch (error) {
    return NextResponse.json({ error: error.message, code: error.code || "UNAUTHORIZED" }, { status: 401 });
  }
}

// Update own profile / change password
export async function PUT(req) {
  let userId;
  try {
    userId = getTokenData(req);
  } catch (error) {
    return NextResponse.json({ error: error.message, code: error.code || "UNAUTHORIZED" }, { status: 401 });
  }
  const { name, currentPassword, newPassword } = await req.json();
  const user = await User.findById(userId);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (name !== undefined) user.name = name.trim();
  if (newPassword) {
    if (newPassword.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    if (!currentPassword || !(await bcrypt.compare(currentPassword, user.password))) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }
    user.password = await bcrypt.hash(newPassword, 10);
  }
  await user.save();
  return NextResponse.json({ ok: true });
}
