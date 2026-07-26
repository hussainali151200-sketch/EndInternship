import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { interns, performanceSummaries, potentialScores } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { storeFile } from "@/lib/uploads";

/** GET /api/interns — list interns joined with performance summaries + potential flags. */
export async function GET() {
  try {
    await requireAuth();
    const rows = await db
      .select({
        intern: interns,
        summary: performanceSummaries,
        potential: potentialScores,
      })
      .from(interns)
      .leftJoin(performanceSummaries, eq(performanceSummaries.internId, interns.id))
      .leftJoin(potentialScores, eq(potentialScores.internId, interns.id))
      .orderBy(desc(interns.createdAt));
    return NextResponse.json({ interns: rows });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("List interns error:", err);
    return NextResponse.json({ error: "Failed to load interns." }, { status: 500 });
  }
}

/** POST /api/interns — create intern (multipart: fields + optional photo). */
export async function POST(request: NextRequest) {
  try {
    await requireAuth();
    const form = await request.formData();

    const fullName = String(form.get("fullName") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const startDate = String(form.get("startDate") ?? "").trim();
    if (!fullName || !email || !startDate) {
      return NextResponse.json(
        { error: "Full name, email and start date are required." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    let photoUrl: string | null = null;
    const photo = form.get("photo");
    if (photo instanceof File && photo.size > 0) {
      photoUrl = (await storeFile(photo)).fileUrl;
    }

    const status = String(form.get("status") ?? "active");
    const endDateRaw = String(form.get("endDate") ?? "").trim();

    const [created] = await db
      .insert(interns)
      .values({
        fullName,
        email,
        phone: String(form.get("phone") ?? "").trim(),
        photoUrl,
        startDate,
        endDate: endDateRaw || null,
        status: ["active", "completed", "terminated"].includes(status) ? status : "active",
        dailyLeadTarget: Math.max(1, Number(form.get("dailyLeadTarget") ?? 10) || 10),
        notes: String(form.get("notes") ?? ""),
      })
      .returning();

    return NextResponse.json({ intern: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Create intern error:", err);
    const message = err instanceof Error ? err.message : "Failed to create intern.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
