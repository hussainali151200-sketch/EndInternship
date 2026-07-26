import { NextResponse } from "next/server";
import { getSessionEmail, getAdminByEmail } from "@/lib/auth";

export async function GET() {
  const email = await getSessionEmail();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const admin = await getAdminByEmail(email);
  return NextResponse.json({
    email,
    mustResetPassword: admin?.mustResetPassword ?? false,
  });
}
