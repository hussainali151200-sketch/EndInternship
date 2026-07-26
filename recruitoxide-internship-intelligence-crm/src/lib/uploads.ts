import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export interface StoredFile {
  fileUrl: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

/** Persists an uploaded File to the local uploads bucket, returns its metadata. */
export async function storeFile(file: File): Promise<StoredFile> {
  if (file.size > MAX_SIZE) {
    throw new Error("File exceeds the 10 MB limit.");
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.name || "").toLowerCase() || ".bin";
  const stored = `${randomUUID()}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(UPLOAD_DIR, stored), buffer);
  return {
    fileUrl: `/api/files/${stored}`,
    fileName: file.name || stored,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size,
  };
}

export async function deleteStoredFile(fileUrl: string) {
  const name = path.basename(fileUrl);
  try {
    await fs.unlink(path.join(UPLOAD_DIR, name));
  } catch {
    // file already gone — ignore
  }
}
