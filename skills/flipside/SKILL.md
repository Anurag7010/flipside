---
name: flipside
description: Turns a Flagsmith flag change into a GitHub pull request that shows exactly which (sample) users flip, and applies it only after a human merges the PR. Apply refuses if the flag drifted since the preview, and every apply writes a one-command revert. Use when asked to enable, disable, change the value of, or target a segment with a Flagsmith flag, especially in a shared or production environment, or on self-hosted open-source Flagsmith, which has no built-in change requests.
license: MIT
compatibility: Needs bash, jq, git, gh (authenticated) and the Flagsmith CLI v2 logged in and bound to a project (flagsmith.json).
---

# Flipside

"See who's on the flip side before you flip."

Never change a flag directly with `flagsmith flag update`. Go through this flow instead.
The human's merge of the PR is the approval. Do not merge the PR yourself.

## When to use
The user asks to turn a flag on/off, change its value, or enable it for a segment, e.g.
"turn on new-checkout for pro users in Development".

## 1. Propose (nothing in Flagsmith changes)

Map the request to one change:

| Request | change argument |
|---|---|
| turn on for everyone | `on` |
| turn off for everyone | `off` |
| set the value | `value=<text>` |
| turn on / off for a segment | `segment:<segment-name>=on` / `=off` |

If the segment or feature name is unclear, list them with `flagsmith segment list --json --jq '[.[].name]'`
or `flagsmith feature list --json --jq '[.[].name]'`. Ask the user only if it is still ambiguous.

From the repo root, on an up-to-date `main`:

```bash
skills/flipside/scripts/preview.sh <feature> <environment> <change>
```

It prints one line per sample user (`alice  plan=pro  OFF→ON  *`), a summary ("3 of 10 users flip")
and `id=<id>`. Show the user the summary line. Then open the PR:

```bash
ID=<id from the output>
git switch -c flipside/$ID
git add flagchanges/$ID.json
git commit -m "flipside: $ID"
git push -u origin flipside/$ID
jq -r .pr_body flagchanges/$ID.json | gh pr create --title "flipside: <feature> → <change> (<environment>)" --body-file -
git switch main
```

Give the user the PR URL and stop. Say that a teammate must review and merge it.

## 2. Apply (only after the human merges)

When the user says the PR is merged:

```bash
git switch main && git pull
skills/flipside/scripts/apply.sh <id>
```

| Exit | Meaning | What you do |
|---|---|---|
| 0 | applied; re-evaluation matches the PR table | report the `verified:` line; commit `flagchanges/<id>.revert.json` |
| 2 | `NOT MERGED` | tell the user; do not retry or work around it |
| 3 | `DRIFT: <field> was X, now Y. Refusing.` | someone changed the flag after the preview. Report the DRIFT lines. Offer a fresh preview (new PR); never force the apply |
| 4 | applied, but users differ from the PR table | report the mismatch lines; offer revert |

## 3. Revert

```bash
skills/flipside/scripts/revert.sh <id>
```

It restores the pre-apply state, and it refuses with DRIFT (exit 3) if the flag changed after the apply.

## Rules
- Never run `flagsmith flag update`, `flag delete` or `environment delete` yourself for this flow.
- Never edit a `flagchanges/*.json` file by hand. apply.sh reads it from the merge commit, not from your working tree.
- Sample users in `demo/samples.json` are SIMULATED. Say so when you show the table.
- Keep output short: show the summary line and any DRIFT or MISMATCH lines, not the JSON files.

## How it works (for questions)
- preview: hashes the current flag state (sha256 of the normalised JSON), evaluates each sample user,
  clones the environment to a scratch copy, applies the change there, evaluates again, and deletes the copy.
- apply: checks `gh pr view flipside/<id>` is MERGED, re-hashes, and compares with `before_hash`.
- Verified CLI syntax: `references/cli-cheatsheet.md`.
