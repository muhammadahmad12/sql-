/**
 * Customer agent — run on a machine that can reach SQL Server and the internet (outbound).
 * Configure .env (copy from env.example.txt), then: npm install && npm start
 */
import WebSocket from "ws";
import dotenv from "dotenv";
import sql from "mssql";

dotenv.config();

const RELAY_WS = process.env.RELAY_WS_URL ?? "";
const TENANT_ID = process.env.TENANT_ID ?? "";
const SECRET = process.env.TENANT_SECRET ?? "";
const USE_SQL = process.env.USE_SQL !== "0" && process.env.USE_SQL !== "false";

let poolPromise = null;

function quoteIdentifier(name) {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    throw new Error("Invalid SQL_SALES_TABLE name (letters, numbers, underscore only)");
  }
  return `[${name}]`;
}

function getSqlPool() {
  if (poolPromise) return poolPromise;
  const server = process.env.SQL_SERVER;
  const database = process.env.SQL_DATABASE;
  const user = process.env.SQL_USER;
  const password = process.env.SQL_PASSWORD;

  if (!server || !database) {
    throw new Error("Set SQL_SERVER and SQL_DATABASE in .env");
  }
  if (!user || !password) {
    throw new Error("Set SQL_USER and SQL_PASSWORD in .env (read-only account recommended)");
  }

  const config = {
    server,
    database,
    user,
    password,
    options: {
      encrypt: process.env.SQL_ENCRYPT !== "0",
      trustServerCertificate: process.env.SQL_TRUST_CERT === "1",
    },
  };

  poolPromise = new sql.ConnectionPool(config).connect();
  return poolPromise;
}

async function fetchSalesFromSql() {
  const table = process.env.SQL_SALES_TABLE ?? "Sales";
  const pool = await getSqlPool();
  const result = await pool.request().query(
    `SELECT TOP 100 * FROM ${quoteIdentifier(table)} ORDER BY 1`
  );
  return result.recordset ?? [];
}

async function fetchSalesMock() {
  const now = new Date().toISOString().slice(0, 10);
  return [
    { id: 1, date: now, product: "Demo row", qty: 1, amount: 0, note: "Set USE_SQL=1 and SQL_* in .env for real data" },
  ];
}

function validateStartup() {
  const problems = [];
  if (!RELAY_WS) problems.push("RELAY_WS_URL is empty (your vendor gives you wss://…/ws)");
  if (!TENANT_ID) problems.push("TENANT_ID is empty");
  if (!SECRET) problems.push("TENANT_SECRET is empty");
  if (USE_SQL) {
    if (!process.env.SQL_SERVER) problems.push("SQL_SERVER is empty");
    if (!process.env.SQL_DATABASE) problems.push("SQL_DATABASE is empty");
    if (!process.env.SQL_USER) problems.push("SQL_USER is empty");
    if (!process.env.SQL_PASSWORD) problems.push("SQL_PASSWORD is empty");
  }
  if (problems.length) {
    console.error("\n--- Fix your .env file ---\n");
    for (const p of problems) console.error(" •", p);
    console.error("\nCopy env.example.txt to .env and fill every value.\n");
    process.exit(1);
  }
}

validateStartup();

function connect() {
  const ws = new WebSocket(RELAY_WS);

  ws.on("open", () => {
    console.log("Connected to relay, registering…");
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
      console.log("Registered as agent for tenant:", msg.tenantId);
      return;
    }

    if (msg.type === "error") {
      console.error("Relay error:", msg.message);
      return;
    }

    if (msg.type === "loadData") {
      const { requestId } = msg;
      try {
        const rows = USE_SQL ? await fetchSalesFromSql() : await fetchSalesMock();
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

console.log("Customer agent starting…");
console.log("Relay:", RELAY_WS);
console.log("Tenant:", TENANT_ID);
console.log("SQL mode:", USE_SQL ? "live database" : "demo mock rows");
connect();
