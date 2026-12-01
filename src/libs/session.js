import { NextResponse } from "next/server";
import { generateAccessToken, generateRefreshToken, REFRESH_TOKEN_MAX_AGE_SECONDS } from "@/helpers/auth";

// Issues the session (access token in body, refresh token in an httpOnly cookie).
export async function issueSession(user, extra = {}) {
  const payload = { id: user._id, email: user.email };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  user.refreshToken = refreshToken;
  await user.save();

  const response = NextResponse.json({ message: "Login Success", accessToken, ...extra }, { status: 200 });
  response.cookies.set("refreshToken", refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
    path: "/",
  });
  return response;
}
