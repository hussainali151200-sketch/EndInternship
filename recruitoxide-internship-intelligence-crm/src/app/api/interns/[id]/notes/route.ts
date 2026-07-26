import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { notes } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const body = await request.json();
    const text = String(body.body ?? "").trim();
    if (!text) return NextResponse.json({ error: "Note text is required." }, { status: 400 });

    const [row] = await db
      .insert(notes)
      .values({ internId: id, title: String(body.title ?? "").trim(), body: text })
      .returning();
    return NextResponse.json({ note: row }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Create note error:", err);
    return NextResponse.json({ error: "Failed to add note." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const noteId = request.nextUrl.searchParams.get("noteId");
    if (!noteId) return NextResponse.json({ error: "noteId is required." }, { status: 400 });
    await db.delete(notes).where(and(eq(notes.id, noteId), eq(notes.internId, id)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Delete note error:", err);
    return NextResponse.json({ error: "Failed to delete note." }, { status: 500 });
  }
}
