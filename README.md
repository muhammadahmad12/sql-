# sqlsysncing

Minimal **relay + on-prem agent + web UI** so a browser (on the public internet) can request **live** data from an agent that sits next to **SQL Server** on the customer network. Data is **not** stored in Firebase; it flows **through** the relay for each request.

## Architecture

```
Browser  ←WebSocket→  Relay (your cloud VPS / Cloud Run / etc.)
                          ↑ outbound WSS
                   Agent (Windows at customer site)
                          ↑
                   SQL Server (local)
```

- **Relay**: Authenticates agents and browsers per `tenantId` + shared secret, routes `loadData` requests and responses.
- **Agent**: Connects **outbound** to the relay, runs a mock query or `SELECT` against SQL Server, returns rows.
- **Web**: Connects to the relay as a **client**, sends **Load data**, renders the table.

## Prerequisites

- Node.js 18+

## Customer agent (send to client)

The folder **`customer-agent/`** is a **standalone** package: copy **`env.example.txt`** to **`.env`**, fill relay + SQL settings, then `npm install` and `npm start` (or **`start.bat`** on Windows). See **`SEND-TO-CUSTOMER.md`**.

The in-repo **`agent/`** package is the same idea for development; production handoffs can use **`customer-agent/`** only.

## Quick start (three terminals)

From the repo root:

```bash
npm install
```

**Terminal 1 — relay**

```bash
npm run relay:dev
```

**Terminal 2 — agent** (mock data by default)

```bash
npm run agent:dev
```

**Terminal 3 — web**

```bash
npm run web
```

Open **http://localhost:5173**. Use tenant `demo` and secret `demo-secret-change-me` (defaults). Click **Connect**, then **Load data**.

Or run everything at once:

```bash
npm run dev
```

## Configuration

| Component | Env / notes |
|-----------|-------------|
| Relay | `PORT`, `TENANT_SECRETS` as `tenantId:secret` pairs, comma-separated |
| Agent | `RELAY_WS_URL`, `TENANT_ID`, `TENANT_SECRET`, optional `USE_SQL=1` + `SQL_*` |
| Web | `VITE_RELAY_WS_URL` for production relay URL |

Copy `.env.example` files to `.env` in `relay/`, `agent/`, and optionally `web/` and adjust.

### Real SQL Server

1. Set `USE_SQL=1` in `agent/.env`.
2. Set `SQL_SERVER`, `SQL_DATABASE`, `SQL_USER`, `SQL_PASSWORD`, and optionally `SQL_SALES_TABLE` (table name must be alphanumeric/underscore).
3. Prefer a **read-only** DB user and a **view** with fixed columns in production instead of wide `SELECT *`.

## Production notes

- Serve relay behind **HTTPS**; use **`wss://`** for agent and web.
- Replace shared secrets with **per-tenant** secrets or device certificates.
- Rate-limit and audit the relay; size-limit payloads.

## Free cloud deploy (no payment)

Step-by-step for **Render** (relay) + **Netlify or Firebase** (web): see **[DEPLOY-FREE.md](./DEPLOY-FREE.md)**. This repo includes **`render.yaml`**, **`netlify.toml`**, and **`firebase.json`** to match that guide.

## License

MIT
