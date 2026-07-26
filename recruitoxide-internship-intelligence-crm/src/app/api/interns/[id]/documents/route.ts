import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { internDocuments } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { storeFile, deleteStoredFile } from "@/lib/uploads";

type Params = { params: Promise<{ id: string }> };

const DOC_TYPES = ["resume", "offer_letter", "cnic", "other"];

/** POST /api/interns/[id]/documents — multipart upload (file + docType). */
export async function POST(request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "A file is required." }, { status: 400 });
    }
    const docTypeRaw = String(form.get("docType") ?? "other");
    const docType = DOC_TYPES.includes(docTypeRaw) ? docTypeRaw : "other";

    const stored = await storeFile(file);
    const [row] = await db
      .insert(internDocuments)
      .values({ internId: id, docType, ...stored })
      .returning();
    return NextResponse.json({ document: row }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Upload document error:", err);
    const message = err instanceof Error ? err.message : "Failed to upload document.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** DELETE /api/interns/[id]/documents?documentId=... */
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const documentId = request.nextUrl.searchParams.get("documentId");
    if (!documentId) return NextResponse.json({ error: "documentId is required." }, { status: 400 });

    const [doc] = await db
      .select()
      .from(internDocuments)
      .where(and(eq(internDocuments.id, documentId), eq(internDocuments.internId, id)))
      .limit(1);
    if (doc) {
      await db.delete(internDocuments).where(eq(internDocuments.id, doc.id));
      await deleteStoredFile(doc.fileUrl);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Delete document error:", err);
    return NextResponse.json({ error: "Failed to delete document." }, { status: 500 });
  }
}
