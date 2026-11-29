# Status

## 15:40 — Workspace setup (done, awaiting go-ahead)
- Repo skeleton, CLAUDE.md, PLAN.md, Makefile, .gitignore, .env.example, 2 subagents, .claude/settings.json (deny-only).
- Compose: official file trimmed (task processor removed, experimentation + Prometheus off).
- VERIFIED `curl -w '%{http_code}' http://localhost:8000/health/liveness/` → 200; dashboard `/` → 200.
  RAM: flagsmith 529 MiB, postgres 41 MiB (Docker VM has 3.8 GiB).
- VERIFIED `flagsmith --version` → v2.0.0 (brew Flagsmith/tap/flagsmith).
- VERIFIED `flagsmith --help`: SDK key env var is `FLAGSMITH_ENVIRONMENT` (flag `-e`), not `_KEY`.
  INFERRED: binary also contains strings `FLAGSMITH_API_KEY`, `FLAGSMITH_ENVIRONMENT_KEY` — confirm with a live call.
- VERIFIED `flagsmith evaluate --help`: `--identity X --trait k=v` is a what-if that does not persist the identity.
- VERIFIED video: vhs 5 s tape → t.mp4, ffprobe duration 5.04; `say -o t.aiff` → 0.58 s.
- Pending (user): first account, org API key, SDK key → `.env`.
