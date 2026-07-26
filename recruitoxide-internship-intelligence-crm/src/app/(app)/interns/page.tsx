"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, UserPlus, ChevronRight } from "lucide-react";
import { Card, Input, Select, Spinner, Badge, Button, useToast } from "@/components/ui";
import type { Intern, PerformanceSummary, PotentialScores } from "@/lib/types";
import {
  bandClasses,
  bandLabel,
  statusClasses,
  fmtDate,
  scoreBand,
} from "@/lib/performanceUtils";

interface Row {
  intern: Intern;
  summary: PerformanceSummary | null;
  potential: PotentialScores | null;
}

export default function InternsPage() {
  const { toast } = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  // filters
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [grade, setGrade] = useState("all");
  const [extension, setExtension] = useState("all");
  const [scoreMin, setScoreMin] = useState("");
  const [scoreMax, setScoreMax] = useState("");
  const [leadsMin, setLeadsMin] = useState("");
  const [leadsMax, setLeadsMax] = useState("");
  const [startFrom, setStartFrom] = useState("");
  const [startTo, setStartTo] = useState("");

  useEffect(() => {
    fetch("/api/interns")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setRows(d.interns))
      .catch(() => toast("Failed to load interns.", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  const filtered = useMemo(() => {
    return rows.filter(({ intern, summary, potential }) => {
      if (q) {
        const needle = q.toLowerCase();
        const haystack = `${intern.fullName} ${intern.email} ${intern.phone}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      if (status !== "all" && intern.status !== status) return false;
      if (grade !== "all" && (potential?.finalGrade ?? "") !== grade) return false;
      if (extension !== "all") {
        const rec = potential?.extensionRecommended ?? false;
        if (extension === "yes" && !rec) return false;
        if (extension === "no" && rec) return false;
      }
      const score = summary ? Number(summary.overallScore) : 0;
      if (scoreMin !== "" && score < Number(scoreMin)) return false;
      if (scoreMax !== "" && score > Number(scoreMax)) return false;
      const leads = summary ? Number(summary.avgLeadsPerDay) : 0;
      if (leadsMin !== "" && leads < Number(leadsMin)) return false;
      if (leadsMax !== "" && leads > Number(leadsMax)) return false;
      if (startFrom && intern.startDate < startFrom) return false;
      if (startTo && intern.startDate > startTo) return false;
      return true;
    });
  }, [rows, q, status, grade, extension, scoreMin, scoreMax, leadsMin, leadsMax, startFrom, startTo]);

  if (loading) return <Spinner label="Loading interns…" />;

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0B1F3B]">Interns</h1>
          <p className="text-sm text-slate-500">
            {filtered.length} of {rows.length} interns shown
          </p>
        </div>
        <Link
          href="/interns/new"
          className="inline-flex items-center gap-2 rounded-lg bg-[#1DB7A6] px-4 py-2 text-sm font-medium text-white hover:bg-[#17998b] transition-colors"
        >
          <UserPlus className="h-4 w-4" /> Add Intern
        </Link>
      </div>

      {/* Search + filter toggle */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by name, email or phone…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button variant="secondary" onClick={() => setShowFilters((s) => !s)}>
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </Button>
        </div>

        {showFilters && (
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E5EAF0] pt-4 md:grid-cols-4 lg:grid-cols-5">
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="terminated">Terminated</option>
            </Select>
            <Select label="Grade" value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="all">All grades</option>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
              <option value="D">D</option>
            </Select>
            <Select label="Extension Recommended" value={extension} onChange={(e) => setExtension(e.target.value)}>
              <option value="all">Any</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </Select>
            <Input label="Min Score" type="number" min={0} max={100} value={scoreMin} onChange={(e) => setScoreMin(e.target.value)} placeholder="0" />
            <Input label="Max Score" type="number" min={0} max={100} value={scoreMax} onChange={(e) => setScoreMax(e.target.value)} placeholder="100" />
            <Input label="Min Leads/Day" type="number" min={0} value={leadsMin} onChange={(e) => setLeadsMin(e.target.value)} placeholder="0" />
            <Input label="Max Leads/Day" type="number" min={0} value={leadsMax} onChange={(e) => setLeadsMax(e.target.value)} placeholder="∞" />
            <Input label="Start Date From" type="date" value={startFrom} onChange={(e) => setStartFrom(e.target.value)} />
            <Input label="Start Date To" type="date" value={startTo} onChange={(e) => setStartTo(e.target.value)} />
          </div>
        )}
      </Card>

      {/* Table */}
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-[#E5EAF0] text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="px-5 py-3 font-medium">Intern</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Overall Score</th>
              <th className="px-4 py-3 font-medium">Grade</th>
              <th className="px-4 py-3 font-medium">Leads/Day</th>
              <th className="px-4 py-3 font-medium">Start Date</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                  No interns match the current filters.
                </td>
              </tr>
            )}
            {filtered.map(({ intern, summary, potential }) => {
              const score = summary ? Number(summary.overallScore) : null;
              return (
                <tr key={intern.id} className="border-b border-[#F0F3F8] transition-colors hover:bg-[#F7F9FC]">
                  <td className="px-5 py-3">
                    <Link href={`/interns/${intern.id}`} className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0B1F3B]/5 text-xs font-bold text-[#0B1F3B]">
                        {intern.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={intern.photoUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          intern.fullName
                            .split(" ")
                            .map((p) => p[0])
                            .slice(0, 2)
                            .join("")
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-[#0B1F3B]">{intern.fullName}</p>
                        <p className="text-xs text-slate-400">{intern.email}</p>
                      </div>
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={statusClasses(intern.status)}>{intern.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {score !== null && score > 0 ? (
                      <Badge className={bandClasses(scoreBand(score))}>
                        {score.toFixed(1)} · {bandLabel(scoreBand(score))}
                      </Badge>
                    ) : (
                      <span className="text-xs text-slate-400">Not evaluated</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#0B1F3B]">
                    {potential?.finalGrade ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {summary ? Number(summary.avgLeadsPerDay).toFixed(1) : "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{fmtDate(intern.startDate)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/interns/${intern.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-[#1DB7A6] hover:text-[#17998b]">
                      Open <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
