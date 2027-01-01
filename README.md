<div align="center">

# ImpactScore 🌱

### Helping NGOs make every student's progress visible.

An approachable growth tracker for students, parents, teachers, and the teams supporting them.

[![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-149eca?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2d3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![SQLite](https://img.shields.io/badge/Database-SQLite-003b57?logo=sqlite&logoColor=white)](https://sqlite.org/)

[Get started](#-quick-start) · [Explore features](#-what-you-can-do) · [API reference](API_DOCUMENTATION.md)

</div>

---

## 🎯 What you can do

ImpactScore brings student progress and classroom activities together:

| 📈 Track growth | 🏆 Celebrate progress | 🏫 Coordinate learning |
| --- | --- | --- |
| XP, levels, goals, attendance, and progress | Badges, achievements, and recent activity | Schedules, live classes, and study materials |

### One workspace, four perspectives

| Role | Dashboard |
| --- | --- |
| **Admin** | Center-level overview, students, teachers, and analytics |
| **Teacher** | Assigned students, XP and badges, goals, and schedules |
| **Student** | Personal progress, goals, badges, and learning activities |
| **Parent** | Progress and activity for linked children |

Also included: English, Hindi, Tamil, Telugu, and Bengali interface translations, plus an optional Gemini-powered AI Study Buddy.

## 🧭 How it fits together

```mermaid
flowchart LR
  People["Admin · Teacher · Student · Parent"] --> UI["Next.js dashboards"]
  UI --> Client["Shared API client"]
  Client --> Auth["JWT middleware + role checks"]
  Auth --> Routes["Validated, scoped API routes"]
  Routes --> Prisma["Prisma"]
  Prisma --> DB[("SQLite")]
  Routes -. "AI chat (optional)" .-> Gemini["Gemini API"]
```

## 🚀 Quick start

### Requirements

- Node.js 18 or newer
- npm

### 1. Install and configure

```bash
npm ci
cp .env.example .env.local
```

In Windows PowerShell, copy the environment template with:

```powershell
Copy-Item .env.example .env.local
```

Edit `.env.local` before seeding. Use a private `JWT_SECRET` of at least 32 characters and set each distinct seed password to at least 12 characters:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="<at-least-32-random-characters>"
NEXT_PUBLIC_API_URL="http://localhost:3000"

SEED_ADMIN_PASSWORD="<unique-local-password>"
SEED_TEACHER_PASSWORD="<unique-local-password>"
SEED_STUDENT_PASSWORD="<unique-local-password>"
SEED_PARENT_PASSWORD="<unique-local-password>"
SEED_STUDENT2_PASSWORD="<unique-local-password>"

# Optional: configure Gemini to enable provider-generated replies.
GOOGLE_GENERATIVE_AI_API_KEY="<google-ai-api-key>"
GEMINI_MODEL="gemini-3.5-flash-lite"
```

Keep `.env.local` and local database files private; do not commit them.

### 2. Create and seed the database

```bash
npx prisma generate
npx prisma db push
npx prisma db seed
```

The seed creates demo users, teacher/student/parent relationships, and sample learning data. It reads the five passwords from the environment; it does not use a shared default password.

### 3. Start the app

```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)**, then sign in with a seeded account's email and its configured seed password. Select the same role in the login form.

## 🔐 Accounts and access

The seed creates these local demo accounts:

| Role | Email | Password source |
| --- | --- | --- |
| Admin | `admin@demo.com` | `SEED_ADMIN_PASSWORD` |
| Teacher | `teacher@demo.com` | `SEED_TEACHER_PASSWORD` |
| Student | `student@demo.com` | `SEED_STUDENT_PASSWORD` |
| Student | `student2@demo.com` | `SEED_STUDENT2_PASSWORD` |
| Parent | `parent@demo.com` | `SEED_PARENT_PASSWORD` |

Public registration is limited to students and parents. Create staff accounts through the protected admin endpoints or a trusted operator/seed process. Users must sign in with the role matching their account; dashboards enforce role and data ownership.

Protected API calls use a JWT Bearer token:

```http
Authorization: Bearer <jwt>
```

## 🧪 Checks

Run type checking and a production build:

```bash
npx tsc --noEmit
npm run build
```

The API integration test exercises login, all four role scopes, denied access, registration restrictions, and AI fallback/rate limiting. Start the app with a seeded test database first, then run:

```bash
npm run test:api
```

The test process needs `API_TEST_BASE_URL` (defaults to `http://localhost:3000`) and the matching `SEED_*_PASSWORD` variables in its environment. Note that Next.js loads `.env.local` for the app, but the standalone Node test runner does not load it automatically.

> **Linting:** `npm run lint` is not currently available because ESLint is not installed in this repository.

## 📚 More documentation

| Guide | What it's for |
| --- | --- |
| [Quick start](QUICK_START.md) | Local setup and common commands |
| [API documentation](API_DOCUMENTATION.md) | Routes, request formats, and access scopes |
| [Backend overview](BACKEND_README.md) | Backend architecture and security |
| [Backend summary](BACKEND_SUMMARY.md) | Persistence and role-scope overview |
| [Documentation index](BACKEND_INDEX.md) | Browse the project guides |
| [Completion report](COMPLETION_REPORT.md) | Verification and known limitations |

## 🧱 Project layout

```text
app/          Next.js pages and API routes
components/   Shared React interface
context/      App-wide UI context
lib/          API client, authentication, validation, Prisma access
prisma/       Database schema and seed script
tests/        API integration tests
public/       Static assets and translations
```

<div align="center">

**Built for learning, growth, and the people who make both possible.** 💚

</div>
