# Review panel: four proposals (29 Nov 2026)

Tags: **V** = verified this session (URL given) · **I** = inferred · **U** = unknown.

## Prior-art findings (fresh searches)

**(a) OFREP.** Issue #3617, "Implement OpenFeature OFREP", still exists. Its status and comments could not be read: the API was blocked and the page fetch showed no metadata (U). No native OFREP support is documented (V, https://docs.flagsmith.com/clients/openfeature). **A Toggle Wars OFREP bridge already exists:** `baggarwal8799/opensmith`, created 2026-11-28. It is "OpenFeature (OFREP) for self-hosted Flagsmith: any language, no Flagsmith SDK". It is entered in Track 3 and Track 1, has demos in Node, Python, Go, .NET and the browser, and claims 210 tests and ETag support (V, https://github.com/baggarwal8799/opensmith; https://api.github.com/search/repositories?q=flagsmith+ofrep).

**(b) Governance entries created since 1 Nov (V, from api.github.com/search/repositories with the queries flagsmith+approval / +change+request / +audit / +governance / trustgate+flagsmith):**
- `amanrane28coder/FlagGate`: "Approval + audit for self-hosted Flagsmith flag changes. Toggle Wars Track 3." This collides directly with P1.
- `Ayush-e4/flagtrail`: "Tamper-evident, verifiable audit trail for self-hosted Flagsmith". This takes P1's hash-chain angle.
- `Princechhikara899/flagsmith-slack-approvals`: request a flip in Slack, a teammate approves.
- `RamSuryaCH/flag-launch`: an approval-gated Flag Steward agent.
- `Akshat0908/FlagRescue`: approval plus change receipts.
- `Your-high-lord/flagpilot-flagsmith-agent` and `vishwanath-24/flag-gate`: approval or policy gating.
- `AbhiDevLab/FlagLens` and `devanshi-54/flagsmith-governance-agent`: governance.
- `arnabdas1999/TrustGate`: replays agent behaviour after a flag change. It does not do approvals.

The READMEs of FlagGate, flagtrail and slack-approvals were rate-limited, so I judged them by their descriptions only. I found no PR-as-change-request skill, but I did not search skill repos exhaustively (U).

## Feasibility checks

- **Environment webhooks:** they are documented under Environment settings and send `FLAG_UPDATED` with `changed_by`, `previous_state`/`new_state` and `X-Flagsmith-Signature` HMAC (V, https://docs.flagsmith.com/administration-and-security/platform-configuration/environment-settings). The OSS code also emits `FLAG_DELETED` and `NEW_VERSION_PUBLISHED` (V, https://hookdeck.com/webhooks/platforms/guide-to-flagsmith-webhooks-features-and-best-practices). The version-comparison page does not mark them as paid, so I infer they are available on OSS (I). Test this in the first 10 minutes.
- **Admin API writes:** updating a feature state is a single authenticated PATCH, provided the environment has not enabled feature versioning v2 (I). Under v2, writes go through versions, and `NEW_VERSION_PUBLISHED` replaces the simpler path (V, hookdeck). Keep v2 off in the demo.

## Attacks

### P1 Quorum (T3 governance sidecar)
- **Skeptical Judge:** FlagGate already pitches "approval + audit, Track 3" and flagtrail already pitches a tamper-evident audit trail. Quorum would be the third of its kind.
- **Feasibility Engineer:** the plan has a proxy, a scheduler, webhook auto-revert, a hash chain and a UI, which the proposal itself puts at about 5 h. The revert-loop and actor-echo problems will use up the 90 minutes.
- **Prior-Art Hunter:** the only feature left that might be new is webhook-triggered auto-revert of a dashboard edit. I could not confirm it is new, because the competitor READMEs were not read.
- **Target User:** "I'd just buy Enterprise or use Terraform. An auto-revert that fights my teammates is scary."

### P2 ofrep-flagsmith (T3 DX)
- **Skeptical Judge:** opensmith shipped this yesterday with more languages and 210 tests, and it is entered in T3. P2 would arrive as a weaker copy.
- **Feasibility Engineer:** this is the easiest build of the four, at about 300 lines with clear specs, but being easy does not help here.
- **Prior-Art Hunter:** the duplication is verified (link above), so P2 is fatal unless it changes angle.
- **Target User:** "Already exists. Why would I pick yours?"

### P3 Stamp (T2 agent staging and approval)
- **Skeptical Judge:** at least four T2 entries already do approval-gated agents (flag-launch, FlagRescue, flagpilot, flag-gate). Approval out of band through a TTY is a nuance judges will miss in a 3-minute video.
- **Feasibility Engineer:** the CLI, the MCP server, the ledger and the drift watcher are four separate pieces. A cut-down version of the CLI plus a 3-tool MCP server fits in 90 minutes. The drift watcher may not.
- **Prior-Art Hunter:** "the agent cannot forge approval" is the one distinctive claim, and I found no verified prior art for it (U).
- **Target User:** "Useful, but I'd rather the approval happen where my team already works, like GitHub or Slack."

### P4 flagsmith-change-request (T4 skill, also T3)
- **Skeptical Judge:** the approval theme is crowded. P4 differs by using the PR as the change request, the `evaluate --test` who-flips table as the diff, and a before-hash check against drift. Lead with the table.
- **Feasibility Engineer:** a SKILL.md plus three shell scripts is the smallest build of the four. One risk is CLI flag names: check them against `--help`. The other is that approving your own PR on a solo account is not possible, so treat the merge as the approval.
- **Prior-Art Hunter:** no PR-as-change-request skill was found in these searches (U, not exhaustive). Slack-approvals and FlagGate overlap with P4's purpose but not its form.
- **Target User:** "This fits how we already review. The table showing who flips sells it."

## Scores

The four official criteria are equally weighted. Track fit is reported separately.

| | Use of Flagsmith | Impact | Creativity | Demo | **Sum /40** | Track fit | Feasible in 90 min | Zero-cost |
|---|---|---|---|---|---|---|---|---|
| P1 Quorum | 7 | 6 | 3 | 8 | **24** | 7 (T3) | FAIL | PASS |
| P2 OFREP | 7 | 5 | 1 | 7 | **20** | 8 (T3) | PASS | PASS |
| P3 Stamp | 7 | 6 | 4 | 6 | **23** | 7 (T2) | PASS (cut down) | PASS |
| P4 skill | 8 | 6 | 6 | 7 | **27** | 8 (T4) / 6 (T3) | PASS | PASS |

**Top scorer: P4.** Enter it in T4 and T3, and add T2 if the skill drives the agent.

## Pre-mortem for P4
- **The CLI does not match the skill text.** Hallucinated flags, or segment `--weight` behaving differently than written, break the live demo. Mitigation: use only booleans and values, then add one segment override after testing it live, and verify every command in the first 20 minutes.
- **Judges see "another approvals tool."** Mitigation: open the video on the who-flips table and the refusal on drift, not on the PR. In the README, say plainly how it differs from FlagGate and slack-approvals.
- **The GitHub loop eats the time.** The `gh` setup, a solo account that cannot approve its own PR, and a merge-to-apply hook all take time. Mitigation: treat merge as approval, run `apply.sh` by hand after `gh pr view --json state`, and skip CI.
