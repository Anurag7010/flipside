# Flipside

**See who's on the flip side before you flip.**

Flipside is an [Agent Skill](https://agentskills.io/specification) for Claude Code (or any skills-compatible agent)
that turns a Flagsmith flag change into a GitHub pull request. The PR shows **exactly which users flip**.
Nothing changes in Flagsmith until a human merges the PR. The apply step **refuses if the flag drifted** after the
PR was opened, and every apply can be **reverted with one command**. It runs against **self-hosted open-source Flagsmith**.

Built for Toggle Wars (Flagsmith hackathon), **Track 4: Flagsmith Agent Skills**.

**Demo video (2:03):** https://youtu.be/ZAGonDEh0zM

![How Flipside works: agent → preview.sh → pull request → human merge → apply.sh](docs/img/t4-1-workflow.png)

## The problem
Open-source Flagsmith has no Change Requests, scheduling, RBAC or audit log. Those are paid features
([version comparison](https://docs.flagsmith.com/version-comparison)). So on a self-hosted instance, anyone
with a key (including your AI agent) can flip production instantly, and nobody sees who will be affected.

## What it looks like
You tell Claude Code: *"turn on new-checkout for pro users in Development."* Instead of flipping it, the agent opens a PR:

```
new-checkout in Development: segment:pro-users=on
alice    plan=pro,country=IN  OFF→ON  *
bob      plan=free,country=US OFF→OFF
chen     plan=pro,country=SG  OFF→ON  *
dana     plan=free,country=DE OFF→OFF
emeka    plan=team,country=NG OFF→OFF
fatima   plan=free,country=AE OFF→OFF
gus      plan=pro,country=BR  OFF→ON  *
hana     plan=team,country=JP OFF→OFF
ivan     plan=free,country=PL OFF→OFF
jo       plan=free,country=GB OFF→OFF
3 of 10 users flip (* = flips; users are SIMULATED)
flipping users: country=BR,IN,SG · plan=pro (all 3)
```

A teammate merges. Then `apply.sh` applies the change:

```
PR #1 merged at 2026-11-29T10:48:38Z
no drift (hash 291a6901e2c0)
applied: new-checkout in Development → segment:pro-users=on
revert file: flagchanges/new-checkout-20261129161716.revert.json
verified: 10/10 users match the PR table
```

If someone edited the flag in the dashboard after the PR was opened, the apply refuses:

```
PR #2 merged at 2026-11-29T10:48:42Z
DRIFT: default.value was "Classic checkout", now "Hand Edit". Refusing.
```

(All output above is real output from this repo's runs; see `STATUS.md`. The 10 users are **simulated** sample identities.)

| The PR shows who flips | Drift → apply refuses | One-command revert |
|---|---|---|
| ![PR #5 table: alice, chen and gus flip OFF→ON](docs/img/t4-2-who-flips-pr.png) | ![apply.sh refuses with DRIFT and exit 3](docs/img/t4-3-drift-refused.png) | ![revert.sh restores the pre-apply snapshot](docs/img/revert.png) |

The screenshots are frames from the demo video: the terminal footage is real `vhs` recordings, and the PR card shows the real body of
[PR #5](https://github.com/Anurag7010/flipside/pull/5).

## The skill, start to finish (Track 4)
| Step | Who | What happens | Flagsmith CLI used |
|---|---|---|---|
| 1 | you | "turn on new-checkout for pro users in Development" | — |
| 2 | agent | runs `preview.sh`: snapshot + sha256, evaluates every sample user, clones the environment, applies the change in the clone, evaluates again, deletes the clone | `environment list`, `flag get`, `eval --identity --trait`, `environment clone`, `flag update`, `environment delete` |
| 3 | agent | commits `flagchanges/<id>.json` on a branch and opens a PR with the who-flips table | — (`git`, `gh`) |
| 4 | human | reviews and merges: **the merge is the approval** | — |
| 5 | agent | runs `apply.sh <id>`: refuses unless merged (exit 2) or if the flag drifted (exit 3), applies, re-checks all users against the table (exit 4 on mismatch), writes a revert file | `flag get`, `eval`, `flag update` |
| 6 | anyone | `revert.sh <id>`: refuses on drift, restores the snapshot | `flag update` / `flag delete --segment` |

Tested with **Claude Code** on **claude-opus-5-5** (interactive, and headless with `claude -p`). The skill follows the
[agentskills.io](https://agentskills.io/specification) format and passes `skills-ref validate`.

## How it works

```
 you ──"turn on X for pro users"──▶ Claude Code + skills/flipside/SKILL.md
                                         │
                 ┌───────────────────────┼─────────────────────────────┐
                 ▼                       ▼                             ▼
            preview.sh               apply.sh <id>                revert.sh <id>
  snapshot+hash, eval users,   gh pr view: MERGED?            hash == after_hash?
  clone env → change copy →    re-hash == before_hash?        restore snapshot
  eval users → delete copy     apply, re-eval, write revert
                 │                       │                             │
                 └──────── flagsmith CLI v2 (bash + jq, no LLM) ───────┘
                                         │
                       self-hosted Flagsmith API + Postgres (Docker, :8000)

   git / gh ◀──▶ GitHub PR (flagchanges/<id>.json, table in the PR body; merge = approval)
```

- **Before** = each sample user evaluated in the real environment.
- **After** = the same users evaluated in a **temporary clone** of the environment with the change applied, so
  Flagsmith's own engine (segments included) computes the result. The clone is deleted when the script exits.
- **Drift** = the sha256 of the normalised flag state (enabled, value, override counts, the targeted segment
  override) at preview time, compared again at apply time. Any difference prints a `DRIFT:` line per field and exits 3.
  apply then re-evaluates every sample user and compares with the PR's "before" column, which catches edits the
  hash can't see (for example another segment's override toggled): `DRIFT: user alice was OFF, now ON. Refusing.`
- apply reads the change file **from the PR's merge commit**, so what runs is what was reviewed.

Plain-language walkthrough of every script: [`docs/EXPLAIN.md`](docs/EXPLAIN.md).

## How Flagsmith is used
Every command below is recorded in [`skills/flipside/references/cli-cheatsheet.md`](skills/flipside/references/cli-cheatsheet.md), run against self-hosted Flagsmith.

| Flagsmith CLI command | Why |
|---|---|
| `flagsmith login` / `flagsmith init` | OAuth login to the self-hosted instance (keychain) and binding the repo to a project. No API key in files. |
| `flagsmith environment list --json` | resolve an environment name to its key |
| `flagsmith flag get <f> [--segment s] --json --jq …` | the snapshot that gets hashed for drift detection |
| `flagsmith eval <f> --identity <id> --trait k=v --jq …` | evaluate each sample user transiently (no identity is persisted) |
| `flagsmith environment clone` / `environment delete` | throwaway copy for computing "after" with Flagsmith's own engine |
| `flagsmith flag update <f> --enable/--disable/--value/--segment --yes` | the actual change, only in apply/revert (and in the scratch copy) |
| `flagsmith flag delete <f> --segment s --yes` | revert of a newly created segment override |
| `flagsmith segment create` / `feature create` | demo seed only |

## Setup from a clean clone
Requires Docker, `jq`, `git`, `gh` (logged in), and the Flagsmith CLI v2 (`brew install Flagsmith/tap/flagsmith`). All free.

```bash
git clone https://github.com/Anurag7010/flipside && cd flipside
make up                      # self-hosted Flagsmith at http://localhost:8000 (Postgres only)
# In the browser: open http://localhost:8000, create the first account.
flagsmith --api-url http://localhost:8000 login   # the printed link says :8080 — change it to :8000
flagsmith --api-url http://localhost:8000 init    # creates/binds a project and the Development environment
make seed                    # segment pro-users, flags new-checkout and checkout-banner (idempotent)
make test                    # live checks: preview changes nothing, scratch env cleaned, apply with no PR refused
make demo                    # prints a who-flips table
```

Then, with the repo pushed to your own GitHub remote, ask Claude Code:
*"Use the flipside skill: turn on new-checkout for pro-users in Development."*

## Verified results
| # | Criterion | Evidence |
|---|---|---|
| AC1 | compose up healthy; seed idempotent | `STATUS.md` 15:33, 16:03 |
| AC2 | 10-row table; flag state unchanged after preview | `STATUS.md` 16:03, `make test` |
| AC3 | PR with the table in its body | PR #1, #2, #3 |
| AC4 | apply on an unmerged PR exits non-zero | `NOT MERGED: PR #1 is OPEN. Refusing.` exit 2 |
| AC5 | apply after merge; re-eval matches table | `verified: 10/10 users match the PR table` |
| AC6 | dashboard edit → apply refuses | `DRIFT: default.value was "Classic checkout", now "Hand Edit". Refusing.` exit 3 |
| AC7 | `skills-ref validate skills/flipside` | `Valid skill: skills/flipside` (skills-ref @ 83021e2) |
| AC8 | token count of a full propose run | see below |

### Token efficiency (T4)
A headless run, `claude -p "Use the flipside skill …: set checkout-banner to 'Faster checkout' in Development. Propose only …" --output-format json`,
opened PR #3 on its own: **9 turns, 2,052 output tokens, 37,315 non-cached input tokens** (16 input + 35,247 cache creation),
plus 306,271 cache-read tokens. Model: claude-opus-5-5. Numbers are from the run's JSON `usage` field.
INFERRED: most cache-read tokens are Claude Code's own system prompt and tools, re-read each turn. The scripts keep
output small on purpose: one fixed-format line per user, `--jq` everywhere, no JSON dumps.

## How Flipside differs from nearby projects
Honest note: these were judged from their public descriptions; their READMEs were not all read in full.

| Project | What it does (from its description) | Difference |
|---|---|---|
| [FlagGate](https://github.com/amanrane28coder/FlagGate) | approval + audit service for self-hosted Flagsmith (Track 3) | a service with its own approval flow. Flipside is a skill; the approval is a normal GitHub merge, and the PR shows per-user impact. |
| [flagshots](https://github.com/CamDuncalfe/flagshots) | GitHub Action that screenshots the app in each flag variant on a PR | shows what the UI looks like. Flipside shows *who* gets each state, and applies the change itself with drift refusal. |
| flagguard (somcpp) | PR-to-production agent | Flipside's distinct parts are the who-flips table, refusal on drift, and one-command revert, all through the Flagsmith CLI. |

Also in the same space: flagtrail, flagsmith-slack-approvals and others (approvals/audit services).

## Limitations
- The table covers **sample users** (`demo/samples.json`, simulated), not your whole user base. Point `FLIPSIDE_SAMPLES` at a file of representative users.
- Supported changes: on/off, a string value, and one segment override. Not previewed: percentage splits, multivariate weights, identity overrides.
- Drift is checked at apply time, through the state hash and the sample users. A change that affects no sample user and no hashed field
  (e.g. an identity override's value for a non-sample user) is not caught, and neither is a change in the fraction of a second between the check and the write.
- revert restores enabled and value, not a segment override's priority; if priority changed, revert reports PARTIAL (exit 4).
- revert cannot restore a `null` value after a value change (marked `shortcut:` in `revert.sh`).
- A solo GitHub account can't approve its own PR, so **merge counts as approval**. Use branch protection on teams.
- Tested on macOS with Flagsmith CLI v2.0.0 and the `flagsmith:latest` Docker image on 2026-11-29.

## AI tool use
Built with Claude Code. The author reviewed the code and can explain every line (see `docs/EXPLAIN.md`).
There are no LLM calls in the scripts.

## Roadmap
- GitHub Action that re-runs `preview.sh` on PRs touching `flagchanges/` and posts the table (needs a Flagsmith reachable from CI).
- Staged rollouts: a percentage override ramped through successive PRs (10 → 50 → 100), each with its own table.
- HMAC-verified webhook receiver that alerts on drift as it happens.
- Run the app's tests under the proposed state with the SDK's offline local-file mode, and add pass/fail to the PR.
- Load sample users from real identities (opt-in) instead of a static file.

## License
MIT
