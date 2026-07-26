import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { dailyKpis } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { recomputeSummary } from "@/lib/scoreCalculator";

type Params = { params: Promise<{ id: string }> };

const clampPct = (v: number) => Math.min(100, Math.max(0, isNaN(v) ? 0 : v));
const clampInt = (v: number) => Math.max(0, Math.round(isNaN(v) ? 0 : v));

/** POST /api/interns/[id]/kpis — upsert a daily KPI log by date. */
export async function POST(request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const body = await request.json();

    const logDate = String(body.logDate ?? "").trim();
    if (!logDate) return NextResponse.json({ error: "Log date is required." }, { status: 400 });

    const leadsGenerated = clampInt(Number(body.leadsGenerated));
    const validLeads = Math.min(clampInt(Number(body.validLeads)), leadsGenerated);

    const values = {
      internId: id,
      logDate,
      leadsGenerated,
      validLeads,
      meetingsBooked: clampInt(Number(body.meetingsBooked)),
      responseRate: String(clampPct(Number(body.responseRate))),
      assignmentsCompleted: clampInt(Number(body.assignmentsCompleted)),
      followupCompliance: String(clampPct(Number(body.followupCompliance))),
      crmAccuracy: String(clampPct(Number(body.crmAccuracy))),
      updatedAt: new Date(),
    };

    const [row] = await db
      .insert(dailyKpis)
      .values(values)
      .onConflictDoUpdate({
        target: [dailyKpis.internId, dailyKpis.logDate],
        set: values,
      })
      .returning();

    const summary = await recomputeSummary(id);
    return NextResponse.json({ kpi: row, summary });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Upsert KPI error:", err);
    return NextResponse.json({ error: "Failed to save KPI log." }, { status: 500 });
  }
}

/** DELETE /api/interns/[id]/kpis?kpiId=... */
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const kpiId = request.nextUrl.searchParams.get("kpiId");
    if (!kpiId) return NextResponse.json({ error: "kpiId is required." }, { status: 400 });

    await db.delete(dailyKpis).where(and(eq(dailyKpis.id, kpiId), eq(dailyKpis.internId, id)));
    const summary = await recomputeSummary(id);
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Delete KPI error:", err);
    return NextResponse.json({ error: "Failed to delete KPI log." }, { status: 500 });
  }
}
