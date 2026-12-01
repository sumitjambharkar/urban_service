import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import User from "@/model/User";
import { getTokenData } from "@/helpers/auth";

// Users created before roles existed have no role and are treated as admin.
export const isAdminUser = (user) => !user?.role || user.role === "admin";

// Usage:
//   const auth = await authorize(request, { admin: true });
//   if (auth.error) return auth.error;
//   const { user } = auth;
export async function authorize(request, { admin = false } = {}) {
  let userId;
  try {
    userId = getTokenData(request);
  } catch (error) {
    return {
      error: NextResponse.json({ error: error.message, code: error.code || "UNAUTHORIZED" }, { status: 401 }),
    };
  }
  await connectDatabase();
  const user = await User.findById(userId).select("-password -refreshToken -security");
  if (!user || user.active === false) {
    return {
      error: NextResponse.json({ error: "Account not found or disabled", code: "UNAUTHORIZED" }, { status: 401 }),
    };
  }
  if (admin && !isAdminUser(user)) {
    return { error: NextResponse.json({ error: "Admin access required", code: "FORBIDDEN" }, { status: 403 }) };
  }
  return { user };
}

export const fail = (message, status = 400) => NextResponse.json({ error: message }, { status });
