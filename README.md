# 3D Print Everything

Shop management app for a 3D printing business: customers, orders, print queue, printers, inventory,
invoicing/payments, real slicing (PrusaSlicer), and an AI assistant that can read and act on all of it.

## Requirements

- **Windows** (the slicing feature shells out to a Windows PrusaSlicer install; everything else is
  cross-platform if you ever need to move it)
- **Node.js 20+**
- **PrusaSlicer** (for the Slicing feature — optional if you don't need real slicing, everything else
  works without it)
- Internet access only if you want the AI assistant / voice features (OpenRouter, Fish Audio)

## First-time setup

From the project root, in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File setup.ps1
```

This installs Node.js and PrusaSlicer if missing (via `winget`), installs npm dependencies, creates
`.env` with a fresh `AUTH_SECRET`, runs database migrations, and seeds an initial admin login:

```
admin@printcraft.local / admin123
```

**Change that password immediately** after first login (Users page, admin only).

If `setup.ps1` can't run `winget` (older Windows, no internet), install Node.js and PrusaSlicer manually
first, then re-run the script — it skips anything already present.

## Running the app

```powershell
npm run build
npm run start
```

Or for local development with hot reload:

```powershell
npm run dev
```

The app listens on all network interfaces by default, so it's reachable from other devices on the same
WiFi/LAN at `http://<this-pc's-LAN-IP>:3000` — find the IP with `ipconfig`.

To keep it running in the background / start automatically with Windows, use Task Scheduler to run
`npm run start` from the project folder on login, or a process manager like [pm2](https://pm2.keymetrics.io/).

### Background agent (optional)

A separate, autonomous process that periodically checks the shop (low stock, stale orders, aging unpaid
invoices) and can act on obvious low-risk fixes — completely independent of the interactive chat assistant.
Turn it on in **Settings > Background Agent**, then run the worker in its own terminal (or Task Scheduler
entry) alongside the main app:

```powershell
npm run background-agent
```

The worker just polls the running app every few minutes; the actual run cadence is controlled by the
interval you set in Settings, so you can change it without restarting the worker.

## Configuring the AI assistant

Nothing to do at the file level — log in as an admin and go to **Settings**:

- **AI Assistant**: paste an OpenRouter API key ([openrouter.ai/keys](https://openrouter.ai/keys)), click
  "Load Models" to pull the live catalog and pick one (or type a custom model slug).
- **Voice**: paste a Fish Audio API key ([fish.audio](https://fish.audio)), pick a TTS model, and load/pick
  a voice.
- **Agent Persona**: give the assistant a name, personality traits, and a statement (there's an "Enhance
  with AI" button to help write it, once the OpenRouter key above is set).

These are stored in the database, not `.env` — safe to reconfigure anytime without redeploying.

## Data & backups

Everything lives in `dev.db` (SQLite) at the project root, plus uploaded model files and sliced G-code
under `var/uploads/`. To back up the shop's data, copy both:

```
dev.db
var/uploads/
```

Neither is committed to git (see `.gitignore`) — if you're distributing this project via git to another
machine, those need to be copied separately or the app will start empty (which `setup.ps1` handles for a
brand-new install via migrations + seed).

## Feature overview

- **Customers / Orders**: customer records, orders with line items, status pipeline
- **Print Queue / Printers**: assign jobs to printers, track status, auto-deducts material stock on completion
- **Inventory**: materials, stock levels, low-stock alerts
- **Invoicing**: generate from orders, record payments
- **Slicing**: upload STL/3MF/OBJ per order line item, slice with PrusaSlicer using reusable profiles,
  get real weight/print time instead of manual estimates
- **Assistant**: chat-based AI (any OpenRouter model) that can read and modify everything above, with
  voice input/output and persistent memory (short-term, long-term, episodic with semantic search, plus
  user and business profiles it builds up itself)
- **Memory**: view what the assistant has learned (it writes this itself — not a manual notes page)
- **Settings / Users**: admin-only pricing defaults, AI/voice/persona config, user account management
