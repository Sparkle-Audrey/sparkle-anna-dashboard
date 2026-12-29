# Lakeshore Ops — Anna

Progressive Web App for Anna's daily operations, with Sofia draft-only replies. Anyone with the published link can open the passcode screen. After Anna enters the dashboard passcode, the dashboard stays signed in on that device for 30 days. The app stores only a salted hash of that passcode. Live snapshot writes stay protected by `ANNA_DASHBOARD_SYNC_TOKEN`.

## Guardrails

- Zero dollar amounts, pricing, invoice totals, balances, payroll, or financial figures in the UI or API output.
- Sample starter data is labeled `isSample: true`.
- Leads & Callbacks is one deduplicated queue. Every lead shows a Lead Source badge, with one-tap filters for All, Quo, Gmail, Website / Rebolt, Meta Ads, Google LSA, and Other.
- Goal Progress shows each operational metric with its current count and target. If a metric's source is unavailable, the dashboard shows `Missing` instead of `0`.
- Live updates arrive through `POST /api/snapshot` with `Authorization: Bearer <ANNA_DASHBOARD_SYNC_TOKEN>`.
- The same bearer token can read `GET /api/snapshot` for the automated sync script.

## APIs

- `GET /api/health` → `{ ok: true }`
- `POST /api/auth/login` → check the passcode and set a signed HttpOnly session cookie
- `POST /api/auth/logout` → clear the session cookie
- `GET /api/auth/session` → `{ ok: true }` when the session cookie is valid
- `GET /api/snapshot` → latest sanitized snapshot. Requires the session cookie or `Authorization: Bearer <ANNA_DASHBOARD_SYNC_TOKEN>`.
- `POST /api/snapshot` → persist a live snapshot. Send `Content-Type: application/json` and `Authorization: Bearer <ANNA_DASHBOARD_SYNC_TOKEN>`. Cookie-only writes are rejected. Requests that still contain dollar amounts are rejected.
- `POST /api/checklist/:id/toggle` → persist a checklist check-off. Requires the session cookie or the sync bearer token.
- `POST /api/checklist/reset` → clear today's checklist. Requires the session cookie or the sync bearer token.

## Local

```bash
npm install
npm run dev
```
