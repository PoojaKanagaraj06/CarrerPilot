# CareerPilot — Smart Placement & Internship Intelligence Platform

> **Prepare Smarter. Apply Strategically. Improve Continuously.**

CareerPilot is a production-quality, multi-role, multi-tenant MERN SaaS platform designed to unify preparation tracking, job discovery, application lifecycle management, interview analysis, hybrid AI guidance, placement readiness analytics, and campus recruitment coordination.

---

## Architecture Overview

- **Frontend (`client/`)**: React 18, Vite, Tailwind CSS, React Router v7, TanStack Query, Axios, Recharts, Lucide React.
- **Backend (`server/`)**: Node.js, Express.js, Mongoose ODM (MongoDB Atlas + automatic `mongodb-memory-server` dev/test fallback when `MONGO_URI` is unset), Zod validation, JWT + HTTP-only cookie authentication, `bcryptjs` hashing, `helmet`, `cors`, and `express-rate-limit`.
- **Hybrid AI Intelligence Engine**:
  - **Layer 1 (Rule-Based Engine)**: Configurable weighted weakness scoring across practice accuracy, confidence, interview failures, and recency, plus evidence-gated Placement Readiness Scoring.
  - **Layer 2 (Google Gemini API + Fallback)**: Structured JSON endpoints validated via Zod with automatic deterministic rule-based fallback whenever `GEMINI_API_KEY` is omitted.
- **Multi-Tenant Isolation**: Institution-scoped records enforce `institutionId` boundaries across controllers, middleware (`protect`, `authorize`, `requireInstitutionScope`), and Mongoose queries.
- **DevOps & Deployment**: Multi-stage Dockerfiles (`server/Dockerfile`, `client/Dockerfile`), `docker-compose.yml`, GitHub Actions CI (`.github/workflows/ci.yml`), and AWS EC2 + Atlas + S3 deployment guide (`docs/AWS_DEPLOYMENT.md`).

---

## Implemented Modules (Phases 1–6)

1. **Authentication, Roles & Multi-Institution Architecture**
   - Roles: `STUDENT`, `PLACEMENT_OFFICER`, `INSTITUTION_ADMIN`.
   - Independent student signup, invite-code onboarding, institution admin provisioning, placement officer management, password hashing, JWT auth, forgot/reset password flow, and `AuditLog` tracking.
2. **Student Dashboard & Kanban Application Tracker**
   - Live dashboard widgets, daily recommendation card, weekly prep chart, application follow-ups, campus drive deadlines, and interview summaries.
   - India-region remote engineering feed sync remains available through the backend API; Job Discovery is not exposed in the student UI.
   - 10-column Kanban board for placement-based, manual, and external-link applications with drag-and-drop, interview rounds, follow-up reminders, rejection/offer tracking, and conversion analytics.
3. **Skill Preparation Tracker & Interview Journal**
   - 8 skill categories + custom skills with **independent** preparation % (0–100) and confidence score (1–5), accuracy calculation, Radar & Weekly charts, confidence gap detection, and practice session logs.
   - Application-linked Interview Journal with searchable questions, communication/confidence ratings, and repeated weakness detection.
4. **Hybrid AI Engine & Placement Readiness Analytics**
   - Readiness score across Technical, Coding, Aptitude, Communication, and Interview dimensions with explicit methodology and insufficient-data onboarding guard.
   - Study plan generator, interview feedback analyzer, skill gap explainer, mock interview question generator, revision suggestions, and resume-vs-JD keyword matcher.
5. **Placement Officer Portal & Campus Recruitment Drives**
   - Tenant-isolated student search/filtering, drive creation/editing/archiving, automated CGPA/backlog/department/batch eligibility validation, registration management, department & company placement analytics, and consent-aware skill-gap reports.
6. **In-App Notifications, Tests & Deployment Readiness**
   - Dynamic notification generator respecting student preferences (follow-ups, interviews, assessments, drive deadlines, saved job deadlines, prep reminders).
   - Vitest + Supertest integration test suites, Dockerfiles, Docker Compose, GitHub Actions CI, and AWS deployment docs.

---

## Local Setup & Running

### 1. Environment Variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Set `MONGO_URI` in `server/.env` to connect to MongoDB Atlas (or leave empty with `ALLOW_IN_MEMORY_DB=true` for local in-memory dev). Job discovery uses the Jobicy public API's India geography filter and requires outbound internet access from the server; no API key or feed configuration is needed. The public feed contains remote roles eligible for the India region, which may be labeled APAC in the original posting. New postings can appear in the provider feed with up to a three-hour delay, so refresh is frequent but not instant.

### 2. Install & Seed (Optional Demo Data)

```bash
cd server && npm install
npm run seed   # Optional: populates demo accounts, skills, application history, and drives
cd ../client && npm install
```

### 3. Run Locally

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd server && npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd client && npm run dev
```

### 4. Development Demo Credentials (when seeded via `npm run seed`)

Password for all seeded demo accounts: `CareerPilot@123`

| Role | Email | Notes |
| --- | --- | --- |
| Institution Admin | `admin@techvista.edu` | TechVista Institute (`TVIT`, invite code `TVIT-DEMO26`) |
| Placement Officer | `officer@techvista.edu` | Scoped to `TVIT` |
| Campus Student | `ananya.student@techvista.edu` | Linked to `TVIT` with sample prep/app/interview data |
| Independent Student | `vikram.indie@example.com` | Unlinked; can test joining via `TVIT-DEMO26` |

---

## Running Tests & Production Build

```bash
# Backend integration tests (Phases 1–6)
cd server && npm test

# Frontend production build
cd client && npm run build
```

## Docker & AWS Deployment

Run the full production stack with Docker Compose:

```bash
docker compose up -d --build
```

See [docs/AWS_DEPLOYMENT.md](docs/AWS_DEPLOYMENT.md) for EC2, MongoDB Atlas, S3, and TLS setup.

## Vercel Deployment

Deploy the frontend and API as **two Vercel projects** from this repository:

1. Import the repository for the frontend project and set **Root Directory** to `client`. Vercel should detect Vite; use `npm run build` and `dist` if prompted.
2. Import the repository again for the API project and set **Root Directory** to `server`. The backend's `vercel.json` routes API requests to the Express app exported from `src/app.js`.
3. Add these environment variables to the API project's Production environment (and Preview if you use preview deployments):
   - `NODE_ENV=production`
   - `MONGO_URI` — MongoDB Atlas connection string. Add the Vercel deployment's outbound network access as required by your Atlas network access rules.
   - `JWT_SECRET` — a long, unique random secret; do not use the example or development value.
   - `CLIENT_URL` — the exact deployed frontend origin, such as `https://your-frontend.vercel.app` (no trailing slash).
   - `COOKIE_SECURE=true` — required for HTTPS cookie authentication. This defaults to true in production if omitted.
4. Deploy the API first and copy its deployment origin. In the frontend project's Production environment, set `VITE_API_URL` to `<API deployment origin>/api`, for example `https://your-api.vercel.app/api`.
5. Redeploy the frontend after setting `VITE_API_URL`. Vite reads this variable at build time.
6. Verify `https://your-api.vercel.app/api/health`, then open the frontend and test sign-in.

Do not set `ALLOW_IN_MEMORY_DB=true` in production: Vercel function instances are temporary and do not provide persistent storage. The API fails clearly at startup if `MONGO_URI` or `JWT_SECRET` is missing. For preview frontend URLs, configure the API project's Preview `CLIENT_URL` to the matching frontend origin.
