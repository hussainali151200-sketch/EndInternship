"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Upload } from "lucide-react";
import Link from "next/link";
import { Card, CardHeader, Input, Select, Textarea, Button, useToast } from "@/components/ui";

export default function NewInternPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photo, setPhoto] = useState<File | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
    status: "active",
    dailyLeadTarget: "10",
    notes: "",
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  function validate() {
    const e: Record<string, string> = {};
    if (!form.fullName.trim()) e.fullName = "Full name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Valid email is required.";
    if (!form.startDate) e.startDate = "Start date is required.";
    if (form.endDate && form.endDate < form.startDate) e.endDate = "End date must be after start date.";
    if (Number(form.dailyLeadTarget) < 1) e.dailyLeadTarget = "Target must be at least 1.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) {
      toast("Please fix the highlighted fields.", "error");
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photo) fd.append("photo", photo);
      const res = await fetch("/api/interns", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Failed to create intern.", "error");
        return;
      }
      toast("Intern created successfully.");
      router.push(`/interns/${data.intern.id}`);
    } catch {
      toast("Network error while creating intern.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fade-up">
      <div>
        <Link href="/interns" className="mb-2 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#1DB7A6]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to interns
        </Link>
        <h1 className="text-xl font-bold text-[#0B1F3B]">Add New Intern</h1>
        <p className="text-sm text-slate-500">
          Create the intern record. Links, documents, KPIs and evaluations are managed on the profile page.
        </p>
      </div>

      <form onSubmit={onSubmit}>
        <Card>
          <CardHeader title="Intern Details" subtitle="Core information & internship window" />
          <div className="grid gap-4 p-5 md:grid-cols-2">
            <div>
              <Input label="Full Name *" value={form.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="Ayesha Khan" />
              {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
            </div>
            <div>
              <Input label="Email *" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="ayesha@example.com" />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>
            <Input label="Phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+92 300 1234567" />
            <Select label="Status" value={form.status} onChange={(e) => set("status", e.target.value)}>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="terminated">Terminated</option>
            </Select>
            <div>
              <Input label="Start Date *" type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
              {errors.startDate && <p className="mt-1 text-xs text-red-600">{errors.startDate}</p>}
            </div>
            <div>
              <Input label="End Date" type="date" value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
              {errors.endDate && <p className="mt-1 text-xs text-red-600">{errors.endDate}</p>}
            </div>
            <div>
              <Input
                label="Daily Lead Target"
                type="number"
                min={1}
                value={form.dailyLeadTarget}
                onChange={(e) => set("dailyLeadTarget", e.target.value)}
              />
              {errors.dailyLeadTarget && <p className="mt-1 text-xs text-red-600">{errors.dailyLeadTarget}</p>}
              <p className="mt-1 text-[11px] text-slate-400">Used for Target Achievement % in the KPI engine.</p>
            </div>
            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Photo</span>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#E5EAF0] bg-[#F7F9FC] px-3 py-2 text-sm text-slate-500 hover:border-[#1DB7A6]">
                <Upload className="h-4 w-4" />
                <span className="truncate">{photo ? photo.name : "Upload photo (JPG/PNG)"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
            <div className="md:col-span-2">
              <Textarea
                label="Notes / Description"
                rows={4}
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Background, university, focus areas, context…"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-[#E5EAF0] px-5 py-4">
            <Link href="/interns">
              <Button type="button" variant="ghost">Cancel</Button>
            </Link>
            <Button type="submit" variant="teal" loading={loading}>
              Create Intern
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
