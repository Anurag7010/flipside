# Flipside — Toggle Wars (Flagsmith hackathon)

Agent Skill that turns a Flagsmith flag change into a GitHub PR showing exactly which
users flip. Applied only after a human merges; apply refuses on drift; every apply has a revert.
Full spec: PROMPT.md. Pitch: "See who's on the flip side before you flip."

## Deadline (IST, 29 Nov 2026)
Feature freeze 17:30 · user submits 18:30 · hard stop 19:00. Run `date` at each gate.
Cut order: stretch → revert command → value flags. Never cut who-flips table or drift refusal.

## Constraints
- Zero spend. Free/OSS only. No LLM calls in scripts.
- Honesty: mark claims VERIFIED / INFERRED / UNKNOWN. Sample users are SIMULATED.
- Never read or commit `.env`. The user creates accounts, keys and runs `gh auth`.
- Ask before creating a public repo, pushing, or publishing.
- Only use CLI syntax recorded in skills/flipside/references/cli-cheatsheet.md (VERIFIED).

## Commands
- `make up` — start self-hosted Flagsmith (http://localhost:8000)
- `make seed` — create demo flags/segment (idempotent)
- `make demo` — run preview.sh on the demo flag
- `make test` — run scripts/test.sh against the running Flagsmith

## Process
- Update STATUS.md at every milestone with the proof command and its output, then commit.
- Keep docs/EXPLAIN.md current in plain language.
- Scripts print compact fixed-format lines; use `--jq`, never dump full JSON.
