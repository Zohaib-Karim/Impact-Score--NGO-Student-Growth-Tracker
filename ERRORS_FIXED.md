# ImpactScore - Troubleshooting and Resolved Issues

This document records resolved project issues and safe remediation steps. It should not be treated as a claim that every runtime environment has been tested.

## Dependency installation

Use npm and a clean lockfile state:

```bash
npm ci
npx prisma generate
```

Do not use `--force` or `--legacy-peer-deps`; both are dependency conflict workarounds, not permanent fixes.

## Missing JWT secret

Protected API routes return a server authentication error when `JWT_SECRET` is missing or shorter than 32 characters.

Set a private value in `.env.local`:

```env
JWT_SECRET="<at-least-32-random-characters>"
```

## Public registration

Public registration accepts only `STUDENT` and `PARENT`. `ADMIN`, `TEACHER`, and unknown roles are rejected.

Student registration requires an existing teacher in the selected center. Parent registration creates a parent profile.

Staff accounts must be provisioned through protected admin APIs or a trusted seed/operator process.

## Demo passwords

The seed script requires:

- `SEED_ADMIN_PASSWORD`
- `SEED_TEACHER_PASSWORD`
- `SEED_STUDENT_PASSWORD`
- `SEED_PARENT_PASSWORD`
- `SEED_STUDENT2_PASSWORD`

Each password must contain at least 12 characters. The old fixed demo password is not used.

## Database setup

For a new local SQLite database:

```bash
npx prisma db push
npx prisma db seed
```

To inspect or regenerate Prisma:

```bash
npx prisma studio
npx prisma generate
npx prisma validate
```

Resetting the database deletes local data:

```bash
npx prisma migrate reset
```

Only run reset commands after confirming that existing data is not needed.

## API authorization

Protected routes require:

```text
Authorization: Bearer <jwt>
```

A missing or invalid token returns `401`. A valid token for the wrong role or scope returns `403`.

Role and ownership checks use the authenticated account. Supplying another `studentId`, `teacherId`, or `parentId` does not grant access.

## Gemini chat

Set:

```env
GOOGLE_GENERATIVE_AI_API_KEY="<api-key>"
GEMINI_MODEL="gemini-3.5-flash-lite"
```

If the key or model is unavailable, the route returns an explicitly labeled fallback reply. The chat limit is 10 student messages per minute and 2,000 characters per message.

## Verification

```bash
npx tsc --noEmit
npm run build
npm run test:api
```

API tests require a running server and seeded test database.

## ESLint

`npm run lint` is not currently usable because the repository has no ESLint dependency configured. It should remain unreported as passing until ESLint is added and the script is validated.
