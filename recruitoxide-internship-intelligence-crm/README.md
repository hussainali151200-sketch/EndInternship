# RecruitOxide — Internship Intelligence CRM

A production-ready **Intern Performance Intelligence System** for RecruitOxide, the Hiring
Intelligence Operating System. It evaluates interns through a structured 4-layer corporate
framework, computes weighted performance scores, renders analytics dashboards, and generates
professional internship certificates.

![Stack](https://img.shields.io/badge/Next.js-App%20Router-0B1F3B) ![DB](https://img.shields.io/badge/PostgreSQL-Drizzle%20ORM-1DB7A6) ![Charts](https://img.shields.io/badge/Recharts-analytics-1DB7A6)

---

## 🧠 Evaluation Framework

| Layer | Weight | Inputs |
| --- | --- | --- |
| **1 — Quantitative KPIs** | 40% | Daily logs: leads, valid leads, meetings, response %, assignments, follow-up compliance, CRM accuracy |
| **2 — Competency** | 30% | 10 skills rated 1–5 (market research, qualification, CRM discipline, communication, …) |
| **3 — Behavioral** | 20% | 10 attributes rated 1–5 (ownership, initiative, teamwork, professionalism, …) |
| **4 — Potential & Growth** | 10% | Leadership, strategic thinking, long-term hire potential + hire/extension/rehire flags + final grade |

**KPI engine (auto-computed, normalized to 100):**
- Average Leads per Day
- Target Achievement % = avg leads ÷ daily lead target
- Lead Consistency Index = 100 × (1 − coefficient of variation)
- Conversion Ratio = meetings ÷ valid leads
- Productivity Score = 50% target achievement + 30% assignment throughput + 20% consistency
- KPI Score = 30% target + 15% consistency + 15% conversion + 10% response + 15% follow-up + 15% CRM accuracy

**Final formula:**

```
Overall = 0.40 × KPI + 0.30 × Competency + 0.20 × Behavioral + 0.10 × Potential
```

Bands: **85–100 → Green (High Performer)** · **70–84 → Yellow (Solid Performer)** · **<70 → Red (Needs Improvement)**

Summaries are recomputed and stored in `performance_summaries` after every KPI or evaluation mutation.

---

## 🏗 Tech Stack

- **Next.js (App Router) + TypeScript + Tailwind CSS**
- **PostgreSQL + Drizzle ORM** (works with local Postgres, Supabase Postgres, Neon, RDS…)
- **Recharts** — distribution, bar, radar, trend & weight-breakdown charts
- **Lucide React** — icons
- **jsPDF** — internship certificate generator (client-side, downloads a branded A4 landscape PDF)
- **Cookie-based admin auth** — HMAC-signed HTTP-only session cookie, middleware-protected routes
- **Local file storage** — intern photos & documents stored under `/uploads`, served through an
  authenticated `/api/files/[name]` route (equivalent of the `intern-photos` / `intern-documents` buckets)

## 🔐 Default Login

```
Email:    admin@recruitoxide.com
Password: 123456
```

The default admin is auto-seeded on first login. A "reset password" banner is shown until you
change it in **Settings** (force password reset flow).

---

## 🚀 Local Setup

1. **Clone & install**
   ```bash
   git clone <your-repo-url>
   cd recruitoxide-crm
   npm install
   ```

2. **Database** — create a PostgreSQL database, then either:
   - `npx drizzle-kit push` (recommended — uses `src/db/schema.ts`), **or**
   - run [`sql/schema.sql`](sql/schema.sql) manually (e.g. in the Supabase SQL Editor).

3. **Environment variables** — copy the template and fill in values:
   ```bash
   cp .env.example .env
   ```
   | Variable | Description | Where to find it |
   | --- | --- | --- |
   | `DATABASE_URL` | PostgreSQL connection string | Supabase → Settings → Database → URI |
   | `AUTH_SECRET` | Long random string signing the session cookie | Any random string |
   | `SUPABASE_URL` | Supabase project URL (enables file uploads) | Supabase → Settings → API → Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret key for Storage access | Supabase → Settings → API → `service_role` |

   With the Supabase keys set, photo & document uploads go to private
   `intern-photos` / `intern-documents` Storage buckets (auto-created on first
   upload) and are served through the authenticated `/api/files` route. Without
   them, files fall back to the local `./uploads` folder.

4. **Run**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 → log in with the default credentials.

### Using Supabase as the database

1. Create a project at https://supabase.com.
2. Open **SQL Editor** → paste the contents of `sql/schema.sql` → Run.
3. **Project Settings → Database → Connection string (URI)** → set it as `DATABASE_URL`.
4. RLS can remain disabled for these tables — the app enforces admin-only access at the API layer.
   (File storage is handled by the app's `/uploads` layer, so no Storage buckets are required.)

---

## ☁️ Deploy to Vercel

1. Push the repository to GitHub.
2. Import the repo at https://vercel.com/new.
3. Add environment variables in **Project → Settings → Environment Variables**:
   - `DATABASE_URL` (Supabase Postgres URI — Session pooler or Direct)
   - `AUTH_SECRET`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy. Apply the schema once via `npx drizzle-kit push` (or `sql/schema.sql`).

Photo & document uploads are stored permanently in Supabase Storage
(`intern-photos` / `intern-documents` buckets, created automatically) — nothing
to provision manually.

---

## 📁 Project Structure

```
src/
  app/
    (app)/                 # Protected shell (sidebar layout)
      page.tsx             # Intelligence dashboard
      interns/             # List + filters, create, profile
      settings/            # Password reset
    login/                 # Auth screen
    api/
      auth/                # login / logout / me / change-password
      dashboard/           # Aggregated analytics
      interns/             # CRUD + kpis / evaluations / notes / links / documents
      files/[name]/        # Authenticated file delivery
  components/
    AppShell.tsx           # Sidebar + topbar
    ui.tsx                 # Card, Button, Input, Modal, Toasts, RatingInput…
    charts.tsx             # Recharts wrappers
    profile/               # KPI, evaluation, links/docs/notes sections
  db/
    schema.ts              # Drizzle schema (source of truth)
  lib/
    auth.ts                # Hashing, HMAC sessions, bootstrap admin
    scoreCalculator.ts     # 4-layer weighted scoring engine
    performanceUtils.ts    # Bands, colors, formatting
    certificateGenerator.ts# jsPDF certificate
    uploads.ts             # File storage helpers
    types.ts               # Shared domain types
sql/schema.sql             # Standalone SQL (Supabase-ready)
```

## ✨ Features

- 📊 **Dashboard** — totals, averages, top performer, distribution donut, leads bar chart,
  team competency radar, KPI trend line, extension-recommendation rate
- 👤 **Intern management** — photo upload, dynamic links, notes, resume/offer-letter/CNIC documents
- 🧮 **4-layer weighted scoring** with automatic recomputation & stored summaries
- 🔎 **Advanced filters** — status, score range, grade, extension flag, date range, leads/day range + name/email/phone search
- 📜 **Certificate generator** — branded, downloadable PDF with grade & performance rating
- 🔔 Toast notifications, loading states, form validation, protected routes, full TypeScript
