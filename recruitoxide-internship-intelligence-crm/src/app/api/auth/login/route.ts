import { NextRequest, NextResponse } from "next/server";
import {
  ensureDefaultAdmin,
  getAdminByEmail,
  verifyPassword,
  signToken,
  SESSION_COOKIE,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    await ensureDefaultAdmin();
    const admin = await getAdminByEmail(email);
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const res = NextResponse.json({
      ok: true,
      email: admin.email,
      mustResetPassword: admin.mustResetPassword,
    });
    res.cookies.set(SESSION_COOKIE, signToken(admin.email), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    // Surface the underlying cause (DB connection, missing table, etc.) so
    // deployment issues are visible instead of hidden behind a generic error.
    const detail = err instanceof Error ? err.message : "unknown error";
    console.error("Login error:", err);
    return NextResponse.json({ error: `Login failed: ${detail}` }, { status: 500 });
  }
}
