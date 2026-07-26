export type InternStatus = "active" | "completed" | "terminated";
export type Band = "green" | "yellow" | "red";
export type Grade = "A" | "B" | "C" | "D";

export interface Intern {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  photoUrl: string | null;
  role: string;
  startDate: string;
  endDate: string | null;
  status: InternStatus;
  dailyLeadTarget: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InternLink {
  id: string;
  internId: string;
  name: string;
  url: string;
  createdAt: string;
}

export interface InternDocument {
  id: string;
  internId: string;
  docType: "resume" | "offer_letter" | "cnic" | "other";
  fileName: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface DailyKpi {
  id: string;
  internId: string;
  logDate: string;
  leadsGenerated: number;
  validLeads: number;
  meetingsBooked: number;
  responseRate: string;
  assignmentsCompleted: number;
  followupCompliance: string;
  crmAccuracy: string;
}

export interface CompetencyScores {
  id: string;
  internId: string;
  marketResearch: number;
  prospectQualification: number;
  crmDiscipline: number;
  analyticalThinking: number;
  writtenCommunication: number;
  verbalCommunication: number;
  outreachPersonalization: number;
  dataInterpretation: number;
  osUnderstanding: number;
  consultativeSelling: number;
}

export interface BehavioralScores {
  id: string;
  internId: string;
  ownership: number;
  initiative: number;
  teamwork: number;
  helpingPeers: number;
  accountability: number;
  timeManagement: number;
  professionalism: number;
  adaptability: number;
  learningSpeed: number;
  responsiveness: number;
}

export interface PotentialScores {
  id: string;
  internId: string;
  leadershipPotential: number;
  strategicThinking: number;
  longTermHirePotential: number;
  hireRecommendation: boolean;
  extensionRecommended: boolean;
  rehireEligible: boolean;
  finalGrade: Grade;
  finalComments: string;
}

export interface Note {
  id: string;
  internId: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface PerformanceSummary {
  id: string;
  internId: string;
  kpiScore: string;
  competencyScore: string;
  behavioralScore: string;
  potentialScore: string;
  overallScore: string;
  avgLeadsPerDay: string;
  targetAchievement: string;
  consistencyIndex: string;
  conversionRatio: string;
  productivityScore: string;
  band: Band;
  computedAt: string;
}

export interface InternProfile {
  intern: Intern;
  links: InternLink[];
  documents: InternDocument[];
  kpis: DailyKpi[];
  competency: CompetencyScores | null;
  behavioral: BehavioralScores | null;
  potential: PotentialScores | null;
  notes: Note[];
  summary: PerformanceSummary | null;
}

export interface DashboardData {
  totalInterns: number;
  activeInterns: number;
  completedInterns: number;
  avgOverallScore: number;
  avgLeadsPerDay: number;
  topPerformer: { name: string; score: number; photoUrl: string | null } | null;
  extensionRate: number;
  distribution: { band: string; count: number; fill: string }[];
  leadsPerIntern: { name: string; leads: number }[];
  competencyRadar: { skill: string; score: number }[];
  kpiTrend: { date: string; leads: number; meetings: number }[];
}

export const COMPETENCY_LABELS: Record<string, string> = {
  marketResearch: "Market Research Ability",
  prospectQualification: "Prospect Qualification Thinking",
  crmDiscipline: "CRM Discipline",
  analyticalThinking: "Analytical Thinking",
  writtenCommunication: "Written Communication",
  verbalCommunication: "Verbal Communication",
  outreachPersonalization: "Outreach Personalization Quality",
  dataInterpretation: "Data Interpretation",
  osUnderstanding: "Understanding of RecruitOxide OS",
  consultativeSelling: "Consultative Selling Understanding",
};

export const BEHAVIORAL_LABELS: Record<string, string> = {
  ownership: "Ownership",
  initiative: "Initiative",
  teamwork: "Teamwork",
  helpingPeers: "Helping Peers",
  accountability: "Accountability",
  timeManagement: "Time Management",
  professionalism: "Professionalism",
  adaptability: "Adaptability",
  learningSpeed: "Learning Speed",
  responsiveness: "Responsiveness",
};

export const POTENTIAL_LABELS: Record<string, string> = {
  leadershipPotential: "Leadership Potential",
  strategicThinking: "Strategic Thinking",
  longTermHirePotential: "Long-term Hire Potential",
};
