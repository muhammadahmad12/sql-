# What to send your customer

Zip **only** this folder and email or share it:

```
customer-agent/
  README.txt           ← read-me-first instructions
  env.example.txt      ← copy to .env and fill in
  index.js             ← program (do not edit)
  package.json
  start.bat            ← Windows: double-click after .env exists
  start.sh             ← Linux/macOS: chmod +x start.sh && ./start.sh
```

**You (vendor) must:**

1. Run the **relay** on a public URL with **`wss://`** and set **`TENANT_SECRETS`** to include this customer’s `tenantId:secret`.
2. Give the customer:
   - **`RELAY_WS_URL`** (e.g. `wss://relay.yourcompany.com/ws`)
   - **`TENANT_ID`** and **`TENANT_SECRET`** (matching the relay)
3. Tell them which **SQL table or view** holds sales (they set **`SQL_SALES_TABLE`**).

The **web app** is yours to host (`web/` after `npm run build`); give customers the URL and the same tenant + secret for Step 1.
