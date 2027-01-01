# ImpactScore Backend

## Overview

The backend uses Next.js 14 App Router API routes, Prisma, SQLite, Zod, bcrypt, and JWT. API authentication is handled globally by middleware and route-level principal/ownership checks.

## Setup

```bash
npm ci
cp .env.example .env.local
npx prisma generate
npx prisma db push
npx prisma db seed
npm run dev
```

Set `JWT_SECRET` to a random string of at least 32 characters. Set five distinct seed passwords with at least 12 characters each. Never commit `.env.local` or database files.

## Security model

- Login and public registration are the only public authentication routes.
- Public registration accepts only `STUDENT` and `PARENT`.
- Staff accounts are created through protected admin APIs or a trusted seed/operator process.
- Every protected route requires a valid Bearer JWT.
- IDs and roles for authorization come from the authenticated principal.
- Route data is limited to:
  - the student's own record
  - a parent's linked children
  - a teacher's assigned students
  - an admin center
- Request bodies are validated with Zod.
- Password hashes are excluded from API responses.

## Data flow

```text
UI -> lib/api-client.ts -> API route -> auth/validation -> Prisma -> SQLite
```

The application should not use `lib/db.ts` for active API data. The repository still retains legacy files until an explicit deletion approval is provided.

## Main models

- `User`, `Student`, `Teacher`, `Parent`, and `Admin`
- `Goal`, `Badge`, and `XPTransaction`
- `Schedule` and `ScheduleStudent`
- `LiveClass` and `LiveClassStudent`
- `StudyMaterial` and `StudyMaterialStudent`
- `Attendance`
- `ChatMessage`

## API areas

- Authentication: `/api/auth/login`, `/api/auth/register`
- Students, teachers, and parents
- Goals, XP, badges, and attendance
- Schedules and live classes
- Study materials
- Analytics
- AI chat

See [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for the route reference.

## AI chat

Set `GOOGLE_GENERATIVE_AI_API_KEY` and `GEMINI_MODEL` to enable Gemini responses. The route:

- Allows 10 user messages per student per minute
- Limits messages to 2,000 characters
- Uses the configured Gemini model
- Stores provider and fallback replies in chat history
- Labels fallback replies with `isFallback`
- Logs only an error name rather than message content or provider details
