import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { competencyScores, behavioralScores, potentialScores } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { recomputeSummary } from "@/lib/scoreCalculator";

type Params = { params: Promise<{ id: string }> };

const rating = (v: unknown) => Math.min(5, Math.max(1, Math.round(Number(v) || 3)));

/**
 * PUT /api/interns/[id]/evaluations
 * Body: { layer: "competency" | "behavioral" | "potential", scores: {...} }
 * Upserts the evaluation layer and recomputes the weighted summary.
 */
export async function PUT(request: NextRequest, { params }: Params) {
  try {
    await requireAuth();
    const { id } = await params;
    const body = await request.json();
    const layer = String(body.layer ?? "");
    const s = body.scores ?? {};

    if (layer === "competency") {
      const values = {
        internId: id,
        marketResearch: rating(s.marketResearch),
        prospectQualification: rating(s.prospectQualification),
        crmDiscipline: rating(s.crmDiscipline),
        analyticalThinking: rating(s.analyticalThinking),
        writtenCommunication: rating(s.writtenCommunication),
        verbalCommunication: rating(s.verbalCommunication),
        outreachPersonalization: rating(s.outreachPersonalization),
        dataInterpretation: rating(s.dataInterpretation),
        osUnderstanding: rating(s.osUnderstanding),
        consultativeSelling: rating(s.consultativeSelling),
        updatedAt: new Date(),
      };
      await db
        .insert(competencyScores)
        .values(values)
        .onConflictDoUpdate({ target: competencyScores.internId, set: values });
    } else if (layer === "behavioral") {
      const values = {
        internId: id,
        ownership: rating(s.ownership),
        initiative: rating(s.initiative),
        teamwork: rating(s.teamwork),
        helpingPeers: rating(s.helpingPeers),
        accountability: rating(s.accountability),
        timeManagement: rating(s.timeManagement),
        professionalism: rating(s.professionalism),
        adaptability: rating(s.adaptability),
        learningSpeed: rating(s.learningSpeed),
        responsiveness: rating(s.responsiveness),
        updatedAt: new Date(),
      };
      await db
        .insert(behavioralScores)
        .values(values)
        .onConflictDoUpdate({ target: behavioralScores.internId, set: values });
    } else if (layer === "potential") {
      const grade = ["A", "B", "C", "D"].includes(String(s.finalGrade))
        ? String(s.finalGrade)
        : "C";
      const values = {
        internId: id,
        leadershipPotential: rating(s.leadershipPotential),
        strategicThinking: rating(s.strategicThinking),
        longTermHirePotential: rating(s.longTermHirePotential),
        hireRecommendation: Boolean(s.hireRecommendation),
        extensionRecommended: Boolean(s.extensionRecommended),
        rehireEligible: Boolean(s.rehireEligible),
        finalGrade: grade,
        finalComments: String(s.finalComments ?? ""),
        updatedAt: new Date(),
      };
      await db
        .insert(potentialScores)
        .values(values)
        .onConflictDoUpdate({ target: potentialScores.internId, set: values });
    } else {
      return NextResponse.json({ error: "Unknown evaluation layer." }, { status: 400 });
    }

    const summary = await recomputeSummary(id);
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Save evaluation error:", err);
    return NextResponse.json({ error: "Failed to save evaluation." }, { status: 500 });
  }
}
