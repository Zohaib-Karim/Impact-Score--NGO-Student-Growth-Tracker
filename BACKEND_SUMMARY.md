# ImpactScore Backend Summary

## Architecture

- Next.js 14 App Router
- React and TypeScript frontend
- Prisma ORM
- SQLite development database
- JWT authentication
- Zod request validation
- bcrypt password hashing

## Authentication and authorization

`middleware.ts` requires a Bearer JWT for all `/api/*` routes except login and register. It rejects missing or short `JWT_SECRET` values and applies route role policies.

Route handlers resolve the database-backed principal and enforce ownership scopes. Public registration accepts only student and parent roles. Teacher and parent staff accounts require an authorized staff provisioning process.

## Persistence

The active application uses Prisma for users, role profiles, schedules, goals, XP, badges, attendance, learning materials, live classes, analytics, and chat history. Data is stored under the configured SQLite `DATABASE_URL`.

`prisma/seed.js` creates the five demo account profiles and requires environment-provided passwords. It does not contain plaintext credentials.

## Role scopes

| Role | Data scope |
| --- | --- |
| Admin | Organization-center data required by the admin UI |
| Teacher | Assigned students and owned classes/resources |
| Student | Own profile, goals, badges, XP, and learning resources |
| Parent | Linked children's profile and progress |

## Frontend integration

`lib/api-client.ts` provides the shared fetch wrapper. It adds the Bearer token, normalizes API errors, and handles 401/403 authentication outcomes.

## AI chat

The AI route uses `GEMINI_MODEL`, performs prompt-injection guardrails, caps message size, and rate-limits database-backed student activity. Gemini failures produce explicitly labeled fallback replies.

## Verification

Verified for the implementation:

- `npm ci`
- Prisma generate
- `npx prisma validate`
- `npx tsc --noEmit`
- `npm run build`
- `npm run test:api` against a disposable SQLite database

The API integration suite covers login, all four role flows, 401/403 denials, password-hash omission, registration restrictions, and AI fallback/rate limiting.

No live Gemini key or existing production database was available during verification.
