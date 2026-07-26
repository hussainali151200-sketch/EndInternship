// ─────────────────────────────────────────────────────────────────────────────
// RecruitOxide file storage — Supabase Storage backed.
//
// All uploads land in a single public bucket (default: "recruitoxide-files",
// override with SUPABASE_STORAGE_BUCKET). Files are served back through the
// auth-gated proxy at /api/files/{key}, so stored URLs never change.
// ─────────────────────────────────────────────────────────────────────────────

import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "recruitoxide-files";

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

let client: SupabaseClient | null = null;
let bucketReady = false;

function getClient(): SupabaseClient {
  if (!supabaseUrl) {
    throw new Error(
      "Invalid Supabase URL. In Vercel, set NEXT_PUBLIC_SUPABASE_URL to only " +
        'the project URL, for example "https://your-project.supabase.co". ' +
        "Do not include an API key or /rest/v1/."
    );
  }
  if (!supabaseKey) {
    throw new Error(
      "Supabase service key missing. In Vercel, create the environment variable " +
        'SUPABASE_SERVICE_ROLE_KEY and paste only the service-role secret as its value.'
    );
  }
  if (!client) {
    client = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

/** Lazily ensure the target bucket exists (auto-created on first upload). */
async function ensureBucket(sb: SupabaseClient): Promise<void> {
  if (bucketReady) return;
  const { data } = await sb.storage.listBuckets();
  if (!data?.some((b) => b.name === BUCKET)) {
    const { error } = await sb.storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: MAX_SIZE,
    });
    if (error && !/already exists/i.test(error.message)) {
      throw new Error(
        `Could not auto-create bucket "${BUCKET}" (${error.message}). ` +
          `Create it manually: Supabase Dashboard → Storage → New bucket → ` +
          `name it "${BUCKET}" and make it public.`
      );
    }
  }
  bucketReady = true;
}

export interface StoredFile {
  fileUrl: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

/** Persists an uploaded File to Supabase Storage, returns its metadata. */
export async function storeFile(file: File): Promise<StoredFile> {
  if (file.size > MAX_SIZE) {
    throw new Error("File exceeds the 10 MB limit.");
  }
  const sb = getClient();
  await ensureBucket(sb);

  const ext = (/\.[^.]+$/.exec(file.name || "")?.[0] ?? "").toLowerCase() || ".bin";
  const key = `${crypto.randomUUID()}${ext}`;

  const result = await sb.storage.from(BUCKET).upload(key, file, {
    cacheControl: "3600",
    upsert: true,
    contentType: file.type || "application/octet-stream",
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const error = (result as any).error;
  if (error) {
    throw new Error(
      `Upload failed: ${error.message}. If this mentions permissions, use the ` +
        `service_role key (SUPABASE_SERVICE_ROLE_KEY) instead of the anon key, ` +
        `or make bucket "${BUCKET}" public.`
    );
  }

  return {
    fileUrl: `/api/files/${key}`,
    fileName: file.name || key,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size,
  };
}

/** Reads a stored file by its key. Returns buffer + mime, or null if missing. */
export async function readStoredFile(key: string): Promise<{
  buffer: Buffer;
  mimeType: string;
} | null> {
  if (!key || key.includes("..") || key.includes("/")) return null;
  try {
    const sb = getClient();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const res: any = await sb.storage.from(BUCKET).download(key);
    if (res.error || !res.data) return null;
    const blob: Blob = res.data;

    const ext = (/\.[^.]+$/.exec(key)?.[0] ?? "").toLowerCase();
    const MIME: Record<string, string> = {
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".gif": "image/gif",
      ".webp": "image/webp",
      ".pdf": "application/pdf",
      ".doc": "application/msword",
      ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ".txt": "text/plain",
      ".csv": "text/csv",
    };
    return {
      buffer: Buffer.from(await blob.arrayBuffer()),
      mimeType: MIME[ext] ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
}

/** Deletes a stored file given its /api/files/{key} URL. Best-effort. */
export async function deleteStoredFile(fileUrl: string): Promise<void> {
  const key = fileUrl.split("/").pop() ?? "";
  if (!key || key.includes("..")) return;
  try {
    const sb = getClient();
    await sb.storage.from(BUCKET).remove([key]);
  } catch {
    // gone already — ignore
  }
}
