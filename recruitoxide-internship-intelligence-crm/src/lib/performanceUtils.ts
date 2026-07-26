import type { Band } from "@/lib/types";

export const BRAND = {
  navy: "#0B1F3B",
  teal: "#1DB7A6",
  light: "#F7F9FC",
  neutral: "#E5EAF0",
};

export function bandLabel(band: Band): string {
  switch (band) {
    case "green":
      return "High Performer";
    case "yellow":
      return "Solid Performer";
    default:
      return "Needs Improvement";
  }
}

export function bandColor(band: Band): string {
  switch (band) {
    case "green":
      return "#16a34a";
    case "yellow":
      return "#d97706";
    default:
      return "#dc2626";
  }
}

export function bandClasses(band: Band): string {
  switch (band) {
    case "green":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "yellow":
      return "bg-amber-50 text-amber-700 border-amber-200";
    default:
      return "bg-red-50 text-red-700 border-red-200";
  }
}

export function scoreBand(score: number): Band {
  if (score >= 85) return "green";
  if (score >= 70) return "yellow";
  return "red";
}

export function performanceRating(score: number): string {
  if (score >= 85) return "Outstanding — High Performer";
  if (score >= 70) return "Strong — Solid Performer";
  if (score >= 50) return "Developing — Needs Improvement";
  return "Below Expectations";
}

export function statusClasses(status: string): string {
  switch (status) {
    case "active":
      return "bg-teal-50 text-teal-700 border-teal-200";
    case "completed":
      return "bg-blue-50 text-blue-700 border-blue-200";
    default:
      return "bg-red-50 text-red-700 border-red-200";
  }
}

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function fmtBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

export const DOC_TYPE_LABELS: Record<string, string> = {
  resume: "Resume",
  offer_letter: "Offer Letter",
  cnic: "CNIC",
  other: "Other Document",
};
