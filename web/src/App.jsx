import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const defaultWsUrl = import.meta.env.VITE_RELAY_WS_URL ?? "ws://127.0.0.1:8787/ws";

export default function App() {
  const [relayUrl, setRelayUrl] = useState(defaultWsUrl);
  const [tenantId, setTenantId] = useState("demo");
  const [secret, setSecret] = useState("demo-secret-change-me");
  const [status, setStatus] = useState("disconnected");
  const [error, setError] = useState("");
  const [rows, setRows] = useState(null);
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(false);
  const wsRef = useRef(null);
  const pendingRef = useRef(new Map());
  const autoLoadedRef = useRef(false);

  const connect = useCallback(() => {
    setError("");
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(relayUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("connecting");
      ws.send(JSON.stringify({ role: "client", tenantId, secret }));
    };

    ws.onmessage = (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.type === "hello" && msg.ok) {
        setStatus("connected");
        return;
      }
      if (msg.type === "error") {
        setError(msg.message ?? "Error");
        setStatus("error");
        return;
      }
      if (msg.type === "loadDataResult") {
        const id = msg.requestId;
        const resolver = pendingRef.current.get(id);
        if (resolver) {
          pendingRef.current.delete(id);
          resolver(msg);
        }
      }
    };

    ws.onclose = () => {
      setStatus("disconnected");
      wsRef.current = null;
    };

    ws.onerror = () => {
      setError("WebSocket error — is the relay running? Check the relay URL.");
    };
  }, [relayUrl, tenantId, secret]);

  const disconnect = useCallback(() => {
    wsRef.current?.close();
    wsRef.current = null;
    setStatus("disconnected");
    setRows(null);
    setSource("");
    autoLoadedRef.current = false;
  }, []);

  const loadData = useCallback(async () => {
    setError("");
    setRows(null);
    setSource("");
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setError("Connect to your agent first (Step 1).");
      return;
    }
    setLoading(true);
    const requestId = crypto.randomUUID();
    const p = new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        pendingRef.current.delete(requestId);
        reject(new Error("Timeout"));
      }, 65_000);
      pendingRef.current.set(requestId, (msg) => {
        clearTimeout(t);
        resolve(msg);
      });
    });
    wsRef.current.send(
      JSON.stringify({ type: "loadData", requestId, query: "sales" })
    );
    try {
      const msg = await p;
      if (!msg.ok) {
        setError(msg.error ?? "Request failed");
      } else {
        setRows(msg.rows ?? []);
        setSource(msg.source ?? "");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "disconnected") autoLoadedRef.current = false;
  }, [status]);

  useEffect(() => {
    if (status !== "connected" || autoLoadedRef.current) return;
    autoLoadedRef.current = true;
    loadData();
  }, [status, loadData]);

  const columns = useMemo(() => {
    if (!rows?.length) return [];
    return Object.keys(rows[0]);
  }, [rows]);

  const connected = status === "connected";

  return (
    <div className="shell">
      <header className="header">
        <h1>Live sales</h1>
        <p className="sub">
          Step 1: connect through your vendor&apos;s relay to the agent on your network.
          Step 2: view live rows from SQL (no permanent copy stored here).
        </p>
      </header>

      <section className="card">
        <h2>Step 1 — Connect to your agent</h2>
        <p className="hint">
          Use the relay URL, tenant ID, and secret your vendor sent you. The agent must
          be running on your server before this will succeed.
        </p>
        <label className="field">
          <span>Relay WebSocket URL</span>
          <input
            value={relayUrl}
            onChange={(e) => setRelayUrl(e.target.value)}
            spellCheck={false}
            placeholder="wss://relay.example.com/ws"
          />
        </label>
        <div className="row">
          <label className="field">
            <span>Tenant ID</span>
            <input
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
              autoComplete="off"
            />
          </label>
          <label className="field">
            <span>Secret</span>
            <input
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              autoComplete="off"
            />
          </label>
        </div>
        <div className="actions">
          <button type="button" className="primary" onClick={connect} disabled={connected}>
            {connected ? "Connected" : "Connect to agent"}
          </button>
          <button type="button" onClick={disconnect} disabled={!connected}>
            Disconnect
          </button>
          <span className={`pill ${status}`}>{status}</span>
        </div>
        {error && !connected ? <p className="err">{error}</p> : null}
      </section>

      <section className={`card ${!connected ? "card-muted" : ""}`}>
        <h2>Step 2 — Live sales</h2>
        {!connected ? (
          <p className="hint">Complete Step 1 first. Sales load automatically once connected; you can refresh below.</p>
        ) : (
          <>
            <p className="hint success">Agent is online. Showing the latest request from SQL (or demo).</p>
            <div className="actions">
              <button
                type="button"
                className="primary"
                onClick={loadData}
                disabled={loading}
              >
                {loading ? "Loading…" : "Refresh live sales"}
              </button>
              {source ? <span className="meta">Source: {source}</span> : null}
            </div>
            {error && connected ? <p className="err">{error}</p> : null}
            {rows && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {columns.map((c) => (
                        <th key={c}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={i}>
                        {columns.map((c) => (
                          <td key={c}>{formatCell(row[c])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function formatCell(v) {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}
