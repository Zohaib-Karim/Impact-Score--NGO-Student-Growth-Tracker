# Impact Score

ImpactScore is an NGO student growth tracker built with Next.js 14 App Router, React, TypeScript, Prisma, and SQLite.

[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)

## Features

- Role-scoped dashboards for `ADMIN`, `TEACHER`, `STUDENT`, and `PARENT`
- Student XP, levels, badges, goals, attendance, schedules, and study materials
- JWT authentication with Bearer tokens
- Prisma/SQLite persistence
- Public registration limited to students and parents
- Gemini-powered AI Study Buddy with fallback replies and rate limiting
- Loading, empty, and error states in role dashboards

## Requirements

- Node.js 18 or newer
- npm
- A strong `JWT_SECRET`

## Local setup

```bash
npm ci
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Update `.env.local` with real values. `.env.local` and database files must not be committed.

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace-with-a-random-secret-of-at-least-32-characters"
NEXT_PUBLIC_API_URL="http://localhost:3000"
GOOGLE_GENERATIVE_AI_API_KEY="optional-google-ai-key"
GEMINI_MODEL="gemini-3.5-flash-lite"

SEED_ADMIN_PASSWORD="distinct-admin-password-12-plus"
SEED_TEACHER_PASSWORD="distinct-teacher-password-12-plus"
SEED_STUDENT_PASSWORD="distinct-student-password-12-plus"
SEED_PARENT_PASSWORD="distinct-parent-password-12-plus"
SEED_STUDENT2_PASSWORD="distinct-second-student-password-12-plus"
```

Prepare the database:

```bash
npx prisma generate
npx prisma db push
npx prisma db seed
npm run dev
```

Open `http://localhost:3000`.

## Demo and staff accounts

The seed script creates:

- `admin@demo.com`
- `teacher@demo.com`
- `student@demo.com`
- `student2@demo.com`
- `parent@demo.com`

Passwords are read only from the `SEED_*_PASSWORD` variables and must contain at least 12 characters. They are never stored in the documentation or source. Remove or replace seed accounts before production use.

Public registration creates only `STUDENT` and `PARENT` accounts. Staff accounts must be created through the protected admin endpoints or by a trusted operator/seed process.

## Authentication

Protected API routes require:

```text
Authorization: Bearer <jwt>
```

The shared frontend API client stores the login token and clears it on logout or authentication failures. API authorization is enforced by the role-aware middleware and route-level ownership checks.

## Verification

```bash
npm ci
npx prisma generate
npx tsc --noEmit
npm run build
npm run test:api
```

`npm run test:api` requires the application server to be running with a seeded test database and the matching seed password variables. The repository test suite checks login, all four role scopes, 401/403 denials, public registration restrictions, and AI fallback/rate limiting.

The project does not currently include a working ESLint dependency; `npm run lint` is not available until ESLint is added and configured.

## API and documentation

- [API documentation](API_DOCUMENTATION.md)
- [Quick start](QUICK_START.md)
- [Backend overview](BACKEND_README.md)
- [Backend summary](BACKEND_SUMMARY.md)
- [Backend index](BACKEND_INDEX.md)
- [Completion report](COMPLETION_REPORT.md)

## Project layout

```text
app/          Next.js pages and API routes
components/   React components
lib/          Authentication, API client, validation, and Prisma access
prisma/       Prisma schema and seed script
tests/        API integration tests
public/       Static assets
```
