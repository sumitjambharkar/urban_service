import { NextResponse } from "next/server";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDatabase from "@/libs/database";
import User from "@/model/User";
import { authorize, fail, isAdminUser } from "@/libs/guard";

export const dynamic = "force-dynamic";

const activeAdminCount = async () => {
  const users = await User.find({ active: { $ne: false } }).select("role").lean();
  return users.filter((u) => !u.role || u.role === "admin").length;
};

export async function PUT(request, { params }) {
  const auth = await authorize(request, { admin: true });
  if (auth.error) return auth.error;
  if (!mongoose.isValidObjectId(params.id)) return fail("Invalid id");
  await connectDatabase();
  const user = await User.findById(params.id);
  if (!user) return fail("Not found", 404);

  const { name, email, password, role, active, resetTwoFactor } = await request.json();
  const demoting = role && role !== "admin" && isAdminUser(user);
  const disabling = active === false && user.active !== false;
  if ((demoting || (disabling && isAdminUser(user))) && (await activeAdminCount()) <= 1) {
    return fail("You can't remove the last active administrator.");
  }

  if (name !== undefined) user.name = name.trim();
  if (email !== undefined) {
    const clean = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(clean)) return fail("A valid email is required.");
    if (await User.exists({ email: clean, _id: { $ne: user._id } })) return fail("Email already in use.");
    user.email = clean;
  }
  if (role !== undefined) {
    if (!["admin", "editor"].includes(role)) return fail("Invalid role.");
    user.role = role;
  }
  if (active !== undefined) user.active = !!active;
  if (password) {
    if (password.length < 8) return fail("Password must be at least 8 characters.");
    user.password = await bcrypt.hash(password, 10);
    user.refreshToken = null; // force re-login
  }
  if (resetTwoFactor) {
    // Recovery path for an admin who lost both their authenticator and recovery codes.
    if (String(auth.user._id) === params.id) return fail("Use your profile page to manage your own two-factor settings.");
    await User.updateOne(
      { _id: user._id },
      {
        $set: { "twoFactor.enabled": false, "security.failedAttempts": 0 },
        $unset: { "twoFactor.secret": 1, "twoFactor.pendingSecret": 1, "twoFactor.backupCodes": 1, "twoFactor.lastUsedStep": 1, "twoFactor.enabledAt": 1, "security.lockUntil": 1 },
      }
    );
    user.refreshToken = null; // end their existing sessions
  }
  if (user.active === false) user.refreshToken = null;
  await user.save();
  return NextResponse.json({ data: { _id: user._id, name: user.name, email: user.email, role: user.role || "admin", active: user.active } });
}

export async function DELETE(request, { params }) {
  const auth = await authorize(request, { admin: true });
  if (auth.error) return auth.error;
  if (!mongoose.isValidObjectId(params.id)) return fail("Invalid id");
  await connectDatabase();
  if (String(auth.user._id) === params.id) return fail("You can't delete your own account.");
  const user = await User.findById(params.id);
  if (!user) return fail("Not found", 404);
  if (isAdminUser(user) && (await activeAdminCount()) <= 1) return fail("You can't remove the last administrator.");
  await user.deleteOne();
  return NextResponse.json({ ok: true });
}
