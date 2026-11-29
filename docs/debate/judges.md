# Judges (fresh panel, 29 Nov 2026)

## 1. Prior art (GitHub API repo search, verified 29 Nov)
Combination / matrix testing:
- **Aviral02git/FlagProof** (2026-11-17): "Test feature-flag combinations in a real browser, run approval-gated Flagsmith experiments". This collides directly with B. https://github.com/Aviral02git/FlagProof
- **CamDuncalfe/flagshots** (2026-11-26): a GitHub Action that screenshots the app in each flag variant on the PR. https://github.com/CamDuncalfe/flagshots
- ayushagarwalhere/headcount (11-27): boots OSS Flagsmith in CI per PR. Ivan825/petri (11-28): a CI check. somcpp/flagguard (11-27): PR-to-production agent.
- I found no generic vendor pairwise-flag tool in the search. Search coverage is shallow (U).

Track 4 skills since 1 Nov (crowded, at least 9): Souravrajvi0/flagsync, Suryansh00769/flagsmith-safe-rollout-skill, xmjunior/release-sentinel-flagsmith-skill, devanshuK45/flagsmith-flag-debt-skill, dunoil/flagsmith-prove-it-skill, shahaman098/flagsmith-release-check, ULLAS-7/flagsmith-why, Aqaboos/flagsmith-toggle-guard, codedbyasim/flag-offline-shield (all at github.com/<name>). None found is a "PR-as-change-request with a who-flips table" skill. That rests on the descriptions only (U).

## 2. Offline mode
Verified. Python: `LocalFileHandler(environment_document_path)` passed as `offline_handler`. Node: `offlineMode: true`, `offlineHandler: new LocalFileHandler('./flagsmith.json')`. Source: https://docs.flagsmith.com/clients/server-side. So C's and B's "test against a modified env document" works, but only if the target app uses the server-side SDK and lets offline mode be injected.

## 3. Scores (equal weights)
| | Use of Flagsmith | Impact | Creativity | Demo | **Sum /40** | Track fit | 90-min | Zero-cost |
|---|---|---|---|---|---|---|---|---|
| A flag-pr | 7 | 6 | 6 | 7 | **26** | T4 8 | PASS | PASS |
| B flagmatrix | 6 | 7 | 3 | 8 | **24** | T3 7 | PASS (tight) | PASS |
| C master | 8 | 7 | 7 | 5 | **27** | T4 7 / T3 6 | FAIL | PASS |

Notes:
- A: the who-flips table via `evaluate` is the clearest Flagsmith-native diff. The form is novel but the track is saturated.
- B: FlagProof already claims "test flag combinations", and flagshots does per-variant checks on PRs. The demo grid is strong, but it looks like a copy. It also uses Flagsmith lightly (only the document export).
- C: it scores highest on paper, but it is two products (A plus B) in 90 minutes. The test-run half depends on the target repo's SDK wiring. Telling both stories in under 3 minutes muddies the demo, and entering three tracks dilutes the pitch.

## 4. Verdict
- **Winner: A (flag-pr)**, entered in T4. Add C's test-run step as a stretch goal only if `preview.sh` and `apply.sh` are working by minute 60, and only against the bundled sample app running in offline mode.
- **Fallback: B**, but only if it pivots away from FlagProof. For example: CLI-only, runs the existing unit tests (not a browser), and reports the minimal breaking pair.
- **Why A could be wrong:** Track 4 got 9 or more Flagsmith skills in 4 days. A who-flips table posted as a PR comment may look thin next to flagshots and flagguard, which already put Flagsmith into PRs, so judges may not see it as distinct.
