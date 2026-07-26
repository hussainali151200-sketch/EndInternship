import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireAuth } from "@/lib/auth";

function normalizeUrl(raw: string): string {
  const match = raw
    .trim()
    .match(/https:\/\/[a-z0-9-]+\.supabase\.co(?:\/[^\s]*)?/i);
  if (!match) return "";
  try {
    return new URL(match[0]).origin;
  } catch {
    return "";
  }
}

/** Safe, authenticated deployment diagnostic. Never returns any secret. */
export async function GET() {
  try {
    await requireAuth();
    const raw =
      process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const url = normalizeUrl(raw);
    const key =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      "";
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "recruitoxide-files";

    if (!url) {
      return NextResponse.json(
        {
          ok: false,
          urlConfigured: false,
          keyConfigured: Boolean(key),
          bucket,
          error:
            "NEXT_PUBLIC_SUPABASE_URL must be the project origin only, e.g. https://project-ref.supabase.co",
        },
        { status: 500 }
      );
    }
    if (!key) {
      return NextResponse.json(
        {
          ok: false,
          urlConfigured: true,
          keyConfigured: false,
          bucket,
          error: "SUPABASE_SERVICE_ROLE_KEY is missing.",
        },
        { status: 500 }
      );
    }

    const sb = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await sb.storage.listBuckets();
    if (error) {
      return NextResponse.json(
        {
          ok: false,
          urlConfigured: true,
          keyConfigured: true,
          projectUrl: url,
          bucket,
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      projectUrl: url,
      bucket,
      bucketExists: Boolean(data?.some((b) => b.name === bucket)),
      accessibleBuckets: data?.map((b) => b.name) ?? [],
    });
  } catch (err) {
    if (err instanceof Response) return err;
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Storage check failed." },
      { status: 500 }
    );
  }
}
