"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import {
  Card,
  CardHeader,
  Button,
  RatingInput,
  Select,
  Textarea,
  Badge,
  useToast,
} from "@/components/ui";
import type { CompetencyScores, BehavioralScores, PotentialScores } from "@/lib/types";
import { COMPETENCY_LABELS, BEHAVIORAL_LABELS, POTENTIAL_LABELS } from "@/lib/types";

function useSaveLayer(internId: string, onChanged: () => void) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  async function save(layer: string, scores: Record<string, unknown>) {
    setSaving(true);
    try {
      const res = await fetch(`/api/interns/${internId}/evaluations`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ layer, scores }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Failed to save evaluation.", "error");
        return;
      }
      toast("Evaluation saved. Weighted score recalculated.");
      onChanged();
    } catch {
      toast("Network error.", "error");
    } finally {
      setSaving(false);
    }
  }
  return { save, saving };
}

function ratingsAvg(values: number[]): string {
  if (values.length === 0) return "0";
  return (((values.reduce((s, v) => s + v, 0) / values.length) / 5) * 100).toFixed(1);
}

export function CompetencySection({
  internId,
  data,
  onChanged,
}: {
  internId: string;
  data: CompetencyScores | null;
  onChanged: () => void;
}) {
  const keys = Object.keys(COMPETENCY_LABELS);
  const [scores, setScores] = useState<Record<string, number>>(
    Object.fromEntries(keys.map((k) => [k, data ? (data as unknown as Record<string, number>)[k] : 3]))
  );
  const { save, saving } = useSaveLayer(internId, onChanged);

  return (
    <Card>
      <CardHeader
        title="Layer 2 — Competency Evaluation (30%)"
        subtitle="Skill-based ratings on a 1–5 scale, normalized to 100"
        action={<Badge className="border-teal-200 bg-teal-50 text-teal-700">Live score: {ratingsAvg(Object.values(scores))}</Badge>}
      />
      <div className="grid gap-x-8 p-5 md:grid-cols-2">
        {keys.map((k) => (
          <RatingInput
            key={k}
            label={COMPETENCY_LABELS[k]}
            value={scores[k]}
            onChange={(v) => setScores((s) => ({ ...s, [k]: v }))}
          />
        ))}
      </div>
      <div className="flex justify-end border-t border-[#E5EAF0] px-5 py-4">
        <Button variant="teal" loading={saving} onClick={() => save("competency", scores)}>
          <Save className="h-4 w-4" /> Save Competency Scores
        </Button>
      </div>
    </Card>
  );
}

export function BehavioralSection({
  internId,
  data,
  onChanged,
}: {
  internId: string;
  data: BehavioralScores | null;
  onChanged: () => void;
}) {
  const keys = Object.keys(BEHAVIORAL_LABELS);
  const [scores, setScores] = useState<Record<string, number>>(
    Object.fromEntries(keys.map((k) => [k, data ? (data as unknown as Record<string, number>)[k] : 3]))
  );
  const { save, saving } = useSaveLayer(internId, onChanged);

  return (
    <Card>
      <CardHeader
        title="Layer 3 — Behavioral Attributes (20%)"
        subtitle="Workplace behavior ratings on a 1–5 scale, normalized to 100"
        action={<Badge className="border-teal-200 bg-teal-50 text-teal-700">Live score: {ratingsAvg(Object.values(scores))}</Badge>}
      />
      <div className="grid gap-x-8 p-5 md:grid-cols-2">
        {keys.map((k) => (
          <RatingInput
            key={k}
            label={BEHAVIORAL_LABELS[k]}
            value={scores[k]}
            onChange={(v) => setScores((s) => ({ ...s, [k]: v }))}
          />
        ))}
      </div>
      <div className="flex justify-end border-t border-[#E5EAF0] px-5 py-4">
        <Button variant="teal" loading={saving} onClick={() => save("behavioral", scores)}>
          <Save className="h-4 w-4" /> Save Behavioral Scores
        </Button>
      </div>
    </Card>
  );
}

export function PotentialSection({
  internId,
  data,
  onChanged,
}: {
  internId: string;
  data: PotentialScores | null;
  onChanged: () => void;
}) {
  const keys = Object.keys(POTENTIAL_LABELS);
  const [scores, setScores] = useState<Record<string, number>>(
    Object.fromEntries(keys.map((k) => [k, data ? (data as unknown as Record<string, number>)[k] : 3]))
  );
  const [flags, setFlags] = useState({
    hireRecommendation: data?.hireRecommendation ?? false,
    extensionRecommended: data?.extensionRecommended ?? false,
    rehireEligible: data?.rehireEligible ?? false,
  });
  const [finalGrade, setFinalGrade] = useState(data?.finalGrade ?? "C");
  const [finalComments, setFinalComments] = useState(data?.finalComments ?? "");
  const { save, saving } = useSaveLayer(internId, onChanged);

  const FLAG_LABELS: Record<string, string> = {
    hireRecommendation: "Hire Recommendation",
    extensionRecommended: "Extension Recommended",
    rehireEligible: "Rehire Eligible",
  };

  return (
    <Card>
      <CardHeader
        title="Layer 4 — Potential & Growth (10%)"
        subtitle="Leadership signal, strategic depth and final hiring verdict"
        action={<Badge className="border-teal-200 bg-teal-50 text-teal-700">Live score: {ratingsAvg(Object.values(scores))}</Badge>}
      />
      <div className="grid gap-6 p-5 lg:grid-cols-2">
        <div>
          {keys.map((k) => (
            <RatingInput
              key={k}
              label={POTENTIAL_LABELS[k]}
              value={scores[k]}
              onChange={(v) => setScores((s) => ({ ...s, [k]: v }))}
            />
          ))}
          <div className="mt-4 space-y-2.5">
            {Object.entries(FLAG_LABELS).map(([k, label]) => (
              <label key={k} className="flex cursor-pointer items-center justify-between rounded-lg bg-[#F7F9FC] px-3 py-2.5">
                <span className="text-sm text-slate-600">{label}</span>
                <button
                  type="button"
                  onClick={() => setFlags((f) => ({ ...f, [k]: !f[k as keyof typeof f] }))}
                  className={`relative h-5 w-10 rounded-full transition-colors ${
                    flags[k as keyof typeof flags] ? "bg-[#1DB7A6]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                      flags[k as keyof typeof flags] ? "left-[22px]" : "left-0.5"
                    }`}
                  />
                </button>
              </label>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Select label="Final Grade" value={finalGrade} onChange={(e) => setFinalGrade(e.target.value as "A" | "B" | "C" | "D")}>
            <option value="A">A — Exceptional</option>
            <option value="B">B — Strong</option>
            <option value="C">C — Adequate</option>
            <option value="D">D — Below Expectations</option>
          </Select>
          <Textarea
            label="Final Comments"
            rows={8}
            value={finalComments}
            onChange={(e) => setFinalComments(e.target.value)}
            placeholder="Overall assessment, strengths, growth areas, hiring rationale…"
          />
        </div>
      </div>
      <div className="flex justify-end border-t border-[#E5EAF0] px-5 py-4">
        <Button
          variant="teal"
          loading={saving}
          onClick={() => save("potential", { ...scores, ...flags, finalGrade, finalComments })}
        >
          <Save className="h-4 w-4" /> Save Potential Assessment
        </Button>
      </div>
    </Card>
  );
}
