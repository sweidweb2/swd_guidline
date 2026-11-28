# swd_guidline

Next.js App Router + Supabase app (SWD Guideline).

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Copy `.env` with your Supabase project URL and keys, then link the CLI:

```bash
npx supabase link --project-ref <YOUR_PROJECT_REF>
```

## Scripts

- `npm run dev` — local Next.js
- `npm run build` / `npm start` — production
- `npm test` — Vitest
- `npm run test:e2e` — Playwright
- `npm run typecheck` — TypeScript
- `npm run check` — lint + typecheck + unit tests
- `npm run db:start` / `db:stop` / `db:status` — local Supabase
- `npm run db:reset` — reset local DB (migrations + seed)
- `npm run db:migrate:local` — apply pending migrations locally
- `npm run db:migrate:remote` — push pending migrations to the linked remote project
- `npm run db:diff` — generate a migration from schema drift
- `npm run db:link` — link CLI to a Supabase project
- `npm run db:types` / `db:types:remote` — generate `types/database.ts`
