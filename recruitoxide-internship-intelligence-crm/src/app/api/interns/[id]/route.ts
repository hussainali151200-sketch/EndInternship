import { NextRequest, NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  interns,
  internLinks,
  internDocuments,
  dailyKpis,
  competencyScores,
  behavioralScores,
  potentialScores,
  notes,
  performanceSummaries,
} from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { storeFile, deleteStoredFile } from "@/lib/uploads";
import { recomputeSummary } from "@/lib/scoreCalculator";

type Params = { params: Promise<{ id: string }> };

/** GET /api/interns/[id] — full profile payload. */
export async function GET(_request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;

    const [intern] = await db.select().from(interns).where(eq(interns.id, id)).limit(1);
    if (!intern) return NextResponse.json({ error: "Intern not found." }, { status: 404 });

    const [links, documents, kpis, comp, beh, pot, noteRows, summary] = await Promise.all([
      db.select().from(internLinks).where(eq(internLinks.internId, id)).orderBy(asc(internLinks.createdAt)),
      db.select().from(internDocuments).where(eq(internDocuments.internId, id)).orderBy(desc(internDocuments.createdAt)),
      db.select().from(dailyKpis).where(eq(dailyKpis.internId, id)).orderBy(desc(dailyKpis.logDate)),
      db.select().from(competencyScores).where(eq(competencyScores.internId, id)).limit(1),
      db.select().from(behavioralScores).where(eq(behavioralScores.internId, id)).limit(1),
      db.select().from(potentialScores).where(eq(potentialScores.internId, id)).limit(1),
      db.select().from(notes).where(eq(notes.internId, id)).orderBy(desc(notes.createdAt)),
      db.select().from(performanceSummaries).where(eq(performanceSummaries.internId, id)).limit(1),
    ]);

    return NextResponse.json({
      intern,
      links,
      documents,
      kpis,
      competency: comp[0] ?? null,
      behavioral: beh[0] ?? null,
      potential: pot[0] ?? null,
      notes: noteRows,
      summary: summary[0] ?? null,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Get intern error:", err);
    return NextResponse.json({ error: "Failed to load intern." }, { status: 500 });
  }
}

/** PUT /api/interns/[id] — update intern core fields (multipart, optional new photo). */
export async function PUT(request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const [existing] = await db.select().from(interns).where(eq(interns.id, id)).limit(1);
    if (!existing) return NextResponse.json({ error: "Intern not found." }, { status: 404 });

    const form = await request.formData();
    const fullName = String(form.get("fullName") ?? existing.fullName).trim();
    const email = String(form.get("email") ?? existing.email).trim();
    if (!fullName || !email) {
      return NextResponse.json({ error: "Full name and email are required." }, { status: 400 });
    }

    let photoUrl = existing.photoUrl;
    const photo = form.get("photo");
    if (photo instanceof File && photo.size > 0) {
      if (photoUrl) await deleteStoredFile(photoUrl);
      photoUrl = (await storeFile(photo)).fileUrl;
    }

    const endDateRaw = String(form.get("endDate") ?? "").trim();
    const status = String(form.get("status") ?? existing.status);

    const [updated] = await db
      .update(interns)
      .set({
        fullName,
        email,
        phone: String(form.get("phone") ?? existing.phone).trim(),
        photoUrl,
        startDate: String(form.get("startDate") ?? existing.startDate),
        endDate: endDateRaw || null,
        status: ["active", "completed", "terminated"].includes(status) ? status : existing.status,
        dailyLeadTarget: Math.max(
          1,
          Number(form.get("dailyLeadTarget") ?? existing.dailyLeadTarget) || existing.dailyLeadTarget
        ),
        notes: String(form.get("notes") ?? existing.notes),
        updatedAt: new Date(),
      })
      .where(eq(interns.id, id))
      .returning();

    await recomputeSummary(id); // lead target may have changed
    return NextResponse.json({ intern: updated });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Update intern error:", err);
    const message = err instanceof Error ? err.message : "Failed to update intern.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** DELETE /api/interns/[id] */
export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const docs = await db.select().from(internDocuments).where(eq(internDocuments.internId, id));
    const [intern] = await db.select().from(interns).where(eq(interns.id, id)).limit(1);
    await db.delete(interns).where(eq(interns.id, id));
    // clean stored files
    for (const d of docs) await deleteStoredFile(d.fileUrl);
    if (intern?.photoUrl) await deleteStoredFile(intern.photoUrl);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Delete intern error:", err);
    return NextResponse.json({ error: "Failed to delete intern." }, { status: 500 });
  }
}
