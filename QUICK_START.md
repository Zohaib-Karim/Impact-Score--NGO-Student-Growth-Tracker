# ImpactScore - Quick Start

## Prerequisites

- Node.js 18 or newer
- npm
- A secure `JWT_SECRET` of at least 32 characters

## Install

Use npm consistently:

```bash
npm ci
npx prisma generate
```

Do not use `--force` or `--legacy-peer-deps`.

## Configure

Copy the environment example:

```bash
cp .env.example .env.local
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Set `DATABASE_URL`, `JWT_SECRET`, all five `SEED_*_PASSWORD` values, and optionally the Gemini settings:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="<at-least-32-random-characters>"
GOOGLE_GENERATIVE_AI_API_KEY="<optional-api-key>"
GEMINI_MODEL="gemini-3.5-flash-lite"
```

Seed passwords must each contain at least 12 characters.

## Create the database

For a new local SQLite database:

```bash
npx prisma db push
npx prisma db seed
npm run dev
```

Open `http://localhost:3000`.

## Account provisioning

The seed script creates the demo account names. Their passwords come from:

- `SEED_ADMIN_PASSWORD`
- `SEED_TEACHER_PASSWORD`
- `SEED_STUDENT_PASSWORD`
- `SEED_PARENT_PASSWORD`
- `SEED_STUDENT2_PASSWORD`

Public `/api/auth/register` requests allow only `STUDENT` and `PARENT`. Admin-only APIs create staff accounts. In a deployed system, provision the initial admin through a trusted operator or seed process.

## Login example

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@demo.com",
    "password": "<SEED_STUDENT_PASSWORD>"
  }'
```

Use the returned token:

```bash
curl http://localhost:3000/api/students \
  -H "Authorization: Bearer <token>"
```

## Common commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start development |
| `npm run build` | Create production build |
| `npm run start` | Serve production build |
| `npx prisma generate` | Generate Prisma Client |
| `npx prisma db push` | Sync a development SQLite database |
| `npx prisma db seed` | Seed configured accounts and data |
| `npx prisma studio` | Inspect SQLite data |
| `npx tsc --noEmit` | Run TypeScript checking |
| `npm run test:api` | Run API role/integration tests |

## Database reset

Resetting deletes local database data. Do not run it against a database containing data you need.

```bash
npx prisma migrate reset
npx prisma db seed
```
