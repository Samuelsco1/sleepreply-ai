# SleepReply AI — Telegram personal-account connector (TDLib)

This is a persistent Node service, separate from the Next.js/Vercel app. It provides the first secure login slice: phone → Telegram login code → optional 2-step password → connected profile → logout.

## Important platform/legal note
Telegram's API Terms currently say Telegram-derived platform data must not be used or aggregated for training, fine-tuning, or deployment/enhancement of AI/ML systems. Therefore this connector deliberately does **not** forward message content into SleepReply's AI reply engine. Get written guidance/authorization from Telegram before adding AI auto-replies or AI processing of Telegram messages. This is also an unofficial third-party client integration; users must knowingly consent and Telegram may apply account protections/restrictions.

## Requirements
- Persistent Linux host/container with durable disk (not a Vercel serverless function or StackBlitz preview).
- Node.js 20+
- Telegram `api_id` and `api_hash` from https://my.telegram.org
- TDLib shared library; `prebuilt-tdlib` is included as a package dependency for supported platforms.
- HTTPS in front of the service; firewall the connector so only your Next.js server can reach it.

## Run
1. Copy `.env.example` to `.env` and fill in the values.
2. `npm install`
3. `npm run dev` for local development or `npm run build && npm start` for production.
4. `GET /health` should return `{ "ok": true }`.

Every `/v1` request requires `x-connector-secret`. The Next.js server must send this secret server-side only. Never expose it as `NEXT_PUBLIC_*`.

## Routes
- `POST /v1/login/start` `{workspaceId, phone}`
- `POST /v1/login/code` `{workspaceId, code}`
- `POST /v1/login/password` `{workspaceId, password}`
- `GET /v1/login/status?workspaceId=...`
- `POST /v1/login/disconnect` `{workspaceId}`

TDLib session directories are keyed by a SHA-256 hash of workspace ID and stored under `TDLib_DATA_DIR`. Use a dedicated encrypted persistent volume, restrictive file permissions, backups policy, and per-tenant access controls. Do not copy session directories into source control or user-accessible downloads.
