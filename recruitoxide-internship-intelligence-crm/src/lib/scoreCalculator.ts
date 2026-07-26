import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  interns,
  dailyKpis,
  competencyScores,
  behavioralScores,
  potentialScores,
  performanceSummaries,
} from "@/db/schema";
import type { Band } from "@/lib/types";

const clamp = (v: number, min = 0, max = 100) => Math.min(max, Math.max(min, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

export interface KpiComputation {
  kpiScore: number;
  avgLeadsPerDay: number;
  targetAchievement: number;
  consistencyIndex: number;
  conversionRatio: number;
  productivityScore: number;
}

interface KpiRow {
  leadsGenerated: number;
  validLeads: number;
  meetingsBooked: number;
  responseRate: number;
  assignmentsCompleted: number;
  followupCompliance: number;
  crmAccuracy: number;
}

/**
 * LAYER 1 — Quantitative KPI engine (40% weight).
 * All derived metrics are normalized to a 0–100 scale.
 *
 * KPI Score =
 *   30% Target Achievement + 15% Lead Consistency Index + 15% Conversion Ratio +
 *   10% Response Rate + 15% Follow-up Compliance + 15% CRM Data Accuracy
 *
 * Productivity Score = 50% Target Achievement + 30% Assignment Throughput + 20% Consistency
 * (assignment throughput normalized against a 5-assignments/day benchmark).
 */
export function computeKpiLayer(rows: KpiRow[], dailyLeadTarget: number): KpiComputation {
  if (rows.length === 0) {
    return {
      kpiScore: 0,
      avgLeadsPerDay: 0,
      targetAchievement: 0,
      consistencyIndex: 0,
      conversionRatio: 0,
      productivityScore: 0,
    };
  }

  const n = rows.length;
  const totalLeads = rows.reduce((s, r) => s + r.leadsGenerated, 0);
  const totalValid = rows.reduce((s, r) => s + r.validLeads, 0);
  const totalMeetings = rows.reduce((s, r) => s + r.meetingsBooked, 0);
  const avgLeads = totalLeads / n;

  const target = Math.max(1, dailyLeadTarget);
  const targetAchievement = clamp((avgLeads / target) * 100);

  // Lead Consistency Index: 100 × (1 − coefficient of variation), floored at 0.
  const mean = avgLeads;
  const variance = rows.reduce((s, r) => s + Math.pow(r.leadsGenerated - mean, 2), 0) / n;
  const stdev = Math.sqrt(variance);
  const consistencyIndex = mean > 0 ? clamp((1 - stdev / mean) * 100) : 0;

  // Conversion Ratio: meetings booked per valid lead.
  const conversionRatio = totalValid > 0 ? clamp((totalMeetings / totalValid) * 100) : 0;

  const avgResponseRate = clamp(rows.reduce((s, r) => s + r.responseRate, 0) / n);
  const avgFollowup = clamp(rows.reduce((s, r) => s + r.followupCompliance, 0) / n);
  const avgCrmAccuracy = clamp(rows.reduce((s, r) => s + r.crmAccuracy, 0) / n);
  const avgAssignments = rows.reduce((s, r) => s + r.assignmentsCompleted, 0) / n;
  const assignmentThroughput = clamp((avgAssignments / 5) * 100);

  const productivityScore = clamp(
    0.5 * targetAchievement + 0.3 * assignmentThroughput + 0.2 * consistencyIndex
  );

  const kpiScore = clamp(
    0.3 * targetAchievement +
      0.15 * consistencyIndex +
      0.15 * conversionRatio +
      0.1 * avgResponseRate +
      0.15 * avgFollowup +
      0.15 * avgCrmAccuracy
  );

  return {
    kpiScore: round2(kpiScore),
    avgLeadsPerDay: round2(avgLeads),
    targetAchievement: round2(targetAchievement),
    consistencyIndex: round2(consistencyIndex),
    conversionRatio: round2(conversionRatio),
    productivityScore: round2(productivityScore),
  };
}

/** Normalizes a set of 1–5 ratings to a 0–100 scale. */
export function normalizeRatings(values: number[]): number {
  if (values.length === 0) return 0;
  const avg = values.reduce((s, v) => s + v, 0) / values.length;
  return round2(clamp((avg / 5) * 100));
}

/**
 * FINAL FORMULA:
 * Overall = 0.40×KPI + 0.30×Competency + 0.20×Behavioral + 0.10×Potential
 */
export function computeOverall(
  kpi: number,
  competency: number,
  behavioral: number,
  potential: number
): number {
  return round2(clamp(0.4 * kpi + 0.3 * competency + 0.2 * behavioral + 0.1 * potential));
}

export function bandFor(score: number): Band {
  if (score >= 85) return "green";
  if (score >= 70) return "yellow";
  return "red";
}

/**
 * Recomputes and upserts the performance summary for an intern.
 * Called after every KPI / evaluation mutation so the summary is always live.
 */
export async function recomputeSummary(internId: string) {
  const [intern] = await db.select().from(interns).where(eq(interns.id, internId)).limit(1);
  if (!intern) return null;

  const kpiRows = await db.select().from(dailyKpis).where(eq(dailyKpis.internId, internId));
  const kpi = computeKpiLayer(
    kpiRows.map((r) => ({
      leadsGenerated: r.leadsGenerated,
      validLeads: r.validLeads,
      meetingsBooked: r.meetingsBooked,
      responseRate: Number(r.responseRate),
      assignmentsCompleted: r.assignmentsCompleted,
      followupCompliance: Number(r.followupCompliance),
      crmAccuracy: Number(r.crmAccuracy),
    })),
    intern.dailyLeadTarget
  );

  const [comp] = await db
    .select()
    .from(competencyScores)
    .where(eq(competencyScores.internId, internId))
    .limit(1);
  const competencyScore = comp
    ? normalizeRatings([
        comp.marketResearch,
        comp.prospectQualification,
        comp.crmDiscipline,
        comp.analyticalThinking,
        comp.writtenCommunication,
        comp.verbalCommunication,
        comp.outreachPersonalization,
        comp.dataInterpretation,
        comp.osUnderstanding,
        comp.consultativeSelling,
      ])
    : 0;

  const [beh] = await db
    .select()
    .from(behavioralScores)
    .where(eq(behavioralScores.internId, internId))
    .limit(1);
  const behavioralScore = beh
    ? normalizeRatings([
        beh.ownership,
        beh.initiative,
        beh.teamwork,
        beh.helpingPeers,
        beh.accountability,
        beh.timeManagement,
        beh.professionalism,
        beh.adaptability,
        beh.learningSpeed,
        beh.responsiveness,
      ])
    : 0;

  const [pot] = await db
    .select()
    .from(potentialScores)
    .where(eq(potentialScores.internId, internId))
    .limit(1);
  const potentialScore = pot
    ? normalizeRatings([pot.leadershipPotential, pot.strategicThinking, pot.longTermHirePotential])
    : 0;

  const overall = computeOverall(kpi.kpiScore, competencyScore, behavioralScore, potentialScore);
  const band = bandFor(overall);

  const values = {
    internId,
    kpiScore: String(kpi.kpiScore),
    competencyScore: String(competencyScore),
    behavioralScore: String(behavioralScore),
    potentialScore: String(potentialScore),
    overallScore: String(overall),
    avgLeadsPerDay: String(kpi.avgLeadsPerDay),
    targetAchievement: String(kpi.targetAchievement),
    consistencyIndex: String(kpi.consistencyIndex),
    conversionRatio: String(kpi.conversionRatio),
    productivityScore: String(kpi.productivityScore),
    band,
    computedAt: new Date(),
  };

  await db
    .insert(performanceSummaries)
    .values(values)
    .onConflictDoUpdate({ target: performanceSummaries.internId, set: values });

  return values;
}
