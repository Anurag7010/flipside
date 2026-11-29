# Toggle Wars: Phase 2, Debate and Choice

Written 29 Nov 2026 at 15:12 IST. Your stop is 19:00, so about **3 h 48 min** remain. The official deadline is 20:00.

**How the debate ran.** Four proposers worked independently on a cheaper model. One panel agent then played all four critics; those were simulated roles inside one agent, not four separate agents. The critic panel did fresh prior-art searches. All four proposers then wrote one rebuttal each. Finally, a separate judging panel that had not proposed anything re-scored the finalists after a second prior-art check. The raw files are in `research/debate/`.

## Recommendation

**Build `flag-pr`. Enter it in Track 4 as the main track, and also in Track 3 and Track 2.**

`flag-pr` is an Agent Skill. When you ask the coding agent to change a flag on your self-hosted Flagsmith, it does not flip the flag directly. It opens a pull request instead. The PR shows a **who-flips table**: for 10 named sample users, it shows each user's flag state before and after the change, using `flagsmith evaluate`. The change is applied only after the PR is merged. Before applying, the skill checks the flag's current state against the state it recorded when it wrote the PR (a *before-hash*). If someone has changed the flag since then, it refuses to apply. It also leaves a one-command revert.

**Margins are thin.** The winner scored 26/40, the fallback 24/40. Every area we looked at already has entries. This choice is defensible, but it is not a sure winner.

## Where the agents really disagreed

1. **Governance kept coming back.** Three of the four proposers independently chose "approvals and audit for free OSS Flagsmith". That shows the need is real, but it also predicts crowding. The prior-art check confirmed at least nine such entries, including FlagGate, flagtrail, flagsmith-slack-approvals, flag-launch, FlagRescue and flag-gate. The two Track 3 and Track 2 governance proposers withdrew.
2. **OFREP was a strong idea, but it already exists.** Proposer 2's OFREP gateway answers an open Flagsmith feature request (#3617). However, `baggarwal8799/opensmith` shipped the same thing on 28 Nov, with five languages and a claimed 210 tests. Proposer 2 withdrew it and replaced it with *flagmatrix*.
3. **The combined idea versus the deadline.** The synthesizer's combined idea, PR plus who-flips plus running your tests under the new flag state, scored highest on paper at 27/40. The judges failed it on feasibility: it is really two builds, and it makes a 3-minute story harder to tell. The test-run part is now a stretch goal.

## Scores (fresh judges; the four official criteria are weighted equally)

| Idea | Flagsmith use | Impact | Creativity | Demo | **/40** | Track fit | 90-min build | Zero cost |
|---|---|---|---|---|---|---|---|---|
| **A flag-pr** (T4 + T3/T2) | 7 | 6 | 6 | 7 | **26** | T4 8 · T3 6 | PASS | PASS |
| B flagmatrix (T3) | 6 | 7 | 3 | 8 | 24 | T3 7 | PASS (tight) | PASS |
| C combined (A + test-run) | 8 | 7 | 7 | 5 | 27 | T4 7 · T3 6 | **FAIL** | PASS |
| P1 Quorum, governance sidecar (T3) | 7 | 6 | 3 | 8 | 24 | T3 7 | **FAIL** | PASS |
| P3 Stamp, agent approval (T2) | 7 | 6 | 4 | 6 | 23 | T2 7 | PASS (cut) | PASS |
| P2 OFREP gateway (T3) | 7 | 5 | 1 | 7 | 20 | T3 8 | PASS | PASS |

The first round of scores came from the critic panel and the second from the fresh judges. C and P1 are disqualified by the feasibility rule. **Top three:** A, B, P3.

## The final idea

**Plain version:** "Change a feature flag the way you change code. The agent proposes it as a PR that shows exactly which users flip, a human merges, and the skill applies the change safely and can roll it back."

