# LendLoop — Neighborhood Tool-Lending Board

> **Borrow what you need. Lend what you don't.**

LendLoop is a full-stack neighborhood tool-lending board with automated workflows. Neighbors list tools they are willing to lend, request to borrow from each other, and receive automated notifications and overdue reminders handled by **n8n**.

Built as a take-home assignment for the **Full-Stack Developer** role at **Fluence International, Inc.**

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Local Setup](#local-setup)
- [Environment Variables](#environment-variables)
- [RBAC & Security](#rbac--security)
- [n8n Automation](#n8n-automation)
- [Data Minimization](#data-minimization)
- [Production Notes](#production-notes)
- [Project Structure](#project-structure)
- [Testing](#testing)
- [Screenshots](#screenshots)

---

## Tech Stack

| Layer      | Technology                                    | Purpose                                      |
| ---------- | --------------------------------------------- | -------------------------------------------- |
| Frontend   | Next.js 16 (App Router), React 19, TypeScript | UI, routing                                  |
| Styling    | Tailwind CSS v4                               | Responsive, minimal layout                   |
| Auth       | Clerk (Core 3)                                | Authentication, JWT                          |
| Backend    | Convex                                        | Database, mutations, queries, HTTP endpoints |
| Automation | n8n (self-hosted via Docker)                  | Notifications, overdue reminders             |
| Runtime    | Node.js ≥ 18.17                               | Local dev                                    |

---

## Architecture

```
┌─────────────┐      JWT       ┌─────────────┐
│   Browser   │ ─────────────► │    Clerk    │
│  (Next.js)  │                │  (Auth)     │
└──────┬──────┘                └─────────────┘
       │                              │
       │ useQuery / useMutation       │ JWT verified
       ▼                              ▼
┌─────────────────────────────────────────────┐
│              Convex (Backend)               │
│  schema: users, tools, borrowRequests,      │
│          automationLogs, idempotencyKeys    │
│  guards: requireAuth → requireUser →        │
│          requireAdmin / ownership checks    │
│  http:   HMAC-verified endpoints            │
└──────┬──────────────────────┬───────────────┘
       │ HMAC-signed POST     │ HMAC-signed GET
       ▼                      ▲
┌─────────────────────────────────────────────┐
│                  n8n                        │
│  - request-notification (webhook)           │
│  - overdue-reminders (schedule daily)       │
│  - error-handler (error trigger)            │
└─────────────────────────────────────────────┘
```

**Flow:**

1. User signs in via Clerk → JWT token.
2. Convex verifies JWT via `convex/auth.config.ts` → `ctx.auth.getUserIdentity()`.
3. Every mutation/query calls a guard (`requireUser`, `requireToolOwnerOrAdmin`, `requireAdmin`).
4. On request create/status change → Convex POSTs an HMAC-signed payload to n8n.
5. n8n verifies HMAC → sends notification.
6. Daily: n8n GETs overdue loans (HMAC-signed) → sends reminders → POSTs back with an idempotency key.

---

## Local Setup

### Prerequisites

- **Node.js** ≥ 18.17 (20 recommended)
- **Docker Desktop** (for n8n)
- **Clerk** account (free tier)
- **Convex** account (free tier) — or run locally

### 1. Clone & install

```bash
git clone https://github.com/<your-username>/lendloop.git
cd lendloop
npm install
```

### 2. Start Convex (Terminal 1)

```bash
npx convex dev
```

- First run: choose **"Start without an account (run Convex locally)"** or log in.
- This generates `convex/_generated/` and writes `NEXT_PUBLIC_CONVEX_URL` to `.env.local`.
- **Keep this terminal running.**

### 3. Configure Clerk

1. Create an app at https://dashboard.clerk.com.
2. Copy **Publishable Key** + **Secret Key** → `.env.local`.
3. **JWT Templates** → **New template** → **Convex** → name it `convex`.
   - Add claim: `"aud": "convex"`.
4. **Integrations** → **Convex** → Activate.
5. Copy **Frontend API URL** → set in Convex env:

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
```

### 4. Start n8n (Terminal 2)

```bash
docker compose up -d
```

- n8n dashboard: http://localhost:5678
- Import workflows from `n8n/*.json`.
- Set credentials (HMAC secrets) in n8n credentials UI.

### 5. Start Next.js (Terminal 3)

```bash
npm run dev
```

Open http://localhost:3000.

### 6. Bootstrap first admin (dev only)

1. Sign in with your account.
2. Open Convex Dashboard: `npx convex dashboard`.
3. Data → `users` → find your user → change `role` from `"user"` to `"admin"`.

---

## Environment Variables

### `.env.local` (Next.js + Convex client)

```env
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
NEXT_PUBLIC_CLERK_FRONTEND_API=https://your-app.clerk.accounts.dev
CLERK_FRONTEND_API_URL=https://your-app.clerk.accounts.dev

# Convex (auto-generated by npx convex dev)
NEXT_PUBLIC_CONVEX_URL=https://your-project.convex.cloud

# n8n integration
N8N_WEBHOOK_URL=http://localhost:5678/webhook/lendloop-request
N8N_HMAC_SECRET=dev-hmac-secret-change-me-in-prod
CONVEX_HMAC_SECRET=dev-convex-hmac-change-me-in-prod
```

### Convex environment (backend)

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
npx convex env set N8N_WEBHOOK_URL http://localhost:5678/webhook/lendloop-request
npx convex env set N8N_HMAC_SECRET dev-hmac-secret-change-me-in-prod
npx convex env set CONVEX_HMAC_SECRET dev-convex-hmac-change-me-in-prod
```

### n8n environment (`docker-compose.yml`)

Set `N8N_HMAC_SECRET` and `CONVEX_HMAC_SECRET` as **n8n environment variables** (never in workflow JSON).

---

## RBAC & Security

### Roles

| Role    | Permissions                                                                                                       |
| ------- | ----------------------------------------------------------------------------------------------------------------- |
| `user`  | Create/edit/delete **own** listings; request to borrow; approve/decline/return **own** incoming requests          |
| `admin` | Everything a user can do, plus: remove **any** listing, view **all** loans, mark any lender as **Trusted Lender** |

### Enforcement (server-side, not UI)

All authorization is enforced in **Convex functions** via `convex/guards.ts`:

```ts
// Three layers, always in this order:
requireAuth(ctx); // 1. Clerk identity present?
requireUser(ctx); // 2. User exists in Convex?
requireToolOwnerOrAdmin(ctx, id); // 3. Ownership or admin role?
```

Every mutation/query starts with a guard call. If the guard throws `ConvexError`, the DB is not modified and the client receives the error.

> **UI `<Show when="signed-in">` is visual only** — never trusted for security.

### HMAC-signed webhooks (both directions)

**Convex → n8n:**

```ts
const body = JSON.stringify(payload);
const sig = await signPayload(body, process.env.N8N_HMAC_SECRET!);
fetch(N8N_WEBHOOK_URL, {
  method: "POST",
  headers: { "X-Signature": sig },
  body,
});
```

**n8n → Convex:**

```ts
const ok = await verifySignature(
  rawBody,
  req.headers.get("x-signature"),
  secret,
);
if (!ok) return new Response("Unauthorized", { status: 401 });
```

- Uses **Web Crypto API** (`crypto.subtle`) — works in Convex's V8 runtime.
- **Timing-safe comparison** (manual byte XOR, no early exit).
- Secrets live in env vars / n8n credentials — **never** in code or exported workflow JSON.

### Idempotent write-backs

n8n retries can duplicate reminders. Every reminder write-back includes an `idempotencyKey`:

```ts
const existing = await ctx.db
  .query("idempotencyKeys")
  .withIndex("by_key", (q) => q.eq("key", idempotencyKey))
  .unique();
if (existing) return { duplicate: true };
```

Key format: `${loanId}:${dateISO}` — same loan + same day = same key.

### Error handling

- n8n **error workflow** (`n8n/error-handler.json`) catches failed runs and logs to a visible channel.
- Convex mutations catch n8n fetch failures and log — **never fail silently**.
- Every automation action writes to `automationLogs` table (visible in app — bonus).

---

## n8n Automation

### Workflow 1: Request Notification (`n8n/request-notification.json`)

**Trigger:** Convex POSTs to webhook when a borrow request is created or changes status.

**Flow:**

1. Webhook (POST) — receives HMAC-signed payload.
2. Code node — verify HMAC signature (timing-safe).
3. IF valid → send notification (Email / Slack / Discord / mock log).
4. Log to Convex (optional).

**Payload (data-minimized):**

```json
{
  "event": "request_created",
  "requestId": "...",
  "toolName": "Cordless Drill",
  "ownerEmail": "owner@example.com",
  "borrowerEmail": "borrower@example.com",
  "borrowerName": "Jane",
  "startDate": "2026-12-25",
  "endDate": "2026-12-28"
}
```

Only fields needed for the notification — no full user records, no PII beyond what's required.

### Workflow 2: Overdue Reminders (`n8n/overdue-reminders.json`)

**Trigger:** Schedule — daily at 09:00 UTC.

**Flow:**

1. Schedule Trigger.
2. HTTP Request → `GET {CONVEX_SITE_URL}/overdueLoans` with `X-Signature` header.
3. Split In Batches → for each overdue loan.
4. Send reminder to borrower.
5. HTTP Request → `POST {CONVEX_SITE_URL}/logReminder` with `idempotencyKey = ${loanId}:${date}`.
6. On failure → retry (3x) → error workflow.

### Workflow 3: Error Handler (`n8n/error-handler.json`)

**Trigger:** Error Trigger (runs when any workflow fails).

**Flow:** Log error details → send alert to admin channel → visible, never silent.

---

## Data Minimization

- **Public endpoint** (`tools.listPublic`) returns **only** `name` and `category` — no owner ID, no description, no condition.
- **HMAC payloads** include only fields needed for the notification (no full user docs).
- **Webhook secrets** in env vars / n8n credentials, never in workflow JSON.
- **No PII in logs** — `automationLogs` stores message text only, not raw payloads.
- **Convex schema** separates `users` (auth + role) from `tools` (public listing data).

---

## Production Notes

What I would change to run this in production:

### Infrastructure

- **Convex**: deploy to production deployment (`npx convex deploy`), separate dev/prod projects.
- **Next.js**: deploy to Vercel (or AWS ECS/Fargate behind CloudFront).
- **n8n**: n8n Cloud or self-hosted behind an HTTPS reverse proxy (Caddy/Traefik) with auth.
- **Secrets**: AWS Secrets Manager / Vault — rotate HMAC secrets, no `.env` in prod.

### Security hardening

- **Rate limiting** on Convex HTTP endpoints (`/overdueLoans`, `/logReminder`) — e.g. API Gateway throttling or a Convex rate-limit wrapper.
- **CORS** restrictions on HTTP endpoints (currently open for local dev).
- **Clerk production keys** (`pk_live_` / `sk_live_`), custom domain, multi-session if needed.
- **Admin bootstrap** via internal CLI / IdP — never a public mutation (dev `promoteToAdmin` removed).
- **Audit logging** — extend `automationLogs` to cover all admin actions (who removed what, when).
- **Encryption at rest** — Convex handles DB encryption; add KMS for any external secrets.
- **Dependency scanning** — Dependabot / Snyk in CI.

### Reliability

- **Observability**: Sentry for Next.js + Convex, Datadog for n8n workflows.
- **Health checks**: n8n `/healthz`, Convex status, uptime monitoring.
- **Backups**: Convex snapshots + n8n workflow exports in git.
- **CI/CD**: GitHub Actions — lint, typecheck, Convex deploy, Vercel preview.
- **Load testing**: k6 on HTTP endpoints before launch.

### Compliance (healthcare-adjacent context)

- If extended to healthcare: **HIPAA** — BAA with Convex/Clerk/n8n, PHI encryption, access audit logs, data retention policy, least-privilege RBAC.
- **Data minimization** already implemented (public endpoint, HMAC payloads) is a HIPAA-friendly pattern.
- **Audit trail** per record (who read/wrote what) — extend `automationLogs` pattern.

---

## Project Structure

```
lendloop/
├── app/
│   ├── page.tsx                    # Public page (hero + public tools)
│   ├── layout.tsx                  # Clerk + Convex providers + SyncUser
│   ├── globals.css                 # Tailwind v4 + design system
│   ├── tools/page.tsx              # Browse tools (filterable)
│   ├── my-listings/page.tsx        # Create/delete own tools
│   ├── my-requests/page.tsx        # Borrower view
│   ├── incoming-requests/page.tsx  # Owner approve/decline/return
│   └── admin/page.tsx              # Admin: all loans, users, trusted lender
├── components/
│   ├── Header.tsx                  # Responsive nav + Clerk Show
│   ├── ToolCard.tsx                # Tool card + request modal
│   ├── Modal.tsx                   # Reusable modal (overlay, ESC, backdrop)
│   ├── AuthGate.tsx                # Authenticated/AuthLoading/Unauthenticated
│   ├── EmptyState.tsx              # Empty states
│   ├── SkeletonCard.tsx            # Loading skeletons
│   ├── SyncUser.tsx                # Ensures user exists in Convex
│   └── ConvexClientProvider.tsx    # Convex + Clerk bridge
├── convex/
│   ├── schema.ts                   # users, tools, borrowRequests, automationLogs, idempotencyKeys
│   ├── auth.config.ts              # Clerk JWT issuer domain
│   ├── guards.ts                   # requireAuth, requireUser, requireAdmin, ownership guards
│   ├── users.ts                    # store, me, makeTrusted
│   ├── tools.ts                    # CRUD + guards
│   ├── requests.ts                 # create, myRequests, incoming, setStatus, allLoans
│   ├── admin.ts                    # removeAnyTool, markTrustedLender, listUsers
│   ├── automation.ts               # listOverdue, markOverdue, logReminder, logsForLoan
│   └── http.ts                     # HMAC-verified HTTP endpoints
├── lib/
│   └── hmac.ts                     # Web Crypto HMAC sign/verify (timing-safe)
├── n8n/
│   ├── request-notification.json   # Workflow 1
│   ├── overdue-reminders.json      # Workflow 2
│   └── error-handler.json          # Workflow 3
├── docs/screenshots/               # Screenshots for README
├── docker-compose.yml              # n8n self-hosted
├── .env.example                    # Env template (no secrets)
└── README.md
```

---

## Testing

### Manual test flow

1. **Public page** — incognito → see hero + empty tools.
2. **Sign in** — Clerk modal → user created in Convex.
3. **Create tool** — `/my-listings` → add 3 tools → visible in `/tools`.
4. **Request** — second user → `/tools` → request with dates (modal).
5. **Approve** — first user → `/incoming-requests` → approve → mark returned.
6. **Admin** — promote user in Convex dashboard → `/admin` → mark trusted lender.
7. **RBAC** — user calls `admin:listUsers` from console → `Forbidden: admin only`.

### RBAC verification (browser console)

```js
// As regular user — should throw
await window.convex.query("admin:listUsers", {});
// → "Forbidden: admin only"

// As regular user — should throw (not owner)
await window.convex.mutation("tools:remove", { toolId: "<other-user-tool>" });
// → "Forbidden: not owner or admin"
```

---

## Screenshots

### 01 — Public Landing Page

Read-only tool list (name + category only — no owner details) and Clerk sign-in CTA.

![Public page](docs/screenshots/01-public-page.png)

---

### 02 — My Listings (Add Tool Modal)

Authenticated users create listings via a clean popup modal (name, category, condition, description).

![My Listings Modal](docs/screenshots/02-my-listings-modal.png)

---

### 03 — Browse Tools (Filterable Grid)

All tools with category filters. Owners see "Your listing"; others see "Request to borrow".

![Browse Tools](docs/screenshots/03-browse-tools.png)

---

### 04 — Tools List

Full tool board view with availability and category badges.

![Tools List](docs/screenshots/04-tools-list.png)

---

### 05 — My Requests (Borrower View)

Status tracking: pending → approved / declined → returned / overdue.

![My Requests](docs/screenshots/05-my-requests.png)

---

### 06 — Incoming Requests (Owner View)

Approve, decline, or mark a loan as returned. Guarded server-side by Convex.

![Incoming Requests](docs/screenshots/06-incoming-requests.png)

## License

Take-home assignment for Fluence International. Not for production use.
