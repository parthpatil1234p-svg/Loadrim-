# Loadrim

**Daily Load ki Aakhri Seema** — a hard capacity gate and burnout guardrail.

Most task managers let you stack 15 hours of work into an 8-hour day and flash a red badge you can ignore. Loadrim calculates your realistic capacity (`Available Hours * Focus Factor`), rejects over-stacking at the API and UI boundary, and forces one explicit trade-off before committing.

## Core Mechanics

- **Hard Capacity Rim:** Default setup gives `4.0h * 0.70 = 168m` (`2h 48m`) of safe daily capacity, adjustable in **Rim Settings**.
- **Forced Trade-Off Gate (`HTTP 409` on breach):** Adding work past the rim blocks raw stacking and requires one of three 1-tap choices:
  1. **Defer** the lowest-priority pending task (`P3` -> `P2` -> `P1`) to tomorrow.
  2. **Micro-Split** the task into a `25m` kickoff step today and push the remainder to tomorrow.
  3. **Push** the entire task to tomorrow.
- **Underestimation Bias Calibration:** Tracks estimated vs. actual completion minutes per category (`coding`, `study`, `deep_work`, `admin`) and applies an exponential moving-average multiplier (`1.0x`–`2.5x`) once `5+` tasks are logged.
- **Burnout Guard (`-20%` Throttle):** Three consecutive task overruns or two consecutive late-night logging days (`23:00`–`05:00`) automatically reduce daily capacity by `20%` until reset.

## Local Quickstart

Requirements: Node.js 20+ (verified on Node `v24.19.0`) and npm.

```powershell
# 1. Install packages & initialize SQLite database
npm install
copy .env.example .env
npx prisma db push

# 2. Start development server
npm run dev
```

Open `http://localhost:3000`.

## Verification Commands

```powershell
npm run lint          # ESLint check
npx tsc --noEmit      # TypeScript strict check
npm test              # Vitest unit tests (26 tests)
npm run build         # Production Next.js Turbopack build
npm run test:e2e      # Playwright E2E suite (runs production build on port 3105)
```

## API Surface (`/api/v1`)

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/v1/health` | `GET` | Runtime + SQLite database connectivity probe |
| `/api/v1/capacity` | `GET` | Daily rim capacity, remaining minutes, burnout & calibration state |
| `/api/v1/capacity/settings` | `PATCH` | Update `availableHours` and `focusFactor` |
| `/api/v1/capacity/reset-guard` | `POST` | Clear the `-20%` burnout throttle after recovery |
| `/api/v1/tasks` | `GET`, `POST` | List daily tasks or create with server-side `409` rim gate |
| `/api/v1/tasks/check` | `POST` | Pre-flight dry-run returning `tradeoffOptions` on breach |
| `/api/v1/tasks/[id]` | `PATCH`, `DELETE` | Switch active focus task or remove a task |
| `/api/v1/tasks/[id]/complete` | `POST` | Log `actualMinutes`, update calibration, evaluate burnout guard |
| `/api/v1/tradeoff/resolve` | `POST` | Atomically execute `DEFER`, `MICRO_SPLIT`, or `PUSH_DEADLINE` |

## Deployment Notes

- **Node / Docker / Render (`render.yaml`, `Dockerfile`):** Ready out of the box with `GET /api/v1/health` and `npx prisma db push --skip-generate && npm run start`. For multi-instance cloud hosting, swap `provider = "sqlite"` in `prisma/schema.prisma` to `postgresql` (e.g., Supabase or Neon) and set `DATABASE_URL`.
- **Cloudflare Workers / Pages:** `public/_headers` is included for edge security headers. Because this local build uses Node.js Prisma + file-based SQLite (`dev.db`), deploying to Cloudflare Workers requires migrating persistence from local SQLite to **Cloudflare D1** (`@prisma/adapter-d1`) with OpenNext/vinext.
