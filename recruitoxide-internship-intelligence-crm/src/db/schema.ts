import {
  pgTable,
  uuid,
  text,
  integer,
  numeric,
  boolean,
  date,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ─── Admin users (auth) ────────────────────────────────────────────────────
export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  mustResetPassword: boolean("must_reset_password").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Interns ───────────────────────────────────────────────────────────────
export const interns = pgTable(
  "interns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull().default(""),
    photoUrl: text("photo_url"),
    role: text("role").notNull().default("Business Development Intern"),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    status: text("status").notNull().default("active"), // active | completed | terminated
    dailyLeadTarget: integer("daily_lead_target").notNull().default(10),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("interns_status_idx").on(t.status), index("interns_email_idx").on(t.email)]
);

// ─── Dynamic links per intern ──────────────────────────────────────────────
export const internLinks = pgTable(
  "intern_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    internId: uuid("intern_id")
      .notNull()
      .references(() => interns.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    url: text("url").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("intern_links_intern_idx").on(t.internId)]
);

// ─── Documents (resume, offer letter, CNIC, other) ─────────────────────────
export const internDocuments = pgTable(
  "intern_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    internId: uuid("intern_id")
      .notNull()
      .references(() => interns.id, { onDelete: "cascade" }),
    docType: text("doc_type").notNull().default("other"), // resume | offer_letter | cnic | other
    fileName: text("file_name").notNull(),
    fileUrl: text("file_url").notNull(),
    mimeType: text("mime_type").notNull().default("application/octet-stream"),
    sizeBytes: integer("size_bytes").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("intern_documents_intern_idx").on(t.internId)]
);

// ─── Layer 1: Daily quantitative KPIs ──────────────────────────────────────
export const dailyKpis = pgTable(
  "daily_kpis",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    internId: uuid("intern_id")
      .notNull()
      .references(() => interns.id, { onDelete: "cascade" }),
    logDate: date("log_date").notNull(),
    leadsGenerated: integer("leads_generated").notNull().default(0),
    validLeads: integer("valid_leads").notNull().default(0),
    meetingsBooked: integer("meetings_booked").notNull().default(0),
    responseRate: numeric("response_rate", { precision: 5, scale: 2 }).notNull().default("0"), // %
    assignmentsCompleted: integer("assignments_completed").notNull().default(0),
    followupCompliance: numeric("followup_compliance", { precision: 5, scale: 2 })
      .notNull()
      .default("0"), // %
    crmAccuracy: numeric("crm_accuracy", { precision: 5, scale: 2 }).notNull().default("0"), // %
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("daily_kpis_intern_date_uq").on(t.internId, t.logDate),
    index("daily_kpis_intern_idx").on(t.internId),
    index("daily_kpis_date_idx").on(t.logDate),
  ]
);

// ─── Layer 2: Competency evaluation (1–5) ──────────────────────────────────
export const competencyScores = pgTable(
  "competency_scores",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    internId: uuid("intern_id")
      .notNull()
      .references(() => interns.id, { onDelete: "cascade" }),
    marketResearch: integer("market_research").notNull().default(3),
    prospectQualification: integer("prospect_qualification").notNull().default(3),
    crmDiscipline: integer("crm_discipline").notNull().default(3),
    analyticalThinking: integer("analytical_thinking").notNull().default(3),
    writtenCommunication: integer("written_communication").notNull().default(3),
    verbalCommunication: integer("verbal_communication").notNull().default(3),
    outreachPersonalization: integer("outreach_personalization").notNull().default(3),
    dataInterpretation: integer("data_interpretation").notNull().default(3),
    osUnderstanding: integer("os_understanding").notNull().default(3),
    consultativeSelling: integer("consultative_selling").notNull().default(3),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("competency_intern_uq").on(t.internId)]
);

// ─── Layer 3: Behavioral attributes (1–5) ──────────────────────────────────
export const behavioralScores = pgTable(
  "behavioral_scores",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    internId: uuid("intern_id")
      .notNull()
      .references(() => interns.id, { onDelete: "cascade" }),
    ownership: integer("ownership").notNull().default(3),
    initiative: integer("initiative").notNull().default(3),
    teamwork: integer("teamwork").notNull().default(3),
    helpingPeers: integer("helping_peers").notNull().default(3),
    accountability: integer("accountability").notNull().default(3),
    timeManagement: integer("time_management").notNull().default(3),
    professionalism: integer("professionalism").notNull().default(3),
    adaptability: integer("adaptability").notNull().default(3),
    learningSpeed: integer("learning_speed").notNull().default(3),
    responsiveness: integer("responsiveness").notNull().default(3),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("behavioral_intern_uq").on(t.internId)]
);

// ─── Layer 4: Potential & growth ───────────────────────────────────────────
export const potentialScores = pgTable(
  "potential_scores",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    internId: uuid("intern_id")
      .notNull()
      .references(() => interns.id, { onDelete: "cascade" }),
    leadershipPotential: integer("leadership_potential").notNull().default(3),
    strategicThinking: integer("strategic_thinking").notNull().default(3),
    longTermHirePotential: integer("long_term_hire_potential").notNull().default(3),
    hireRecommendation: boolean("hire_recommendation").notNull().default(false),
    extensionRecommended: boolean("extension_recommended").notNull().default(false),
    rehireEligible: boolean("rehire_eligible").notNull().default(false),
    finalGrade: text("final_grade").notNull().default("C"), // A | B | C | D
    finalComments: text("final_comments").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("potential_intern_uq").on(t.internId)]
);

// ─── Notes & timeline ──────────────────────────────────────────────────────
export const notes = pgTable(
  "notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    internId: uuid("intern_id")
      .notNull()
      .references(() => interns.id, { onDelete: "cascade" }),
    title: text("title").notNull().default(""),
    body: text("body").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("notes_intern_idx").on(t.internId)]
);

// ─── Computed performance summaries ────────────────────────────────────────
export const performanceSummaries = pgTable(
  "performance_summaries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    internId: uuid("intern_id")
      .notNull()
      .references(() => interns.id, { onDelete: "cascade" }),
    kpiScore: numeric("kpi_score", { precision: 6, scale: 2 }).notNull().default("0"),
    competencyScore: numeric("competency_score", { precision: 6, scale: 2 })
      .notNull()
      .default("0"),
    behavioralScore: numeric("behavioral_score", { precision: 6, scale: 2 })
      .notNull()
      .default("0"),
    potentialScore: numeric("potential_score", { precision: 6, scale: 2 }).notNull().default("0"),
    overallScore: numeric("overall_score", { precision: 6, scale: 2 }).notNull().default("0"),
    avgLeadsPerDay: numeric("avg_leads_per_day", { precision: 8, scale: 2 })
      .notNull()
      .default("0"),
    targetAchievement: numeric("target_achievement", { precision: 6, scale: 2 })
      .notNull()
      .default("0"),
    consistencyIndex: numeric("consistency_index", { precision: 6, scale: 2 })
      .notNull()
      .default("0"),
    conversionRatio: numeric("conversion_ratio", { precision: 6, scale: 2 })
      .notNull()
      .default("0"),
    productivityScore: numeric("productivity_score", { precision: 6, scale: 2 })
      .notNull()
      .default("0"),
    band: text("band").notNull().default("red"), // green | yellow | red
    computedAt: timestamp("computed_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("performance_intern_uq").on(t.internId)]
);
