# ImpactScore

### NGO Student Growth Tracker

ImpactScore helps education teams support each learner with a clearer view of progress. Teachers can track attendance, award XP and badges, set goals, and share schedules and learning materials. Students and parents get dashboards tailored to their role.

[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![License](https://img.shields.io/badge/license-MIT-2E7D32.svg)](LICENSE)

**Repository:** [Zohaib-Karim/Impact-Score--NGO-Student-Growth-Tracker](https://github.com/Zohaib-Karim/Impact-Score--NGO-Student-Growth-Tracker)

## What it includes

- **Role based dashboards** for admins, teachers, students, and parents
- **Student growth tracking** with XP, levels, goals, badges, behavior, and attendance
- **Class management** for schedules, live classes, and study materials
- **Multilingual interface** with English, Hindi, Tamil, Telugu, and Bengali
- **AI Study Buddy** for student learning support
- **SQLite and Prisma** for local data storage and schema management

## Screens and roles

| Role | Main activities |
| --- | --- |
| Admin | Oversee the learning center and its users |
| Teacher | Manage students, award XP and badges, set goals, and organize classes |
| Student | See progress, goals, schedule, and shared resources |
| Parent | Follow a learner's progress and performance |

## Run locally

### Requirements

- Node.js 18 or newer
- npm

### 1. Clone and install

```bash
git clone https://github.com/Zohaib-Karim/Impact-Score--NGO-Student-Growth-Tracker.git
cd Impact-Score--NGO-Student-Growth-Tracker
npm install
```

### 2. Configure environment

Create `.env.local` from the example file:

```bash
cp .env.example .env.local
```

On Windows PowerShell, use `Copy-Item .env.example .env.local`.

The example config uses a local SQLite database. Set a private, strong `JWT_SECRET` before running the app. Add `GOOGLE_GENERATIVE_AI_API_KEY` to enable the AI Study Buddy. Keep real credentials in `.env.local`; it is excluded from Git.

### 3. Prepare the database

```bash
npx prisma generate
npx prisma migrate dev
```

To load sample users and learning data, run:

```bash
npx prisma db seed
```

### 4. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo accounts

These accounts are available after running the seed script. Each uses the password `password`.

| Role | Email |
| --- | --- |
| Admin | `admin@demo.com` |
| Teacher | `teacher@demo.com` |
| Student | `student@demo.com` |
| Parent | `parent@demo.com` |

Use demo credentials only for local development. Change or remove them before deploying a real service.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build the production app |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npx prisma studio` | Browse local database records |
| `npx prisma migrate dev` | Apply development migrations |

## Project layout

```text
app/          Next.js pages and API routes
components/   Shared interface components
context/      React context providers
hooks/        Reusable React hooks
lib/          Database, auth, API, and utility code
prisma/       Schema, migrations, and seed data
public/       Static assets and translations
styles/       Shared styles
```

## Built with

Next.js App Router, React, TypeScript, Tailwind CSS, Prisma, SQLite, Radix UI, and Lucide icons.

## Contributing

Issues and pull requests are welcome in [this repository](https://github.com/Zohaib-Karim/Impact-Score--NGO-Student-Growth-Tracker). Please describe the change clearly and include steps to reproduce any reported bug.

## License

This project is identified as MIT licensed. See [LICENSE](LICENSE) for the license text.

---

Made for education and student growth.
