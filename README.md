<div align="center">

# Flipside

### See who's on the flip side before you flip.

An [Agent Skill](https://agentskills.io/specification) that turns a Flagsmith flag change into a GitHub pull request<br>
showing **exactly which users flip**, applied only after a human merges.

[![Track 4: Flagsmith Agent Skills](https://img.shields.io/badge/Toggle%20Wars-Track%204%3A%20Agent%20Skills-3ddc97?style=flat-square)](#the-skill-start-to-finish)
[![Self-hosted Flagsmith](https://img.shields.io/badge/Flagsmith-self--hosted%20OSS-5c3aff?style=flat-square)](https://github.com/Flagsmith/flagsmith)
[![Flagsmith CLI v2](https://img.shields.io/badge/Flagsmith%20CLI-v2-0b0f14?style=flat-square)](#how-flagsmith-is-used)
[![License: MIT](https://img.shields.io/badge/license-MIT-lightgrey?style=flat-square)](LICENSE)

**[▶ Watch the demo (2:03)](https://youtu.be/ZAGonDEh0zM)** · [How it works](#how-it-works) · [Setup](#setup-from-a-clean-clone) · [Verified results](#verified-results) · [Plain-language walkthrough](docs/EXPLAIN.md)

<img src="docs/img/workflow-hero.png" alt="How Flipside works: agent → preview.sh → pull request → human merge → apply.sh" width="860">

</div>

---

## Why

Flagsmith lists **change requests, scheduling, RBAC and audit logs as paid features**
([version comparison](https://docs.flagsmith.com/version-comparison)). On a self-hosted open-source instance, anyone with a
key, including your AI agent, can flip production instantly, and nobody sees who will be affected.

**Flipside puts a pull request in between:**

| Guarantee | What it means |
|---|---|
| **Who flips** | Every proposed change comes with a table of which users see something different, computed by Flagsmith itself. |
| **Human approval** | Nothing changes until a teammate merges the PR. The merge *is* the approval. |
| **Drift refusal** | If anyone touched the flag after the preview, apply refuses and names the exact field. |
| **One-command revert** | Every apply writes a revert file; `revert.sh <id>` restores the exact snapshot. |

---

## What it looks like

You tell Claude Code: *"turn on new-checkout for pro users in Development."* Instead of flipping it, the agent opens a PR:

```text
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

```text
PR #1 merged at 2026-11-29T10:48:38Z
no drift (hash 291a6901e2c0)
applied: new-checkout in Development → segment:pro-users=on
revert file: flagchanges/new-checkout-20261129161716.revert.json
verified: 10/10 users match the PR table
```

If someone edited the flag in the dashboard after the PR was opened, apply refuses:

```text
PR #2 merged at 2026-11-29T10:48:42Z
DRIFT: default.value was "Classic checkout", now "Hand Edit". Refusing.
```

> [!NOTE]
> All output above is real output from this repo's runs (see [`STATUS.md`](STATUS.md)). The 10 users are **simulated** sample identities.

<table>
  <tr>
    <th width="33%">The PR shows who flips</th>
    <th width="33%">Drift → apply refuses</th>
    <th width="33%">One-command revert</th>
  </tr>
  <tr>
    <td><img src="docs/img/t4-2-who-flips-pr.png" alt="PR #5 table: alice, chen and gus flip OFF→ON"></td>
    <td><img src="docs/img/t4-3-drift-refused.png" alt="apply.sh refuses with DRIFT and exit 3"></td>
    <td><img src="docs/img/revert.png" alt="revert.sh restores the pre-apply snapshot"></td>
  </tr>
</table>

<sub>Frames from the demo video. The terminal footage is real <code>vhs</code> recordings; the PR card shows the real body of <a href="https://github.com/Anurag7010/flipside/pull/5">PR #5</a>.</sub>

---

## The skill, start to finish

| Step | Who | What happens | Flagsmith CLI used |
|:---:|---|---|---|
| **1** | you | *"turn on new-checkout for pro users in Development"* | — |
| **2** | agent | `preview.sh`: snapshot + sha256, evaluate every sample user, clone the environment, apply the change **in the clone**, evaluate again, delete the clone | `environment list` · `flag get` · `eval --identity --trait` · `environment clone` · `flag update` · `environment delete` |
| **3** | agent | commit `flagchanges/<id>.json` on a branch, open a PR with the who-flips table | — (`git`, `gh`) |
| **4** | human | review and merge: **the merge is the approval** | — |
| **5** | agent | `apply.sh <id>`: refuse unless merged (exit 2) or on drift (exit 3), apply, re-check every user against the table (exit 4 on mismatch), write a revert file | `flag get` · `eval` · `flag update` |
| **6** | anyone | `revert.sh <id>`: refuse on drift, restore the snapshot | `flag update` · `flag delete --segment` |

Tested with **Claude Code** on **claude-opus-5-5**, interactive and headless (`claude -p`). The skill follows the
[agentskills.io](https://agentskills.io/specification) format and passes `skills-ref validate`.

---

## How it works

```text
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

- **Before:** each sample user evaluated in the real environment.
- **After:** the same users evaluated in a **temporary clone** of the environment with the change applied, so Flagsmith's own
  engine (segments included) computes the result. The clone is deleted when the script exits.
- **Drift:** the sha256 of the normalised flag state (enabled, value, override counts, the targeted segment override) at preview
  time, compared again at apply time. Any difference prints a `DRIFT:` line per field and exits 3. Apply then re-evaluates every
  sample user against the PR's "before" column, which catches edits the hash can't see (for example another segment's override
  toggled): `DRIFT: user alice was OFF, now ON. Refusing.`
- **What runs is what was reviewed:** apply reads the change file from the **PR's merge commit**, not the working tree.

Every script, function by function, in plain language: [`docs/EXPLAIN.md`](docs/EXPLAIN.md)

---

## How Flagsmith is used

Every command is recorded in [`skills/flipside/references/cli-cheatsheet.md`](skills/flipside/references/cli-cheatsheet.md) and was run against self-hosted Flagsmith.

| Flagsmith CLI command | Why |
|---|---|
| `flagsmith login` / `flagsmith init` | OAuth login to the self-hosted instance (keychain) and binding the repo to a project. No API key in files. |
| `flagsmith environment list --json` | Resolve an environment name to its key. |
| `flagsmith flag get <f> [--segment s] --json --jq …` | The snapshot that gets hashed for drift detection. |
| `flagsmith eval <f> --identity <id> --trait k=v --jq …` | Evaluate each sample user transiently (no identity is persisted). |
| `flagsmith environment clone` / `environment delete` | Throwaway copy for computing "after" with Flagsmith's own engine. |
| `flagsmith flag update <f> --enable/--disable/--value/--segment --yes` | The actual change, only in apply/revert (and in the scratch copy). |
| `flagsmith flag delete <f> --segment s --yes` | Revert of a newly created segment override. |
| `flagsmith segment create` / `feature create` | Demo seed only. |

---

## Setup from a clean clone

**Requires:** Docker, `jq`, `git`, `gh` (logged in), and the Flagsmith CLI v2 (`brew install Flagsmith/tap/flagsmith`). All free.

```bash
git clone https://github.com/Anurag7010/flipside && cd flipside
make up      # self-hosted Flagsmith at http://localhost:8000 (Postgres only)
# In the browser: open http://localhost:8000 and create the first account.
flagsmith --api-url http://localhost:8000 login   # the printed link says :8080; change it to :8000
flagsmith --api-url http://localhost:8000 init    # creates/binds a project and the Development environment
make seed    # segment pro-users, flags new-checkout and checkout-banner (idempotent)
make test    # live checks: preview changes nothing, scratch env cleaned, apply with no PR refused
make demo    # prints a who-flips table
```

Then, with the repo pushed to your own GitHub remote, ask Claude Code:

> *"Use the flipside skill: turn on new-checkout for pro-users in Development."*

---

## Verified results

| # | Criterion | Evidence |
|:---:|---|---|
| AC1 | compose up healthy; seed idempotent | `STATUS.md` 15:33, 16:03 |
| AC2 | 10-row table; flag state unchanged after preview | `STATUS.md` 16:03, `make test` |
| AC3 | PR with the table in its body | PR #1, #2, #3, #5 |
| AC4 | apply on an unmerged PR exits non-zero | `NOT MERGED: PR #1 is OPEN. Refusing.` → exit 2 |
| AC5 | apply after merge; re-eval matches table | `verified: 10/10 users match the PR table` |
| AC6 | dashboard edit → apply refuses | `DRIFT: default.value was "Classic checkout", now "Hand Edit". Refusing.` → exit 3 |
| AC7 | `skills-ref validate skills/flipside` | `Valid skill: skills/flipside` (skills-ref @ 83021e2) |
| AC8 | token count of a full propose run | see below |

### Token efficiency

A headless run opened [PR #3](https://github.com/Anurag7010/flipside/pull/3) on its own:

| Turns | Output tokens | Non-cached input | Cache-read | Model |
|:---:|:---:|:---:|:---:|:---:|
| 9 | **2,052** | 37,315 <sub>(16 input + 35,247 cache creation)</sub> | 306,271 | claude-opus-5-5 |

<sub>Command: <code>claude -p "Use the flipside skill …: set checkout-banner to 'Faster checkout' in Development. Propose only …" --output-format json</code>. Numbers are from the run's JSON <code>usage</code> field.
INFERRED: most cache-read tokens are Claude Code's own system prompt and tools, re-read each turn. The scripts keep output small on purpose:
one fixed-format line per user, <code>--jq</code> everywhere, no JSON dumps.</sub>

---

## Limitations

> [!WARNING]
> - The table covers **sample users** (`demo/samples.json`, simulated), not your whole user base. Point `FLIPSIDE_SAMPLES` at a file of representative users.
> - Supported changes: on/off, a string value, and one segment override. Not previewed: percentage splits, multivariate weights, identity overrides.
> - Drift is checked at apply time, through the state hash and the sample users. A change that affects no sample user and no hashed field
>   (e.g. an identity override's value for a non-sample user) is not caught, and neither is a change in the fraction of a second between the check and the write.
> - Revert restores enabled and value, not a segment override's priority; if priority changed, revert reports PARTIAL (exit 4).
> - Revert cannot restore a `null` value after a value change (marked `shortcut:` in `revert.sh`).
> - A solo GitHub account can't approve its own PR, so **merge counts as approval**. Use branch protection on teams.
> - Tested on macOS with Flagsmith CLI v2.0.0 and the `flagsmith:latest` Docker image on 2026-11-29.

<details>
<summary><b>How Flipside differs from nearby projects</b></summary>

<br>

Honest note: these were judged from their public descriptions; their READMEs were not all read in full.

| Project | What it does (from its description) | Difference |
|---|---|---|
| [FlagGate](https://github.com/amanrane28coder/FlagGate) | Approval + audit service for self-hosted Flagsmith | A service with its own approval flow. Flipside is a skill; the approval is a normal GitHub merge, and the PR shows per-user impact. |
| [flagshots](https://github.com/CamDuncalfe/flagshots) | GitHub Action that screenshots the app in each flag variant on a PR | Shows what the UI looks like. Flipside shows *who* gets each state, and applies the change itself with drift refusal. |
| flagguard (somcpp) | PR-to-production agent | Flipside's distinct parts are the who-flips table, refusal on drift, and one-command revert, all through the Flagsmith CLI. |

Also in the same space: flagtrail, flagsmith-slack-approvals and others (approvals/audit services).

</details>

<details>
<summary><b>Roadmap</b></summary>

<br>

- GitHub Action that re-runs `preview.sh` on PRs touching `flagchanges/` and posts the table (needs a Flagsmith reachable from CI).
- Staged rollouts: a percentage override ramped through successive PRs (10 → 50 → 100), each with its own table.
- HMAC-verified webhook receiver that alerts on drift as it happens.
- Run the app's tests under the proposed state with the SDK's offline local-file mode, and add pass/fail to the PR.
- Load sample users from real identities (opt-in) instead of a static file.

</details>

<details>
<summary><b>AI tool use</b></summary>

<br>

Built with Claude Code. The author reviewed the code and can explain every line (see [`docs/EXPLAIN.md`](docs/EXPLAIN.md)).
There are no LLM calls in the scripts. The demo video was made with Remotion and an ElevenLabs voice (script: [`video/script.md`](video/script.md)).

</details>

---

<div align="center">
<sub>MIT License · Built for Toggle Wars (Flagsmith × WeMakeDevs), Track 4: Flagsmith Agent Skills</sub>
</div>
