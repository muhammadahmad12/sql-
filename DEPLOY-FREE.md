# Free deployment (no paid plan required)

**Already done on your machine:** the project is a **git** repo on branch **`main`** with an **initial commit**, and **`npm run build -w web`** succeeds.  
**You still need to:** create a GitHub repo, push, then connect **Render** and **Netlify** (or Firebase) in the browser — those steps require **your** login.

### Push this folder to GitHub

1. Create a **new empty** repository on [github.com](https://github.com/new) (no README/license — avoid merge issues).
2. In Terminal, from this project folder:

```bash
cd /path/to/sqlsysncing
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git branch -M main
git push -u origin main
```

Use **GitHub Desktop** instead if you prefer: *Repository → Repository settings → Remote → add `origin`* → *Publish*.

---

These providers have **free tiers** that are enough to try this project. Limits apply (cold starts, build minutes, etc.) — always read each provider’s current pricing page.

| Piece | Free option | Notes |
|--------|-------------|--------|
| **Relay** (Node + WebSockets) | [Render](https://render.com) Web Service — **Free** | Service **sleeps** after idle time; first request after sleep can take **~30–60 seconds**. OK for demos. |
| **Web** (static files) | [Netlify](https://netlify.com) or [Firebase Hosting](https://firebase.google.com/docs/hosting) — **Free** | Build on Netlify’s servers **or** build on your PC and run `firebase deploy`. |

You still run the **agent** on your laptop (or a customer PC) for testing — no card required.

---

## 1) Push this repo to GitHub (free)

1. Create a GitHub account and a **new repository**.
2. Upload this project (GitHub Desktop is easiest): [https://desktop.github.com](https://desktop.github.com)

---

## 2) Deploy the relay on Render (free)

### Option A — Blueprint (uses `render.yaml` in this repo)

1. Sign up at [render.com](https://render.com) (you can use **Sign in with GitHub**).
2. **Dashboard → New → Blueprint**.
3. Connect your GitHub repo and select **`sqlsysncing`**.
4. Render reads **`render.yaml`** and creates a **Web Service** named **`sqlsysncing-relay`** (free plan).
5. Wait until status is **Live**.
6. Your relay base URL looks like: **`https://sqlsysncing-relay.onrender.com`**
7. **WebSocket URL for env vars:**  
   **`wss://sqlsysncing-relay.onrender.com/ws`**

### Check it

Open in a browser:

**`https://YOUR-SERVICE.onrender.com/health`**

You should see JSON like `{"ok":true,"agentsOnline":0}`.

### Env on Render

- **`TENANT_SECRETS`** is set in `render.yaml` to `demo:demo-secret-change-me`.  
- Change it in **Render → your service → Environment** when you add real customers.

---

## 3) Deploy the web app (free)

You must set **`VITE_RELAY_WS_URL`** to your Render **`wss://…/ws`** URL **before** the build, or the site will still point at localhost.

Replace the example below with **your** Render hostname.

```bash
export VITE_RELAY_WS_URL="wss://sqlsysncing-relay.onrender.com/ws"
```

### Option A — Netlify (build in the cloud)

1. Sign up at [netlify.com](https://netlify.com) with GitHub.
2. **Add new site → Import an existing project** → pick this repo.
3. Netlify reads **`netlify.toml`** at the repo root.
4. **Site settings → Environment variables → Add variable:**
   - Key: **`VITE_RELAY_WS_URL`**
   - Value: **`wss://YOUR-SERVICE.onrender.com/ws`**
5. **Trigger deploy** (Deploys → Trigger deploy).

Your site will get a URL like **`https://random-name.netlify.app`**.

### Option B — Firebase Hosting (build on your PC)

1. Install Firebase CLI: **`npm install -g firebase-tools`**
2. **`firebase login`**
3. **`firebase init hosting`**  
   - Choose **Use an existing project** or create one (Spark/free).  
   - **Public directory:** type **`web/dist`**  
   - Single-page app: **Yes**
4. Copy **`.firebaserc.example`** to **`.firebaserc`** and put your real project id.
5. On your machine:

```bash
cd /path/to/sqlsysncing
echo 'VITE_RELAY_WS_URL=wss://YOUR-SERVICE.onrender.com/ws' > web/.env
npm install
npm run build -w web
firebase deploy --only hosting
```

---

## 4) End-to-end test (still free)

1. On your laptop, set **`agent/.env`** (or use defaults for local demo):

   ```env
   RELAY_WS_URL=wss://YOUR-SERVICE.onrender.com/ws
   TENANT_ID=demo
   TENANT_SECRET=demo-secret-change-me
   ```

2. Start the agent: **`npm run agent:dev`** (from repo root).

3. Open your **Netlify or Firebase URL**, enter the same **relay URL**, **tenant**, **secret**, click **Connect** → live mock data.

If the relay was **sleeping**, wait a minute and try **Connect** again.

---

## What costs money later (optional)

- Render **paid** plans: stay awake (no sleep), better for production.
- Custom domains, more build minutes, etc. — only if you outgrow free tiers.

This repo does **not** require a credit card for the flows above as long as each provider’s **free** tier still matches your usage.
