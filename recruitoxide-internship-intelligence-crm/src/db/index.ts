import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

// Detect Supabase / Supavisor pooled connection strings. They require
// `prepare: false` (no named prepared statements) and TLS from Vercel.
const isSupabase = /supabase\.(co|com)/i.test(databaseUrl) || databaseUrl.includes("pooler.");

const poolConfig: Record<string, unknown> = {
  connectionString: databaseUrl,
  max: 3,
  keepAlive: true,
  idleTimeoutMillis: 10_000,
  prepare: false,
};
if (isSupabase) {
  poolConfig.ssl = { rejectUnauthorized: false };
}

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool(poolConfig as ConstructorParameters<typeof Pool>[0]);

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
