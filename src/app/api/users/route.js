import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDatabase from "@/libs/database";
import User from "@/model/User";
import { authorize, fail } from "@/libs/guard";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const auth = await authorize(request, { admin: true });
  if (auth.error) return auth.error;
  await connectDatabase();
  const users = await User.find().select("-password -refreshToken -security").sort({ createdAt: 1 }).lean();
  return NextResponse.json(users.map((u) => ({ ...u, role: u.role || "admin" })));
}

export async function POST(request) {
  const auth = await authorize(request, { admin: true });
  if (auth.error) return auth.error;
  await connectDatabase();
  const { name, email, password, role } = await request.json();
  if (!email?.trim() || !/^\S+@\S+\.\S+$/.test(email)) return fail("A valid email is required.");
  if (!password || password.length < 8) return fail("Password must be at least 8 characters.");
  if (!["admin", "editor"].includes(role)) return fail("Invalid role.");
  const cleanEmail = email.trim().toLowerCase();
  if (await User.exists({ email: cleanEmail })) return fail("A user with this email already exists.");
  const user = await User.create({
    name: name?.trim(),
    email: cleanEmail,
    role,
    active: true,
    password: await bcrypt.hash(password, 10),
  });
  return NextResponse.json({ data: { _id: user._id, name: user.name, email: user.email, role: user.role, active: user.active } });
}
