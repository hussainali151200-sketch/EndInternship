"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Mail,
  Phone,
  Calendar,
  Pencil,
  Trash2,
  Target,
  Upload,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import {
  Card,
  CardHeader,
  Button,
  Badge,
  Spinner,
  Modal,
  Input,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import KpiSection from "@/components/profile/KpiSection";
import {
  CompetencySection,
  BehavioralSection,
  PotentialSection,
} from "@/components/profile/EvaluationSections";
import {
  LinksSection,
  DocumentsSection,
  NotesSection,
} from "@/components/profile/AssetsSections";
import { WeightBreakdownChart, CompetencyRadarChart } from "@/components/charts";
import { generateCertificate } from "@/lib/certificateGenerator";
import type { InternProfile } from "@/lib/types";
import { COMPETENCY_LABELS } from "@/lib/types";
import {
  bandClasses,
  bandLabel,
  bandColor,
  statusClasses,
  fmtDate,
  scoreBand,
} from "@/lib/performanceUtils";

const TABS = [
  "Overview",
  "KPI Tracking",
  "Competency",
  "Behavioral",
  "Potential",
  "Notes",
  "Documents",
] as const;

export default function InternProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const [profile, setProfile] = useState<InternProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [editOpen, setEditOpen] = useState(false);
  const [genLoading, setGenLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/interns/${id}`);
      if (!res.ok) throw new Error();
      setProfile(await res.json());
    } catch {
      toast("Failed to load intern profile.", "error");
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Spinner label="Loading intern profile…" />;
  if (!profile) return <p className="text-sm text-slate-500">Intern not found.</p>;

  const { intern, summary, competency, potential } = profile;
  const overall = summary ? Number(summary.overallScore) : 0;
  const band = scoreBand(overall);

  async function onDelete() {
    if (!confirm(`Delete ${intern.fullName} and all evaluation data? This cannot be undone.`)) return;
    const res = await fetch(`/api/interns/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Intern deleted.");
      router.push("/interns");
    } else {
      toast("Failed to delete intern.", "error");
    }
  }

  async function onCertificate() {
    setGenLoading(true);
    try {
      await generateCertificate(intern, summary, potential);
      toast("Certificate downloaded.");
    } catch {
      toast("Failed to generate certificate.", "error");
    } finally {
      setGenLoading(false);
    }
  }

  const radarData = competency
    ? Object.entries(COMPETENCY_LABELS).map(([key, label]) => ({
        skill: label.split(" ")[0],
        score: Math.round(((competency as unknown as Record<string, number>)[key] / 5) * 100),
      }))
    : [];

  const layerScores = {
    kpi: summary ? Number(summary.kpiScore) : 0,
    competency: summary ? Number(summary.competencyScore) : 0,
    behavioral: summary ? Number(summary.behavioralScore) : 0,
    potential: summary ? Number(summary.potentialScore) : 0,
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <Link href="/interns" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#1DB7A6]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to interns
      </Link>

      {/* A. Overview card */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-[#0B1F3B]/5 text-lg font-bold text-[#0B1F3B]">
              {intern.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={intern.photoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                intern.fullName.split(" ").map((p) => p[0]).slice(0, 2).join("")
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-[#0B1F3B]">{intern.fullName}</h1>
                <Badge className={statusClasses(intern.status)}>{intern.status}</Badge>
                {potential && (
                  <Badge className="border-[#0B1F3B]/10 bg-[#0B1F3B]/5 text-[#0B1F3B]">
                    Grade {potential.finalGrade}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-slate-500">{intern.role}</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {intern.email}</span>
                {intern.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {intern.phone}</span>}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> {fmtDate(intern.startDate)} — {intern.endDate ? fmtDate(intern.endDate) : "Present"}
                </span>
                <span className="inline-flex items-center gap-1"><Target className="h-3.5 w-3.5" /> {intern.dailyLeadTarget} leads/day target</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5">
            {/* Score dial */}
            <div className="text-center">
              <div
                className="relative flex h-20 w-20 items-center justify-center rounded-full"
                style={{
                  background: `conic-gradient(${bandColor(band)} ${overall * 3.6}deg, #E5EAF0 0deg)`,
                }}
              >
                <div className="flex h-16 w-16 flex-col items-center justify-center rounded-full bg-white">
                  <span className="text-lg font-bold" style={{ color: bandColor(band) }}>
                    {overall > 0 ? overall.toFixed(1) : "—"}
                  </span>
                  <span className="text-[9px] text-slate-400">/ 100</span>
                </div>
              </div>
              <Badge className={`mt-2 ${bandClasses(band)}`}>{overall > 0 ? bandLabel(band) : "Not evaluated"}</Badge>
            </div>
            <div className="flex flex-col gap-2">
              <Button variant="primary" onClick={onCertificate} loading={genLoading}>
                <Award className="h-4 w-4" /> Generate Internship Certificate
              </Button>
              <div className="flex gap-2">
                <Button variant="secondary" className="flex-1" onClick={() => setEditOpen(true)}>
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
                <Button variant="danger" onClick={onDelete}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Recommendation flags */}
        {potential && (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E5EAF0] pt-4">
            {[
              ["Hire Recommendation", potential.hireRecommendation],
              ["Extension Recommended", potential.extensionRecommended],
              ["Rehire Eligible", potential.rehireEligible],
            ].map(([label, val]) => (
              <Badge
                key={String(label)}
                className={val ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-500"}
              >
                {val ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                {label}
              </Badge>
            ))}
          </div>
        )}
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-[#E5EAF0] bg-white p-1">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              tab === t ? "bg-[#0B1F3B] text-white" : "text-slate-500 hover:bg-[#F7F9FC] hover:text-[#0B1F3B]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader title="H. Performance Breakdown" subtitle="Layer scores vs weighted contribution (0.40 / 0.30 / 0.20 / 0.10)" />
            <div className="p-4">
              <WeightBreakdownChart {...layerScores} />
              <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                {[
                  ["KPI", layerScores.kpi, "40%"],
                  ["Competency", layerScores.competency, "30%"],
                  ["Behavioral", layerScores.behavioral, "20%"],
                  ["Potential", layerScores.potential, "10%"],
                ].map(([l, v, w]) => (
                  <div key={String(l)} className="rounded-lg bg-[#F7F9FC] p-2.5">
                    <p className="text-sm font-bold text-[#0B1F3B]">{Number(v).toFixed(1)}</p>
                    <p className="text-[10px] text-slate-500">{l} · {w}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>
          <Card>
            <CardHeader title="Competency Radar" subtitle="Individual skill profile (0–100)" />
            <div className="p-4">
              <CompetencyRadarChart data={radarData.length ? radarData : Object.values(COMPETENCY_LABELS).map((l) => ({ skill: l.split(" ")[0], score: 0 }))} />
            </div>
          </Card>
          {intern.notes && (
            <Card className="lg:col-span-2">
              <CardHeader title="Description" />
              <p className="whitespace-pre-wrap p-5 text-sm text-slate-600">{intern.notes}</p>
            </Card>
          )}
          <div className="lg:col-span-2">
            <LinksSection internId={intern.id} links={profile.links} onChanged={load} />
          </div>
          {potential?.finalComments && (
            <Card className="lg:col-span-2">
              <CardHeader title="Final Comments" subtitle="From the potential & growth assessment" />
              <p className="whitespace-pre-wrap p-5 text-sm text-slate-600">{potential.finalComments}</p>
            </Card>
          )}
        </div>
      )}

      {tab === "KPI Tracking" && (
        <KpiSection internId={intern.id} kpis={profile.kpis} summary={summary} onChanged={load} />
      )}
      {tab === "Competency" && (
        <CompetencySection key={competency?.id ?? "new"} internId={intern.id} data={competency} onChanged={load} />
      )}
      {tab === "Behavioral" && (
        <BehavioralSection key={profile.behavioral?.id ?? "new"} internId={intern.id} data={profile.behavioral} onChanged={load} />
      )}
      {tab === "Potential" && (
        <PotentialSection key={potential?.id ?? "new"} internId={intern.id} data={potential} onChanged={load} />
      )}
      {tab === "Notes" && <NotesSection internId={intern.id} notes={profile.notes} onChanged={load} />}
      {tab === "Documents" && (
        <DocumentsSection internId={intern.id} documents={profile.documents} onChanged={load} />
      )}

      <EditInternModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        profile={profile}
        onSaved={() => {
          setEditOpen(false);
          load();
        }}
      />
    </div>
  );
}

/* ─── Edit modal ──────────────────────────────────────────────────────── */

function EditInternModal({
  open,
  onClose,
  profile,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  profile: InternProfile;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const { intern } = profile;
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [form, setForm] = useState({
    fullName: intern.fullName,
    email: intern.email,
    phone: intern.phone,
    startDate: intern.startDate,
    endDate: intern.endDate ?? "",
    status: intern.status,
    dailyLeadTarget: String(intern.dailyLeadTarget),
    notes: intern.notes,
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      toast("Name and a valid email are required.", "error");
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photo) fd.append("photo", photo);
      const res = await fetch(`/api/interns/${intern.id}`, { method: "PUT", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Failed to update intern.", "error");
        return;
      }
      toast("Intern updated.");
      onSaved();
    } catch {
      toast("Network error.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit Intern" wide>
      <form onSubmit={onSubmit} className="grid grid-cols-2 gap-4">
        <Input label="Full Name *" value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />
        <Input label="Email *" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
        <Input label="Phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        <Select label="Status" value={form.status} onChange={(e) => set("status", e.target.value)}>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="terminated">Terminated</option>
        </Select>
        <Input label="Start Date *" type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
        <Input label="End Date" type="date" value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
        <Input label="Daily Lead Target" type="number" min={1} value={form.dailyLeadTarget} onChange={(e) => set("dailyLeadTarget", e.target.value)} />
        <div>
          <span className="mb-1.5 block text-xs font-medium text-slate-600">Replace Photo</span>
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#E5EAF0] bg-[#F7F9FC] px-3 py-2 text-sm text-slate-500 hover:border-[#1DB7A6]">
            <Upload className="h-4 w-4" />
            <span className="truncate">{photo ? photo.name : "Choose new photo"}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          </label>
        </div>
        <div className="col-span-2">
          <Textarea label="Notes / Description" rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </div>
        <div className="col-span-2 flex justify-end gap-3 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="teal" loading={saving}>Save Changes</Button>
        </div>
      </form>
    </Modal>
  );
}
