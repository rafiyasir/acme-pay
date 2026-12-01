# acme-pay

Salary management for ACME's HR manager: manage 10,000 employees across 6 countries and see how the organisation pays people.

## Start here

| Read | Why |
|---|---|
| [Requirements](docs/requirements.md) | Goal, the HR questions answered, scope, and what was left out |
| [Business rules](docs/business-rules.md) | Salary, currency, deductions, statistics |
| [Architecture](docs/architecture.md) | Layers and request flow |
| [Design](docs/design/) | Design system and mockups |
| [Decisions (ADRs)](docs/adr/) | Trade-offs behind each choice |
| [Specs](docs/specs/) | How the work was sliced and built |
| [AI workflow](docs/ai-workflow.md) | How AI was used, and where it was corrected |

## Following the history

Each finished spec is tagged `spec-NN` on its merge commit, so you can browse the project as it stood then or compare two specs. Merged branches are deleted. Their commits stay in `main` (merge commits, never squash) and in the closed pull requests.

## Run it locally

Needs Node 24 (`.nvmrc`) and pnpm 10 (`corepack enable` picks the right version).

1. Create a free Postgres database on [Neon](https://neon.tech) (or use a local Postgres). Neon branches `dev` and `test` keep development and tests apart.
2. In `api/`, copy the variables from `.env.example` into two files (both gitignored):
   - `.env.development`: `DATABASE_URL`, `WEB_ORIGIN`, `PORT`
   - `.env.test`: `TEST_DATABASE_URL` only
   Use the direct connection string with `sslmode=require`.
3. Copy `web/.env.example` to `web/.env.development` (gitignored). The default `VITE_API_URL` points at the local API, and `WEB_ORIGIN` must be `http://localhost:5173`.
4. Install, create the table, fill it with 10,000 employees and start:

```
pnpm install
pnpm migrate
pnpm seed:reset
pnpm dev
```

If the table already has rows, `pnpm seed:reset` stops without changing them (see below).

| Command | What it does |
|---|---|
| `pnpm dev` | API and web app with reload. The API reads `api/.env.development`, the web app `web/.env.development` and runs on port 5173 |
| `pnpm test` | Unit tests of both packages (no network, no database) |
| `pnpm test:integration` | Repository tests against `TEST_DATABASE_URL`; refuses to run without it. They run migrations on that database and **empty the `employees` table**, so never point it at data you want to keep |
| `pnpm lint` | ESLint and Prettier check |
| `pnpm build` / `pnpm start` | Build both packages / run the built API (its variables come from the environment) |
| `pnpm migrate` | Run migrations on the branch in `DATABASE_URL`. Reads `api/.env.development` if it exists; a value set in the shell wins, so `DATABASE_URL=<branch url> pnpm migrate` targets any branch. Run it once per Neon branch |
| `pnpm seed:reset` | Fill the branch in `DATABASE_URL` with the same 10,000 generated employees every time (run `pnpm migrate` first). Reads the URL like `pnpm migrate` does. If the table has rows it changes nothing and asks for `--force`, which **deletes every employee**: check the host it prints and your `DATABASE_URL` before forcing |

The seed data is made up: salaries are illustrative, and part-time and contractor employees are paid like full-time ones, because the salary is gross annual.

Check it works: open `http://localhost:5173/people` to search, filter, sort and export the employees. `http://localhost:5173/status` shows API and database "OK". The API alone answers `GET http://localhost:3000/api/health` with `{ "status": "ok", "db": "ok" }`, and Swagger UI is at `/api/docs`.

## Deploying the API (Render)

Render builds from the repo root so it finds the pnpm workspace:

- Region: Singapore. Build command: `pnpm install --frozen-lockfile && pnpm --filter api build`. This builds on Render without `--prod=false` (tested). If a later build says `tsc` is not found, Render skipped dev dependencies: add `--prod=false` to the install. Start command: `pnpm --filter api start`.
- Build filter: `api/**`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, so web-only changes do not redeploy the API.
- `WEB_ORIGIN` is the bare origin, for example `https://acme-pay.vercel.app`, with no trailing slash (the API refuses to start otherwise).
- Environment variables (set in the dashboard, there is no local production file): `DATABASE_URL` (Neon `main` branch), `WEB_ORIGIN`, `PORT` if Render does not set it.
- **Cold start:** the free tier sleeps after 15 minutes idle and takes about a minute to wake, and Neon also scales to zero. The first request after a pause is slow.

## Deploying the web app (Vercel)

1. Import the repository in Vercel and set **Root Directory** to `web`. The Vite preset fills in the build settings, and Vercel finds the pnpm workspace above it.
2. Set `VITE_API_URL` to the Render address of the API. Vite writes it into the files at build time, so redeploy after changing it. Without it the build succeeds but the page stays blank, with the reason in the browser console.
3. On Render, set `WEB_ORIGIN` to the Vercel production origin. Preview deployments have other addresses, so the API refuses them.
4. Open `/status` on the Vercel address. `web/vercel.json` serves the app for every path, so a reload or a direct link works.

