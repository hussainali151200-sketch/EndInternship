-- ============================================================================
-- RecruitOxide Internship Intelligence CRM — Full PostgreSQL schema
-- Run this in the Supabase SQL Editor (or any PostgreSQL 14+) if you are NOT
-- using `npx drizzle-kit push`. The Drizzle schema in src/db/schema.ts is the
-- source of truth; this script mirrors it exactly.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ── Admin users (auth) ──────────────────────────────────────────────────────
create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  must_reset_password boolean not null default true,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

-- ── Interns ─────────────────────────────────────────────────────────────────
create table if not exists interns (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null default '',
  photo_url text,
  role text not null default 'Business Development Intern',
  start_date date not null,
  end_date date,
  status text not null default 'active', -- active | completed | terminated
  daily_lead_target integer not null default 10,
  notes text not null default '',
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);
create index if not exists interns_status_idx on interns (status);
create index if not exists interns_email_idx on interns (email);

-- ── Dynamic links ───────────────────────────────────────────────────────────
create table if not exists intern_links (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references interns (id) on delete cascade,
  name text not null,
  url text not null,
  created_at timestamp not null default now()
);
create index if not exists intern_links_intern_idx on intern_links (intern_id);

-- ── Documents ───────────────────────────────────────────────────────────────
create table if not exists intern_documents (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references interns (id) on delete cascade,
  doc_type text not null default 'other', -- resume | offer_letter | cnic | other
  file_name text not null,
  file_url text not null,
  mime_type text not null default 'application/octet-stream',
  size_bytes integer not null default 0,
  created_at timestamp not null default now()
);
create index if not exists intern_documents_intern_idx on intern_documents (intern_id);

-- ── Layer 1: Daily KPIs ─────────────────────────────────────────────────────
create table if not exists daily_kpis (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references interns (id) on delete cascade,
  log_date date not null,
  leads_generated integer not null default 0,
  valid_leads integer not null default 0,
  meetings_booked integer not null default 0,
  response_rate numeric(5, 2) not null default 0,
  assignments_completed integer not null default 0,
  followup_compliance numeric(5, 2) not null default 0,
  crm_accuracy numeric(5, 2) not null default 0,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);
create unique index if not exists daily_kpis_intern_date_uq on daily_kpis (intern_id, log_date);
create index if not exists daily_kpis_intern_idx on daily_kpis (intern_id);
create index if not exists daily_kpis_date_idx on daily_kpis (log_date);

-- ── Layer 2: Competency (1–5) ───────────────────────────────────────────────
create table if not exists competency_scores (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references interns (id) on delete cascade,
  market_research integer not null default 3,
  prospect_qualification integer not null default 3,
  crm_discipline integer not null default 3,
  analytical_thinking integer not null default 3,
  written_communication integer not null default 3,
  verbal_communication integer not null default 3,
  outreach_personalization integer not null default 3,
  data_interpretation integer not null default 3,
  os_understanding integer not null default 3,
  consultative_selling integer not null default 3,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);
create unique index if not exists competency_intern_uq on competency_scores (intern_id);

-- ── Layer 3: Behavioral (1–5) ───────────────────────────────────────────────
create table if not exists behavioral_scores (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references interns (id) on delete cascade,
  ownership integer not null default 3,
  initiative integer not null default 3,
  teamwork integer not null default 3,
  helping_peers integer not null default 3,
  accountability integer not null default 3,
  time_management integer not null default 3,
  professionalism integer not null default 3,
  adaptability integer not null default 3,
  learning_speed integer not null default 3,
  responsiveness integer not null default 3,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);
create unique index if not exists behavioral_intern_uq on behavioral_scores (intern_id);

-- ── Layer 4: Potential & growth ─────────────────────────────────────────────
create table if not exists potential_scores (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references interns (id) on delete cascade,
  leadership_potential integer not null default 3,
  strategic_thinking integer not null default 3,
  long_term_hire_potential integer not null default 3,
  hire_recommendation boolean not null default false,
  extension_recommended boolean not null default false,
  rehire_eligible boolean not null default false,
  final_grade text not null default 'C', -- A | B | C | D
  final_comments text not null default '',
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);
create unique index if not exists potential_intern_uq on potential_scores (intern_id);

-- ── Notes & timeline ────────────────────────────────────────────────────────
create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references interns (id) on delete cascade,
  title text not null default '',
  body text not null,
  created_at timestamp not null default now()
);
create index if not exists notes_intern_idx on notes (intern_id);

-- ── Performance summaries (computed & stored by the app score engine) ──────
create table if not exists performance_summaries (
  id uuid primary key default gen_random_uuid(),
  intern_id uuid not null references interns (id) on delete cascade,
  kpi_score numeric(6, 2) not null default 0,
  competency_score numeric(6, 2) not null default 0,
  behavioral_score numeric(6, 2) not null default 0,
  potential_score numeric(6, 2) not null default 0,
  overall_score numeric(6, 2) not null default 0,
  avg_leads_per_day numeric(8, 2) not null default 0,
  target_achievement numeric(6, 2) not null default 0,
  consistency_index numeric(6, 2) not null default 0,
  conversion_ratio numeric(6, 2) not null default 0,
  productivity_score numeric(6, 2) not null default 0,
  band text not null default 'red', -- green | yellow | red
  computed_at timestamp not null default now()
);
create unique index if not exists performance_intern_uq on performance_summaries (intern_id);

-- RLS is intentionally left disabled: the application enforces admin-only
-- access at the API layer with an HTTP-only signed session cookie.
