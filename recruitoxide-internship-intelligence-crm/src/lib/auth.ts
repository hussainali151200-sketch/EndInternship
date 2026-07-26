import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";

const SECRET = process.env.AUTH_SECRET || "recruitoxide-internal-secret";
export const SESSION_COOKIE = "ro_session";

export const DEFAULT_ADMIN_EMAIL = "admin@recruitoxide.com";
export const DEFAULT_ADMIN_PASSWORD = "123456";

export function hashPassword(password: string, salt?: string): string {
  const s = salt ?? randomBytes(16).toString("hex");
  const h = createHash("sha256").update(`${s}:${password}`).digest("hex");
  return `${s}:${h}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = hashPassword(password, salt).split(":")[1];
  try {
    return timingSafeEqual(Buffer.from(candidate, "hex"), Buffer.from(hash, "hex"));
  } catch {
    return false;
  }
}

export function signToken(email: string): string {
  const payload = Buffer.from(email).toString("base64url");
  const sig = createHmac("sha256", SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyToken(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", SECRET).update(payload).digest("base64url");
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  return Buffer.from(payload, "base64url").toString("utf8");
}

/** Ensures the default admin account exists (idempotent bootstrap). */
export async function ensureDefaultAdmin() {
  const existing = await db.select().from(adminUsers).limit(1);
  if (existing.length === 0) {
    await db
      .insert(adminUsers)
      .values({
        email: DEFAULT_ADMIN_EMAIL,
        passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
        mustResetPassword: true,
      })
      .onConflictDoNothing();
  }
}

/** Returns the authenticated admin email, or null. For use in route handlers. */
export async function getSessionEmail(): Promise<string | null> {
  const store = await cookies();
  return verifyToken(store.get(SESSION_COOKIE)?.value);
}

/** Throws a 401 Response when unauthenticated. */
export async function requireAuth(): Promise<string> {
  const email = await getSessionEmail();
  if (!email) {
    throw new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return email;
}

export async function getAdminByEmail(email: string) {
  const rows = await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1);
  return rows[0] ?? null;
}
