================================================================================
  LIVE SALES AGENT — run on your Windows server (or PC) near SQL Server
================================================================================

WHAT THIS DOES
  Keeps a secure outbound connection to your vendor's relay on the internet.
  When you open the vendor's website and click "Live sales", this program
  reads your SQL Server and sends the rows back — nothing is stored on the
  vendor's database for that step (data passes through the relay).

WHAT YOU NEED
  • Windows Server or Windows 10/11 (or Linux with Node.js — use start.sh)
  • Node.js 18 or newer: https://nodejs.org  (LTS recommended)
  • Network: this PC must reach your SQL Server AND the internet (HTTPS/WSS)

SETUP (5 minutes)
  1) Install Node.js from https://nodejs.org (restart the PC if asked).

  2) Copy this whole folder to the server, e.g. C:\LiveSalesAgent\

  3) Copy "env.example.txt" to ".env" in the SAME folder:
       Windows Command Prompt:
         cd C:\LiveSalesAgent
         copy env.example.txt .env

  4) Open .env in Notepad. Fill EVERY value your vendor gave you:
       RELAY_WS_URL, TENANT_ID, TENANT_SECRET
     Then fill your SQL Server details:
       SQL_SERVER, SQL_DATABASE, SQL_USER, SQL_PASSWORD, SQL_SALES_TABLE

  5) Open Command Prompt in this folder and run:
       npm install
       npm start

  6) Leave this window open (or install as a Windows Service later).
     You should see "Registered as agent for tenant: ..."

WEBSITE
  Open your vendor's web app, enter the same relay URL / tenant / secret
  they gave you, click Connect, then Load live sales.

TROUBLESHOOTING
  • "WebSocket error" — check RELAY_WS_URL, firewall allows outbound HTTPS.
  • SQL errors — verify SQL_SERVER name, database name, login, and that SQL
    allows remote connections from this machine.
  • Port 8787 — only used if you run a local relay; production uses vendor URL.

SUPPORT
  Contact your vendor for tenant credentials and relay address.
