import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  interns,
  dailyKpis,
  competencyScores,
  performanceSummaries,
  potentialScores,
} from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { COMPETENCY_LABELS } from "@/lib/types";
import { bandColor } from "@/lib/performanceUtils";

export async function GET() {
  try {
    await requireAuth();

    const [allInterns, summaries, kpis, comps, potentials] = await Promise.all([
      db.select().from(interns),
      db.select().from(performanceSummaries),
      db.select().from(dailyKpis).orderBy(asc(dailyKpis.logDate)),
      db.select().from(competencyScores),
      db.select().from(potentialScores),
    ]);

    const totalInterns = allInterns.length;
    const activeInterns = allInterns.filter((i) => i.status === "active").length;
    const completedInterns = allInterns.filter((i) => i.status === "completed").length;

    const scored = summaries.filter((s) => Number(s.overallScore) > 0);
    const avgOverallScore =
      scored.length > 0
        ? scored.reduce((s, r) => s + Number(r.overallScore), 0) / scored.length
        : 0;

    // Average leads per day across all logs
    const avgLeadsPerDay =
      kpis.length > 0 ? kpis.reduce((s, k) => s + k.leadsGenerated, 0) / kpis.length : 0;

    // Top performer
    let topPerformer: { name: string; score: number; photoUrl: string | null } | null = null;
    for (const s of scored) {
      const intern = allInterns.find((i) => i.id === s.internId);
      if (!intern) continue;
      const score = Number(s.overallScore);
      if (!topPerformer || score > topPerformer.score) {
        topPerformer = { name: intern.fullName, score, photoUrl: intern.photoUrl };
      }
    }

    // Performance distribution
    const bands = { green: 0, yellow: 0, red: 0 };
    for (const s of scored) bands[s.band as keyof typeof bands] += 1;
    const distribution = [
      { band: "High Performer (85–100)", count: bands.green, fill: bandColor("green") },
      { band: "Solid Performer (70–84)", count: bands.yellow, fill: bandColor("yellow") },
      { band: "Needs Improvement (<70)", count: bands.red, fill: bandColor("red") },
    ];

    // Leads per intern
    const leadsPerIntern = allInterns
      .map((i) => ({
        name: i.fullName.split(" ")[0],
        leads: kpis.filter((k) => k.internId === i.id).reduce((s, k) => s + k.leadsGenerated, 0),
      }))
      .filter((r) => r.leads > 0)
      .sort((a, b) => b.leads - a.leads)
      .slice(0, 10);

    // Competency radar — team averages per skill
    const competencyRadar = Object.entries(COMPETENCY_LABELS).map(([key, label]) => {
      const vals = comps.map((c) => Number((c as unknown as Record<string, number>)[key] ?? 0));
      const avg = vals.length > 0 ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
      return { skill: label.split(" ")[0], score: Math.round((avg / 5) * 100) };
    });

    // KPI trend — leads & meetings by date (last 30 distinct dates)
    const byDate = new Map<string, { leads: number; meetings: number }>();
    for (const k of kpis) {
      const cur = byDate.get(k.logDate) ?? { leads: 0, meetings: 0 };
      cur.leads += k.leadsGenerated;
      cur.meetings += k.meetingsBooked;
      byDate.set(k.logDate, cur);
    }
    const kpiTrend = Array.from(byDate.entries())
      .slice(-30)
      .map(([date, v]) => ({
        date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        ...v,
      }));

    // Extension recommendation rate
    const withPotential = potentials.length;
    const extensionRate =
      withPotential > 0
        ? (potentials.filter((p) => p.extensionRecommended).length / withPotential) * 100
        : 0;

    return NextResponse.json({
      totalInterns,
      activeInterns,
      completedInterns,
      avgOverallScore: Math.round(avgOverallScore * 10) / 10,
      avgLeadsPerDay: Math.round(avgLeadsPerDay * 10) / 10,
      topPerformer,
      extensionRate: Math.round(extensionRate),
      distribution,
      leadsPerIntern,
      competencyRadar,
      kpiTrend,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("Dashboard error:", err);
    return NextResponse.json({ error: "Failed to load dashboard." }, { status: 500 });
  }
}