- **User.** A small team running self-hosted OSS Flagsmith. They let Claude Code edit flags, and they want a review step. The OSS edition has no Change Requests; that feature is paid (VERIFIED, [version comparison](https://docs.flagsmith.com/version-comparison)).
- **How Flagsmith is central.** CLI v2 does all the work: `flag get --json --jq` takes the snapshot, `evaluate --identity --trait` builds the who-flips table, and `flag update/enable` applies the change. Self-hosted is reached via `--api-url`. Everything goes through `git` and `gh`.
- **Demo moment, the first 10 seconds.** The video opens on the PR comment, for example: "`new-checkout` → ON for plan=pro: alice off→on, bob unchanged… 3 of 10 flip." The PR is merged, and the dashboard flips. Next, the flag is edited by hand. Then the skill refuses to apply: "drift detected". Finally, one command reverts.
- **MVP (90 min).** `SKILL.md` (≤150 lines) plus `preview.sh` and `apply.sh`. Booleans and values only, no segment weights. A merged PR counts as the approval. A demo repo with `samples.json`. It must pass `skills-ref validate`. The token count of the demo run is recorded.
- **Stretch goals, in order.** (1) A webhook receiver that verifies the HMAC signature and alerts on drift (from P1's rebuttal). (2) Running the sample app's tests in offline mode under the proposed flag state (from C).

## Why A beats the others

- It is the **only finalist with no direct prior art found**. That check was not exhaustive; repos were judged from descriptions, and reports of nearby entries (flagshots, flagguard) bring Flagsmith into PRs in other ways.
- It is the **smallest build**: shell scripts and Markdown. That matters most here, because you have 90 minutes and no Flagsmith experience.
- It **scores in three tracks**. Track 4: a complete job, token efficiency, creative CLI use, production safety. Track 3: self-hosted and reusable. Track 2: a human approves changes.

## Why Track 4 as the main track, not Track 3

You asked for Track 3 unless the evidence clearly favoured another track. Here it does:

- The only Track 3 idea that stayed feasible, flagmatrix, is less original (3/10 for creativity) because FlagProof already exists.
- The Track 3 governance space is the most crowded area in the whole hackathon.
- flag-pr can still be **entered in Track 3**. It runs on self-hosted Flagsmith and ships a `docker compose` plus a seed script that anyone can reuse.

So you can still compete for the Track 3 PS5 + GTA 6 bundle without making your idea weaker. That eligibility comes from the rules page, which says a project can enter several tracks (VERIFIED, [rules](https://www.wemakedevs.org/hackathons/flagsmith/rules)). How judges assign tracks when the form has no track selector is UNKNOWN. We should state the tracks in the "What did you build" field.

## Prizes (shown for information; the decision is based on idea strength)

| Track | Prize |
|---|---|
| T1 | $2,000 (not a candidate) |
| T2 | $1,000 |
| T3 | PS5 + GTA 6 bundle |
| T4 | $500, plus a merge into the official skills repo. The repo was not found (UNKNOWN). |

## Pre-mortem for A

**Why it could lose**

Track 4 is crowded: the judges found about 9 Flagsmith skills created in the last 4 days. Next to entries like flagshots or flagguard, a who-flips table could look thin.

- *Mitigation:* lead with the drift-refusal and revert. Those are the production-safety points Track 4 is judged on. In the README, say exactly how flag-pr differs from those entries.

**What breaks in the demo**

1. The skill text does not match the actual CLI flags.
   - *Mitigation:* check every command against `--help` and a live instance in the first 20 minutes.
2. `evaluate` might not support local identities on self-hosted the way the docs suggest.
   - *Mitigation:* fall back to `flagsmith api --sdk` and `POST /identities/`.
3. GitHub will not let a solo account approve its own PR.
   - *Mitigation:* treat merge as the approval.

**Cut order if time runs short**

1. Stretch goals.
2. The revert command (keep the generated revert file).
3. Value flags (keep booleans only).

Never cut the who-flips table or the drift check.

## Main reason this could be wrong

The scores are close: 26 vs 24, judged by models from repo descriptions. A human judge might find flagmatrix's red/green test grid more impressive in a video than a PR comment.

## Fallback

**B, flagmatrix**, reshaped to be CLI-only so it differs from FlagProof. You run `flagmatrix -- npm test`. It reads the environment document from self-hosted Flagsmith, generates pairwise combinations of flag states, and runs your tests in SDK offline mode for each one. It then reports the smallest pair of flags that breaks your tests. Switch to it only if, by **16:30**, the CLI cannot evaluate identities against self-hosted Flagsmith.

## Sources

[rules](https://www.wemakedevs.org/hackathons/flagsmith/rules) · [overview](https://www.wemakedevs.org/hackathons/flagsmith) · [version comparison](https://docs.flagsmith.com/version-comparison) · [server-side SDKs and offline mode](https://docs.flagsmith.com/clients/server-side) · https://github.com/baggarwal8799/opensmith · https://github.com/amanrane28coder/FlagGate · Aviral02git/FlagProof · CamDuncalfe/flagshots · somcpp/flagguard. Full search logs are in `research/debate/panel.md` and `judges.md`.
