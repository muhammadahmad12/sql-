import WebSocket from "ws";
import dotenv from "dotenv";
import { fetchSalesMock } from "./queries/mock.js";
import { fetchSalesSql } from "./queries/sql.js";

dotenv.config();

const RELAY_WS =
  process.env.RELAY_WS_URL ?? "ws://127.0.0.1:8787/ws";
const TENANT_ID = process.env.TENANT_ID ?? "demo";
const SECRET = process.env.TENANT_SECRET ?? "demo-secret-change-me";
const USE_SQL = process.env.USE_SQL === "1" || process.env.USE_SQL === "true";

function connect() {
  const ws = new WebSocket(RELAY_WS);

  ws.on("open", () => {
    console.log("Connected to relay, registering as agent…");
    ws.send(JSON.stringify({ role: "agent", tenantId: TENANT_ID, secret: SECRET }));
  });

  ws.on("message", async (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }

    if (msg.type === "hello" && msg.ok) {
      console.log("Agent registered:", msg.tenantId);
      return;
    }

    if (msg.type === "error") {
      console.error("Relay error:", msg.message);
      return;
    }

    if (msg.type === "loadData") {
      const { requestId, query, filters } = msg;
      try {
        const rows = USE_SQL
          ? await fetchSalesSql(filters)
          : await fetchSalesMock(query, filters);
        ws.send(
          JSON.stringify({
            type: "loadDataResult",
            requestId,
            ok: true,
            rows,
            source: USE_SQL ? "sql" : "mock",
          })
        );
      } catch (err) {
        ws.send(
          JSON.stringify({
            type: "loadDataResult",
            requestId,
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          })
        );
      }
    }
  });

  ws.on("close", () => {
    console.log("Disconnected; reconnecting in 3s…");
    setTimeout(connect, 3000);
  });

  ws.on("error", (err) => {
    console.error("WebSocket error:", err.message);
  });
}

connect();
