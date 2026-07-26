"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserCheck,
  GraduationCap,
  Gauge,
  TrendingUp,
  Trophy,
  BadgePercent,
} from "lucide-react";
import { Card, CardHeader, Spinner, useToast } from "@/components/ui";
import {
  DistributionChart,
  LeadsBarChart,
  CompetencyRadarChart,
  KpiTrendChart,
} from "@/components/charts";
import type { DashboardData } from "@/lib/types";
import { scoreBand, bandColor } from "@/lib/performanceUtils";

export default function DashboardPage() {
  const { toast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => toast("Failed to load dashboard.", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <Spinner label="Loading intelligence dashboard…" />;
  if (!data) return <p className="text-sm text-slate-500">Dashboard unavailable.</p>;

  const stats = [
    { label: "Total Interns", value: data.totalInterns, icon: Users, tint: "bg-[#0B1F3B]/5 text-[#0B1F3B]" },
    { label: "Active Interns", value: data.activeInterns, icon: UserCheck, tint: "bg-teal-50 text-[#1DB7A6]" },
    { label: "Completed", value: data.completedInterns, icon: GraduationCap, tint: "bg-blue-50 text-blue-600" },
    {
      label: "Avg Overall Score",
      value: data.avgOverallScore > 0 ? data.avgOverallScore.toFixed(1) : "—",
      icon: Gauge,
      tint: "bg-violet-50 text-violet-600",
      color: data.avgOverallScore > 0 ? bandColor(scoreBand(data.avgOverallScore)) : undefined,
    },
    { label: "Avg Leads / Day", value: data.avgLeadsPerDay || "—", icon: TrendingUp, tint: "bg-amber-50 text-amber-600" },
    { label: "Extension Rate", value: `${data.extensionRate}%`, icon: BadgePercent, tint: "bg-rose-50 text-rose-500" },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3B]">Intelligence Dashboard</h1>
          <p className="text-sm text-slate-500">
            Live overview of intern performance across all four evaluation layers.
          </p>
        </div>
        <Link
          href="/interns/new"
          className="rounded-lg bg-[#1DB7A6] px-4 py-2 text-sm font-medium text-white hover:bg-[#17998b] transition-colors"
        >
          + Add Intern
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stats.map(({ label, value, icon: Icon, tint, color }) => (
          <Card key={label} className="p-4">
            <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg ${tint}`}>
              <Icon className="h-4.5 w-4.5" />
            </div>
            <p className="text-2xl font-bold text-[#0B1F3B]" style={color ? { color } : undefined}>
              {value}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{label}</p>
          </Card>
        ))}
      </div>

      {/* Top performer */}
      {data.topPerformer && (
        <Card className="flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-amber-50">
            {data.topPerformer.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.topPerformer.photoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <Trophy className="h-5 w-5 text-amber-500" />
            )}
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-amber-600">Top Performer</p>
            <p className="text-sm font-semibold text-[#0B1F3B]">
              {data.topPerformer.name}
              <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                {data.topPerformer.score.toFixed(1)} / 100
              </span>
            </p>
          </div>
        </Card>
      )}

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Performance Distribution" subtitle="Interns by weighted score band" />
          <div className="p-4">
            <DistributionChart data={data.distribution} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Total Leads per Intern" subtitle="Cumulative leads generated" />
          <div className="p-4">
            <LeadsBarChart data={data.leadsPerIntern} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Team Competency Radar" subtitle="Average across all evaluated interns (0–100)" />
          <div className="p-4">
            <CompetencyRadarChart data={data.competencyRadar} />
          </div>
        </Card>
        <Card>
          <CardHeader title="KPI Trend" subtitle="Team-wide leads & meetings by day" />
          <div className="p-4">
            <KpiTrendChart data={data.kpiTrend} />
          </div>
        </Card>
      </div>
    </div>
  );
}
