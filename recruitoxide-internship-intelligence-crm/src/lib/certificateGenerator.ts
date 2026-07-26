"use client";

import { jsPDF } from "jspdf";
import type { Intern, PerformanceSummary, PotentialScores } from "@/lib/types";
import { performanceRating, fmtDate } from "@/lib/performanceUtils";

const NAVY = "#0B1F3B";
const TEAL = "#1DB7A6";

async function loadLogoDataUrl(): Promise<{ data: string; w: number; h: number } | null> {
  try {
    const img = new Image();
    img.src = "/logo.png";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("logo load failed"));
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    return { data: canvas.toDataURL("image/png"), w: img.naturalWidth, h: img.naturalHeight };
  } catch {
    return null;
  }
}

/**
 * Generates and downloads a professional internship certificate PDF.
 */
export async function generateCertificate(
  intern: Intern,
  summary: PerformanceSummary | null,
  potential: PotentialScores | null
) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = 297;
  const H = 210;
  const cx = W / 2;

  // Background
  doc.setFillColor(247, 249, 252);
  doc.rect(0, 0, W, H, "F");

  // Border frame
  doc.setDrawColor(NAVY);
  doc.setLineWidth(1.2);
  doc.rect(10, 10, W - 20, H - 20);
  doc.setDrawColor(TEAL);
  doc.setLineWidth(0.4);
  doc.rect(13, 13, W - 26, H - 26);

  // Corner accents
  doc.setFillColor(TEAL);
  doc.rect(10, 10, 40, 2.2, "F");
  doc.rect(W - 50, H - 12.2, 40, 2.2, "F");

  // Logo
  const logo = await loadLogoDataUrl();
  if (logo) {
    const lw = 52;
    const lh = (logo.h / logo.w) * lw;
    doc.addImage(logo.data, "PNG", cx - lw / 2, 20, lw, lh);
  }

  // Titles
  doc.setTextColor(NAVY);
  doc.setFont("times", "bold");
  doc.setFontSize(30);
  doc.text("CERTIFICATE OF INTERNSHIP", cx, 66, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(100, 116, 139);
  doc.text("This certificate is proudly presented to", cx, 78, { align: "center" });

  // Name
  doc.setFont("times", "bolditalic");
  doc.setFontSize(28);
  doc.setTextColor(TEAL);
  doc.text(intern.fullName, cx, 92, { align: "center" });
  doc.setDrawColor(TEAL);
  doc.setLineWidth(0.5);
  const nameWidth = doc.getTextWidth(intern.fullName);
  doc.line(cx - nameWidth / 2 - 6, 95.5, cx + nameWidth / 2 + 6, 95.5);

  // Body
  const duration = `${fmtDate(intern.startDate)} — ${intern.endDate ? fmtDate(intern.endDate) : "Present"}`;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `for successfully completing an internship as ${intern.role}`,
    cx,
    106,
    { align: "center" }
  );
  doc.text(`at RecruitOxide during the period of ${duration}.`, cx, 113, { align: "center" });

  // Performance block
  const overall = summary ? Number(summary.overallScore) : 0;
  const grade = potential?.finalGrade ?? "—";
  const rating = summary ? performanceRating(overall) : "Evaluation Pending";

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(229, 234, 240);
  doc.roundedRect(cx - 85, 122, 170, 26, 3, 3, "FD");

  const cols: Array<[string, string]> = [
    ["FINAL GRADE", String(grade)],
    ["OVERALL SCORE", summary ? `${overall.toFixed(1)} / 100` : "—"],
    ["PERFORMANCE RATING", rating],
  ];
  cols.forEach(([label, value], i) => {
    const x = cx - 56 + i * 56;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(label, x, 131, { align: "center" });
    doc.setFontSize(i === 2 ? 9.5 : 13);
    doc.setTextColor(NAVY);
    doc.text(value, x, 140, { align: "center", maxWidth: 54 });
  });

  // Footer: signature + issue date
  const issue = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  doc.setDrawColor(NAVY);
  doc.setLineWidth(0.4);
  doc.line(40, 178, 105, 178);
  doc.line(W - 105, 178, W - 40, 178);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(NAVY);
  doc.text("Authorized Signature", 72.5, 184, { align: "center" });
  doc.text("Date of Issue", W - 72.5, 184, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("RecruitOxide — Hiring Intelligence OS", 72.5, 189, { align: "center" });
  doc.text(issue, W - 72.5, 172, { align: "center" });

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "Issued by the RecruitOxide Internship Intelligence CRM — structured, weighted, evidence-based evaluation.",
    cx,
    196,
    { align: "center" }
  );

  doc.save(`RecruitOxide-Certificate-${intern.fullName.replace(/\s+/g, "-")}.pdf`);
}
