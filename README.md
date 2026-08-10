# LOOP — AI Customer Feedback Intelligence Platform

**LOOP** is a production-quality, multi-tenant B2B SaaS platform designed to turn scattered customer feedback into a ranked, evidence-backed list of what to do next. Built with Next.js 14, TypeScript, Tailwind CSS, PostgreSQL, and Prisma ORM, it utilizes Anthropic Claude API for classification/analysis and local vector pipelines for semantic search.

---

## Key Features

1. **Multi-Tenant Workspace Isolation:** Strict database row-level isolation using unique `workspaceId` values. A user from Workspace A can never read or mutate records from Workspace B.
2. **Role-Based Access Control (RBAC):** Three distinct roles:
   - `ADMIN`: Full access to data, member management, feedback triage, and report deletion.
   - `ANALYST`: Full access to ingestion (Manual, CSV, Simulation), inbox triage, and report generation. Read-only member views.
   - `VIEWER`: Read-only access. Cannot modify feedback, change triage statuses, or manage workspace settings.
3. **Multi-Channel Ingestion:** Support for Manual Forms, Bulk CSV Ingestion (with validation feedback logs), and simulated feeds (support tickets, NPS surveys, sales calls, app store reviews, community posts).
4. **Claude AI Automatic Classification:** Real-time analysis of new items returning sentiment classifications (POS, NEU, NEG), numerical satisfaction scores (-1.0 to 1.0), and relevant themes. It automatically reuses existing themes in the active workspace to prevent duplication.
5. **Theme Clustering & Trends:** Compares current (last 15 days) and previous (15-30 days ago) period counts to flag rising customer topics, average confidence scores, and sentiment mixes.
6. **Ask LOOP (Retrieval-Grounded Q&A):** Semantic vector queries using Cosine Similarity on `pgvector` to isolate the top 5 relevant reviews, supplying them as a grounded context to Claude. Features a resilient local text-search fallback if `pgvector` is not compiled on the database.
7. **Voice-of-Customer Reports:** Generates executive-ready PDF/Markdown reports summarizing customer sentiment trends, key quotes, and strategic recommendations, grounded in factual calculations.

---

## Technical Stack

- **Framework:** Next.js 14 (App Router)
- **Database:** PostgreSQL (Targeting hosted Neon or Supabase) with `pgvector`
- **ORM:** Prisma Client & CLI (Pinned to stable v6)
- **Auth:** NextAuth.js v4 (Credentials Provider with encrypted JWT sessions)
- **AI Engine:** Anthropic Claude SDK (`claude-3-5-sonnet` for Q&A/reports, `claude-3-haiku` for classifications)
- **Local Embeddings:** `@xenova/transformers` running the `all-MiniLM-L6-v2` model (384 dimensions)
- **Validations:** Zod schema validation on client forms and API route payloads

---

## Setup & Local Installation

### 1. Configure Environment Variables
Create a `.env` file in the root directory by copying the template:
```bash
cp .env.example .env
```
Fill in the credentials:
- `DATABASE_URL`: Your hosted PostgreSQL connection string (Neon or Supabase).
- `NEXTAUTH_SECRET`: A random cryptographic string. You can generate one via:
  ```bash
  openssl rand -base64 32
  ```
- `ANTHROPIC_API_KEY`: Your Anthropic developer console API key.

### 2. Database Migrations & pgvector
Prisma handles database schema synchronizations. Because the schema requires the `pgvector` extension to store vector embeddings, run the migration to initialize the database:
```bash
npx prisma migrate dev --name init
```
*Note: If running on a fresh PostgreSQL instance, Prisma will prompt to create the tables. Our database seeding code runs `CREATE EXTENSION IF NOT EXISTS vector;` automatically. If your database does not support pgvector, our search utilities gracefully fall back to full-text keyword matching to prevent crashes.*

### 3. Generate Prisma Client
```bash
npx prisma generate
```

### 4. Database Seeding
To pre-populate your database with a demo workspace, 3 standard roles, and exactly 120 realistic multi-channel customer feedback entries, run the seed script:
```bash
npx prisma db seed
```

---

## Running the Application

Start the Next.js development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## Demo Credentials

You can sign in with any of these pre-seeded user accounts (Password for all accounts is `Password123`):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@loop.com` | `Password123` |
| **Analyst** | `analyst@loop.com` | `Password123` |
| **Viewer** | `viewer@loop.com` | `Password123` |

---

## Strategic Product Vision
**"LOOP turns scattered customer feedback into a ranked, evidence-backed list of what to do next."**
Use it to identify critical onboarding bugs, discover mobile responsiveness issues, track pricing feedback, and align engineering sprints with the Voice of the Customer.
