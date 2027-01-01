# ImpactScore Documentation Index

## Start here

1. [README.md](README.md) - Project overview and setup
2. [QUICK_START.md](QUICK_START.md) - Local installation and database setup
3. [BACKEND_README.md](BACKEND_README.md) - Backend architecture and security

## References

- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) - API routes and role scopes
- [BACKEND_SUMMARY.md](BACKEND_SUMMARY.md) - Implementation summary
- [COMPLETION_REPORT.md](COMPLETION_REPORT.md) - Verification status and known limitations

## Development commands

```bash
npm ci
npx prisma generate
npx prisma db push
npx prisma db seed
npm run dev
```

Before running, copy `.env.example` to `.env.local` and configure `JWT_SECRET`, `DATABASE_URL`, and the seed password variables.

## Verification commands

```bash
npx prisma validate
npx tsc --noEmit
npm run build
npm run test:api
```

`npm run test:api` needs a running application and matching seeded test database.
