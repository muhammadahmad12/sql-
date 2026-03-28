import http from "node:http";
import crypto from "node:crypto";
import { WebSocketServer } from "ws";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const PORT = Number(process.env.PORT ?? 8787);
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS ?? 60_000);

/** @returns {Map<string, string>} tenantId -> secret */
function loadTenantSecrets() {
  const raw = process.env.TENANT_SECRETS ?? "demo:demo-secret-change-me";
  const map = new Map();
  for (const part of raw.split(",")) {
    const [tid, secret] = part.trim().split(":");
    if (tid && secret) map.set(tid, secret);
  }
  return map;
}

const tenantSecrets = loadTenantSecrets();

function verifySecret(tenantId, secret) {
  return tenantSecrets.get(tenantId) === secret;
}

/** @type {Map<string, import('ws').WebSocket>} */
const agents = new Map();

/** @type {Map<string, { ws: import('ws').WebSocket; timer: NodeJS.Timeout }>} */
const pending = new Map();

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, agentsOnline: agents.size });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

function safeSend(ws, obj) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
}

wss.on("connection", (ws) => {
  let role = null;
  let tenantId = null;

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      safeSend(ws, { type: "error", message: "Invalid JSON" });
      return;
    }

    if (!role) {
      if (msg.role === "agent") {
        if (!msg.tenantId || !verifySecret(msg.tenantId, msg.secret)) {
          safeSend(ws, { type: "error", message: "Agent auth failed" });
          ws.close();
          return;
        }
        tenantId = msg.tenantId;
        role = "agent";
        const prev = agents.get(tenantId);
        if (prev && prev !== ws) {
          try {
            prev.close();
          } catch {
            /* ignore */
          }
        }
        agents.set(tenantId, ws);
        safeSend(ws, { type: "hello", ok: true, role: "agent", tenantId });
        return;
      }

      if (msg.role === "client") {
        if (!msg.tenantId || !verifySecret(msg.tenantId, msg.secret)) {
          safeSend(ws, { type: "error", message: "Client auth failed" });
          ws.close();
          return;
        }
        tenantId = msg.tenantId;
        role = "client";
        safeSend(ws, { type: "hello", ok: true, role: "client", tenantId });
        return;
      }

      safeSend(ws, { type: "error", message: "Send {role, tenantId, secret} first" });
      ws.close();
      return;
    }

    if (role === "client" && msg.type === "loadData") {
      const requestId = msg.requestId ?? crypto.randomUUID();
      const agentWs = agents.get(tenantId);
      if (!agentWs || agentWs.readyState !== agentWs.OPEN) {
        safeSend(ws, {
          type: "loadDataResult",
          requestId,
          ok: false,
          error: "No agent online for this tenant",
        });
        return;
      }

      const timer = setTimeout(() => {
        const p = pending.get(requestId);
        if (p) {
          pending.delete(requestId);
          safeSend(p.ws, {
            type: "loadDataResult",
            requestId,
            ok: false,
            error: "Request timed out",
          });
        }
      }, REQUEST_TIMEOUT_MS);

      pending.set(requestId, { ws, timer });

      safeSend(agentWs, {
        type: "loadData",
        requestId,
        query: msg.query ?? "sales",
        filters: msg.filters ?? {},
      });
      return;
    }

    if (role === "agent" && msg.type === "loadDataResult") {
      const { requestId } = msg;
      const p = pending.get(requestId);
      if (!p) return;
      clearTimeout(p.timer);
      pending.delete(requestId);
      safeSend(p.ws, msg);
      return;
    }
  });

  ws.on("close", () => {
    if (role === "agent" && tenantId && agents.get(tenantId) === ws) {
      agents.delete(tenantId);
    }
    for (const [rid, p] of pending) {
      if (p.ws === ws) {
        clearTimeout(p.timer);
        pending.delete(rid);
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`Relay listening on http://localhost:${PORT} (WS /ws)`);
});
