import { NextResponse } from "next/server";
import User from "@/model/User";
import bcrypt from "bcryptjs";
import connectDatabase from "@/libs/database";
import { issueSession } from "@/libs/session";
import { rateLimit, clientIp, tooMany } from "@/libs/rateLimit";
import { isLocked, lockedSeconds, recordFailure, clearFailures, signChallenge } from "@/libs/twoFactor";

connectDatabase()

// Used to keep response time similar when the email is unknown
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export const dynamic = "force-dynamic";

const INVALID = { message: "Invalid email or password" };

export async function POST(request) {
    const limit = rateLimit(`login:${clientIp(request)}`, { limit: 20, windowMs: 15 * 60 * 1000 });
    if (!limit.ok) return tooMany(limit.retryAfter);

    let body;
    try {
        body = await request.json();
    } catch (error) {
        return NextResponse.json({ message: "Invalid request" }, { status: 400 });
    }
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) return NextResponse.json({ message: "Email and password are required" }, { status: 400 });

    try {
        const user = await User.findOne({ email });
        // Same response for unknown email and wrong password (no account enumeration)
        if (!user || !user.password) {
            await bcrypt.compare(password, DUMMY_HASH);
            return NextResponse.json(INVALID, { status: 401 });
        }
        if (isLocked(user)) {
            const wait = lockedSeconds(user);
            return NextResponse.json(
                { message: `Account temporarily locked after too many failed attempts. Try again in ${Math.ceil(wait / 60)} minute(s).` },
                { status: 429, headers: { "Retry-After": String(wait) } }
            );
        }
        const matchPassword = await bcrypt.compare(password, user.password);
        if (!matchPassword) {
            await recordFailure(user._id);
            return NextResponse.json(INVALID, { status: 401 });
        }
        if (user.active === false) {
            return NextResponse.json({ message: "This account has been disabled" }, { status: 403 });
        }

        // Password correct. With 2FA enabled, stop here and ask for the OTP.
        if (user.twoFactor?.enabled) {
            return NextResponse.json(
                { message: "Two-factor code required", twoFactorRequired: true, challengeToken: signChallenge(user._id) },
                { status: 200 }
            );
        }

        await clearFailures(user._id);
        return await issueSession(user);
    } catch (error) {
        console.error("Login error:", error);
        return NextResponse.json({ message: "Unable to sign in right now" }, { status: 500 });
    }
}
