"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  LineChart,
  Line,
  Legend,
  PieChart,
  Pie,
} from "recharts";
import { BRAND } from "@/lib/performanceUtils";

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #E5EAF0",
  boxShadow: "0 4px 12px rgba(11,31,59,0.08)",
  fontSize: 12,
};

export function DistributionChart({
  data,
}: {
  data: { band: string; count: number; fill: string }[];
}) {
  const total = data.reduce((s, d) => s + d.count, 0);
  if (total === 0) {
    return <EmptyChart message="No scored interns yet" />;
  }
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={data.filter((d) => d.count > 0)}
          dataKey="count"
          nameKey="band"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={3}
        >
          {data
            .filter((d) => d.count > 0)
            .map((d) => (
              <Cell key={d.band} fill={d.fill} />
            ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function LeadsBarChart({ data }: { data: { name: string; leads: number }[] }) {
  if (data.length === 0) return <EmptyChart message="No lead data logged yet" />;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(29,183,166,0.06)" }} />
        <Bar dataKey="leads" fill={BRAND.teal} radius={[6, 6, 0, 0]} maxBarSize={38} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CompetencyRadarChart({
  data,
  height = 260,
}: {
  data: { skill: string; score: number }[];
  height?: number;
}) {
  if (data.every((d) => d.score === 0)) return <EmptyChart message="No competency evaluations yet" />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="70%">
        <PolarGrid stroke="#E5EAF0" />
        <PolarAngleAxis dataKey="skill" tick={{ fontSize: 10, fill: "#64748b" }} />
        <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9, fill: "#94a3b8" }} />
        <Radar dataKey="score" stroke={BRAND.teal} fill={BRAND.teal} fillOpacity={0.35} />
        <Tooltip contentStyle={tooltipStyle} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function KpiTrendChart({
  data,
}: {
  data: { date: string; leads: number; meetings: number }[];
}) {
  if (data.length === 0) return <EmptyChart message="No KPI logs yet" />;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Line type="monotone" dataKey="leads" stroke={BRAND.teal} strokeWidth={2.5} dot={false} />
        <Line type="monotone" dataKey="meetings" stroke={BRAND.navy} strokeWidth={2.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function WeightBreakdownChart({
  kpi,
  competency,
  behavioral,
  potential,
}: {
  kpi: number;
  competency: number;
  behavioral: number;
  potential: number;
}) {
  const data = [
    { layer: "KPI (40%)", score: kpi, weighted: kpi * 0.4 },
    { layer: "Competency (30%)", score: competency, weighted: competency * 0.3 },
    { layer: "Behavioral (20%)", score: behavioral, weighted: behavioral * 0.2 },
    { layer: "Potential (10%)", score: potential, weighted: potential * 0.1 },
  ];
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 30, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" horizontal={false} />
        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="layer" width={110} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v, name) => [Number(v).toFixed(1), name === "score" ? "Layer Score" : "Weighted Contribution"]}
        />
        <Bar dataKey="score" fill="#E5EAF0" radius={[0, 6, 6, 0]} maxBarSize={12} />
        <Bar dataKey="weighted" fill={BRAND.teal} radius={[0, 6, 6, 0]} maxBarSize={12} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center text-sm text-slate-400">
      {message}
    </div>
  );
}
