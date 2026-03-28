import sql from "mssql";

let poolPromise = null;

function getPool() {
  if (poolPromise) return poolPromise;
  const server = process.env.SQL_SERVER;
  const database = process.env.SQL_DATABASE;
  const user = process.env.SQL_USER;
  const password = process.env.SQL_PASSWORD;
  const table = process.env.SQL_SALES_TABLE ?? "Sales";

  if (!server || !database) {
    throw new Error("Set SQL_SERVER and SQL_DATABASE");
  }
  if (!user || !password) {
    throw new Error("Set SQL_USER and SQL_PASSWORD for USE_SQL (use a read-only login)");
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

/**
 * @param {Record<string, unknown>} _filters
 */
export async function fetchSalesSql(_filters) {
  const table = process.env.SQL_SALES_TABLE ?? "Sales";
  const pool = await getPool();
  const request = pool.request();
  const result = await request.query(
    `SELECT TOP 100 * FROM ${quoteIdentifier(table)} ORDER BY 1`
  );
  return result.recordset ?? [];
}

/** Very small safety helper — prefer views with fixed names in production */
function quoteIdentifier(name) {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    throw new Error("Invalid SQL_SALES_TABLE name");
  }
  return `[${name}]`;
}
