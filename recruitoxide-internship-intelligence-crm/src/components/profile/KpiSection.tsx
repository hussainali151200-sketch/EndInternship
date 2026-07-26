"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Card, CardHeader, Button, Input, Modal, useToast } from "@/components/ui";
import type { DailyKpi, PerformanceSummary } from "@/lib/types";
import { fmtDate } from "@/lib/performanceUtils";

export default function KpiSection({
  internId,
  kpis,
  summary,
  onChanged,
}: {
  internId: string;
  kpis: DailyKpi[];
  summary: PerformanceSummary | null;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    logDate: new Date().toISOString().slice(0, 10),
    leadsGenerated: "0",
    validLeads: "0",
    meetingsBooked: "0",
    responseRate: "0",
    assignmentsCompleted: "0",
    followupCompliance: "0",
    crmAccuracy: "0",
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  function editRow(k: DailyKpi) {
    setForm({
      logDate: k.logDate,
      leadsGenerated: String(k.leadsGenerated),
      validLeads: String(k.validLeads),
      meetingsBooked: String(k.meetingsBooked),
      responseRate: String(Number(k.responseRate)),
      assignmentsCompleted: String(k.assignmentsCompleted),
      followupCompliance: String(Number(k.followupCompliance)),
      crmAccuracy: String(Number(k.crmAccuracy)),
    });
    setOpen(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form.logDate) {
      toast("Log date is required.", "error");
      return;
    }
    if (Number(form.validLeads) > Number(form.leadsGenerated)) {
      toast("Valid leads cannot exceed leads generated.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/interns/${internId}/kpis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Failed to save KPI log.", "error");
        return;
      }
      toast("KPI log saved. Scores recalculated.");
      setOpen(false);
      onChanged();
    } catch {
      toast("Network error.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove(kpiId: string) {
    if (!confirm("Delete this KPI log?")) return;
    const res = await fetch(`/api/interns/${internId}/kpis?kpiId=${kpiId}`, { method: "DELETE" });
    if (res.ok) {
      toast("KPI log deleted.");
      onChanged();
    } else {
      toast("Failed to delete log.", "error");
    }
  }

  const derived = summary
    ? [
        ["Avg Leads/Day", Number(summary.avgLeadsPerDay).toFixed(1)],
        ["Target Achievement", `${Number(summary.targetAchievement).toFixed(0)}%`],
        ["Consistency Index", Number(summary.consistencyIndex).toFixed(0)],
        ["Conversion Ratio", `${Number(summary.conversionRatio).toFixed(0)}%`],
        ["Productivity Score", Number(summary.productivityScore).toFixed(0)],
        ["KPI Score (Layer 1)", Number(summary.kpiScore).toFixed(1)],
      ]
    : [];

  return (
    <Card>
      <CardHeader
        title="Layer 1 — Quantitative KPIs (40%)"
        subtitle="Daily activity logs feed the automated KPI engine"
        action={
          <Button variant="teal" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Log Day
          </Button>
        }
      />

      {derived.length > 0 && (
        <div className="grid grid-cols-2 gap-3 border-b border-[#E5EAF0] p-4 md:grid-cols-6">
          {derived.map(([l, v]) => (
            <div key={l} className="rounded-lg bg-[#F7F9FC] p-3 text-center">
              <p className="text-base font-bold text-[#0B1F3B]">{v}</p>
              <p className="mt-0.5 text-[10px] text-slate-500">{l}</p>
            </div>
          ))}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-[#E5EAF0] text-left text-[11px] uppercase tracking-wide text-slate-400">
              <th className="px-4 py-2.5 font-medium">Date</th>
              <th className="px-3 py-2.5 font-medium">Leads</th>
              <th className="px-3 py-2.5 font-medium">Valid</th>
              <th className="px-3 py-2.5 font-medium">Meetings</th>
              <th className="px-3 py-2.5 font-medium">Response %</th>
              <th className="px-3 py-2.5 font-medium">Assignments</th>
              <th className="px-3 py-2.5 font-medium">Follow-up %</th>
              <th className="px-3 py-2.5 font-medium">CRM Acc %</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {kpis.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                  No KPI logs yet. Click “Log Day” to record daily inputs.
                </td>
              </tr>
            )}
            {kpis.map((k) => (
              <tr key={k.id} className="border-b border-[#F0F3F8] hover:bg-[#F7F9FC]">
                <td className="px-4 py-2.5 font-medium text-[#0B1F3B]">
                  <button onClick={() => editRow(k)} className="hover:text-[#1DB7A6]">
                    {fmtDate(k.logDate)}
                  </button>
                </td>
                <td className="px-3 py-2.5">{k.leadsGenerated}</td>
                <td className="px-3 py-2.5">{k.validLeads}</td>
                <td className="px-3 py-2.5">{k.meetingsBooked}</td>
                <td className="px-3 py-2.5">{Number(k.responseRate).toFixed(0)}%</td>
                <td className="px-3 py-2.5">{k.assignmentsCompleted}</td>
                <td className="px-3 py-2.5">{Number(k.followupCompliance).toFixed(0)}%</td>
                <td className="px-3 py-2.5">{Number(k.crmAccuracy).toFixed(0)}%</td>
                <td className="px-3 py-2.5 text-right">
                  <button onClick={() => remove(k.id)} className="text-slate-300 hover:text-red-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Daily KPI Log" wide>
        <form onSubmit={save} className="grid grid-cols-2 gap-4">
          <Input label="Log Date *" type="date" value={form.logDate} onChange={(e) => set("logDate", e.target.value)} />
          <Input label="Leads Generated" type="number" min={0} value={form.leadsGenerated} onChange={(e) => set("leadsGenerated", e.target.value)} />
          <Input label="Valid Leads" type="number" min={0} value={form.validLeads} onChange={(e) => set("validLeads", e.target.value)} />
          <Input label="Meetings Booked" type="number" min={0} value={form.meetingsBooked} onChange={(e) => set("meetingsBooked", e.target.value)} />
          <Input label="Response Rate %" type="number" min={0} max={100} value={form.responseRate} onChange={(e) => set("responseRate", e.target.value)} />
          <Input label="Assignments Completed" type="number" min={0} value={form.assignmentsCompleted} onChange={(e) => set("assignmentsCompleted", e.target.value)} />
          <Input label="Follow-up Compliance %" type="number" min={0} max={100} value={form.followupCompliance} onChange={(e) => set("followupCompliance", e.target.value)} />
          <Input label="CRM Data Accuracy %" type="number" min={0} max={100} value={form.crmAccuracy} onChange={(e) => set("crmAccuracy", e.target.value)} />
          <div className="col-span-2 flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="teal" loading={saving}>Save Log</Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}
