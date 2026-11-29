# Flipside, explained in plain language

## The idea in one paragraph
Open-source Flagsmith has no "change requests": anyone (or any AI agent) with a key can flip a flag in
production immediately. Flipside puts a pull request in between. Before anything changes, it shows a table
of which users would see something different. A human merges the PR to approve. Only then does a script
apply the change, and only if nobody touched the flag since the table was made. Every apply saves a file
that undoes it.

## The files
| File | What it is |
|---|---|
| `skills/flipside/SKILL.md` | Instructions Claude Code reads: which script to run when, and what to do on each exit code. |
| `skills/flipside/scripts/lib.sh` | Shared helpers used by the three scripts (below). |
| `skills/flipside/scripts/preview.sh` | Builds the who-flips table and writes `flagchanges/<id>.json`. Changes nothing. |
| `skills/flipside/scripts/apply.sh` | After merge: checks merged, checks drift, applies, verifies, writes the revert file. |
| `skills/flipside/scripts/revert.sh` | Puts the flag back the way it was before apply. |
| `demo/samples.json` | 10 made-up (SIMULATED) users with a `plan` and `country`. |
| `demo/seed.sh` | Creates the demo segment `pro-users` and flags `new-checkout`, `checkout-banner`. Skips what exists. |
| `scripts/test.sh` | Live checks (`make test`). |
| `flagchanges/` | One JSON file per proposed change, plus `<id>.revert.json` after it is applied. |

## lib.sh, function by function
- **`env_key <name>`**: asks Flagsmith for the environment list and returns that environment's client key.
  If it is not found, the script stops. This matters: if the key were empty, the CLI would silently use the
  environment in `flagsmith.json`, and a preview could write to the real environment.
- **`state <key> <feature> [segment]`**: reads the flag (`flag get --json`) and keeps only the fields a change
  can touch: `enabled`, `value`, the number of segment and identity overrides, and, for a segment change,
  that segment's override (or `null` if there is none). It prints them as one line of JSON with sorted keys,
  so the same state always gives the same text.
- **`hash`**: sha256 of that text. Same state → same hash; any field changes → different hash.
- **`drift <old> <new>`**: flattens both JSONs into `path = value` pairs and prints
  `DRIFT: <path> was X, now Y. Refusing.` for each pair that differs.
- **`set_flag`**: turns (enabled, value, segment) into one `flagsmith flag update ... --yes` call.
- **`evaluate <key> <feature>`**: for each sample user, runs
  `flagsmith eval <feature> --identity <id> --trait plan=pro ...`. This asks Flagsmith's own engine what that
  user would get. The CLI evaluates these transiently: no identity is saved (checked: identity count stays 0).
- **`table` / `print_table`**: pairs before/after **by user id** (fails if a user is missing), marks rows that differ with `*`, counts them, and adds a "blast radius" line: for each trait, the values the flipping users have (`plan=pro (all 3)` means every flipping user is pro).
- **`users_drift`**: re-evaluates the sample users and compares with the PR's "before" column.
- If any single `flagsmith eval` fails, `evaluate` exits with an error (macOS bash 3.2 has no `inherit_errexit`, so this is explicit).

## preview.sh step by step
1. Parse the change: `on`, `off`, `value=<text>`, `segment:<name>=on|off`.
2. Find the environment key, take the `state` snapshot, evaluate all users ("before").
3. Clone the environment into a throwaway copy `flipside-scratch-<id>` (`flagsmith environment clone`).
   A `trap` deletes the copy when the script exits, even on error.
4. Check that the copy's key is not the real key, then apply the change **in the copy** and evaluate all users
   again ("after"). So "after" is computed by Flagsmith itself, including segment rules, not by our own code.
5. Re-read the real state; if it changed during the preview, stop.
6. Write `flagchanges/<id>.json`: the change, the before state, `before_hash`, the table, and the PR text.

## apply.sh step by step
1. `gh pr view flipside/<id>`: if there is no PR, or it is not MERGED → print `NOT MERGED`, exit 2.
2. Read the change file **from the merge commit** (`git show <merge-oid>:flagchanges/<id>.json`), so a file edited
   locally after review cannot be applied.
3. Take a fresh `state` and hash it. If it differs from `before_hash` → print the DRIFT lines, exit 3.
   Then re-evaluate every sample user and compare with the PR's "before" column (`users_drift`). This catches edits the
   hash can't see, like another segment's override being toggled (the override *count* stays the same). Mismatch → exit 3.
4. Apply with one `flag update`, then write `<id>.revert.json` holding the after-state hash and the before state.
5. Evaluate the sample users again in the real environment and compare with the PR table. If they differ, exit 4.

## revert.sh
Same drift idea in reverse: the current state must hash to the after-state recorded by apply. Then it restores
the before state. If the segment override did not exist before, it deletes it (`flag delete --segment`).
Finally it checks the state equals the original snapshot.

## Likely judge questions
- **Why not just use Flagsmith Change Requests?** They are not in open-source Flagsmith (paid feature,
  https://docs.flagsmith.com/version-comparison). Flipside targets self-hosted OSS.
- **Are the users real?** No. They are SIMULATED sample identities with traits, evaluated without being saved.
  Swap `demo/samples.json` (or set `FLIPSIDE_SAMPLES`) for a list that represents your real cohorts.
- **How is "after" computed?** By Flagsmith itself, in a temporary clone of the environment, deleted afterwards.
- **What exactly counts as drift?** Any change, since the preview, to the flag's enabled state, its value, its
  number of segment or identity overrides, or the targeted segment's override.
- **What if two PRs touch the same flag?** The first apply changes the state, so the second refuses with DRIFT
  and needs a fresh preview. That is intended.
- **Is it safe if the PR's file is edited after review?** apply.sh reads the file from the merge commit, which is
  exactly what was merged.
- **Does an LLM run inside the scripts?** No. Scripts are bash + jq + the Flagsmith CLI. The only AI is the user's
  Claude Code following SKILL.md.

## Limits (honest)
- The sample table shows sample users, not your whole user base.
- Percentage splits and multivariate weights are not previewed. Only on/off, string values and one segment override.
- Revert cannot restore a value that was `null` before a value change (marked `shortcut:` in revert.sh).
- Drift is checked when apply runs. A change made between the check and the write (a fraction of a second) is not caught,
  nor a change that touches no hashed field and no sample user's result.
- revert does not restore a segment override's priority; it then reports PARTIAL (exit 4).
