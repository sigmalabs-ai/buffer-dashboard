# Buffer Dashboard

Real-time dashboard for OpenClaw agents. Shows context window health, live session activity, and workspace state at a glance.

## Install & Run

```bash
npx buffer-dashboard
```

Or install globally:

```bash
npm install -g buffer-dashboard
buffer-dashboard
```

Then open [http://localhost:8111](http://localhost:8111).

## What It Shows

- **Context Window** — usage percentage with color-coded zones (green/yellow/orange/red), token breakdown by type, model info
- **Session Activity** — start time, duration, current focus, topics, decisions, outcomes, message counts
- **Handoff State** — current HANDOFF.md parsed into structured fields, live handoff-scratch.md draft
- **Boot Payload** — file-by-file sizes with pass/fail against limits, memory file count, skill count

## Configuration

All settings are auto-discovered. Override with CLI flags or environment variables:

| Setting | Default | Flag | Env Var |
|---|---|---|---|
| Port | `8111` | `--port` | `PORT` |
| Workspace | `~/.openclaw/workspace` | `--workspace` | `OPENCLAW_WORKSPACE` |
| OpenClaw dir | `~/.openclaw` | `--openclaw-dir` | `OPENCLAW_DIR` |
| Session key | Auto-detect | `--session-key` | `SESSION_KEY` |

## Architecture

```
Dashboard (HTML/JS) → API Server (Node.js) → Adapters
                                                ├── Workspace (reads files directly)
                                                └── OpenClaw (reads sessions/JSONL)
```

- **Read-only** — never writes or deletes files
- **Zero dependencies** — Node.js built-ins only
- **Graceful degradation** — missing files show "unavailable", never crash
- **Single HTML file** — no build step, vanilla JS

## API

| Route | Description |
|---|---|
| `GET /` | Serves the dashboard HTML |
| `GET /api/status` | Complete dashboard state as JSON |
| `GET /api/handoff` | Raw HANDOFF.md content |

## Project Structure

```
buffer-dashboard/
├── bin/cli.js                 # CLI entry point
├── lib/
│   ├── server.js              # HTTP server
│   ├── adapters/
│   │   ├── workspace.js       # Workspace file reader
│   │   └── openclaw.js        # OpenClaw internals adapter
│   └── routes/
│       ├── status.js          # GET /api/status
│       └── handoff.js         # GET /api/handoff
├── public/index.html          # Dashboard frontend
├── package.json
└── README.md
```

## License

MIT
