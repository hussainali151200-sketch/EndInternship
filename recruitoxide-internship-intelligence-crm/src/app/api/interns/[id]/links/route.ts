import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { internLinks } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    let url = String(body.url ?? "").trim();
    if (!name || !url) {
      return NextResponse.json({ error: "Link name and URL are required." }, { status: 400 });
    }
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

    const [row] = await db.insert(internLinks).values({ internId: id, name, url }).returning();
    return NextResponse.json({ link: row }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Create link error:", err);
    return NextResponse.json({ error: "Failed to add link." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const linkId = request.nextUrl.searchParams.get("linkId");
    if (!linkId) return NextResponse.json({ error: "linkId is required." }, { status: 400 });
    await db.delete(internLinks).where(and(eq(internLinks.id, linkId), eq(internLinks.internId, id)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Delete link error:", err);
    return NextResponse.json({ error: "Failed to delete link." }, { status: 500 });
  }
}
