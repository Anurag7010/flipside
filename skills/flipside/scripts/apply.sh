#!/usr/bin/env bash
# apply.sh <id> — applies a merged change. Refuses if the PR is not merged or the flag drifted since preview.
# Exit codes: 2 = not merged, 3 = drift, 4 = applied but re-evaluation did not match the PR table.
source "$(dirname "$0")/lib.sh"
[ $# -eq 1 ] || die "usage: apply.sh <id>"
ID=$1 BRANCH="flipside/$1"

PR=$(gh pr view "$BRANCH" --json number,state,mergedAt,mergeCommit 2>/dev/null) || { echo "NOT MERGED: no PR for $BRANCH. Refusing."; exit 2; }
[ "$(jq -r .state <<<"$PR")" = MERGED ] || { echo "NOT MERGED: PR #$(jq -r .number <<<"$PR") is $(jq -r .state <<<"$PR"). Refusing."; exit 2; }
echo "PR #$(jq -r .number <<<"$PR") merged at $(jq -r .mergedAt <<<"$PR")"

# Apply exactly what was merged, not whatever is in the working tree.
OID=$(jq -r .mergeCommit.oid <<<"$PR")
git fetch -q origin
C=$(git show "$OID:flagchanges/$ID.json") || die "flagchanges/$ID.json not in merge commit $OID"

F=$(jq -r .feature <<<"$C") ENV=$(jq -r .environment <<<"$C") SEG=$(jq -r '.target.segment // ""' <<<"$C")
KEY=$(env_key "$ENV")
NOW=$(state "$KEY" "$F" "$SEG")
[ "$(hash "$NOW")" = "$(jq -r .before_hash <<<"$C")" ] || { drift "$(jq -c .before <<<"$C")" "$NOW" && echo "DRIFT: state hash changed. Refusing."; exit 3; }
users_drift "$KEY" "$F" "$C" || exit 3
echo "no drift (hash $(hash "$NOW" | cut -c1-12); all $(jq '.table | length' <<<"$C") users still match the PR's before column)"

set_flag "$KEY" "$F" "$SEG" "$(jq -c .target.enabled <<<"$C")" "$(jq -c .target.value <<<"$C")"
AFTER=$(state "$KEY" "$F" "$SEG")
echo "applied: $F in $ENV → $(jq -r .change <<<"$C")"

jq -n --arg id "$ID" --arg h "$(hash "$AFTER")" --argjson after "$AFTER" --argjson c "$C" '{
  id: $id, feature: $c.feature, environment: $c.environment, segment: $c.target.segment,
  after_hash: $h, after: $after, restore: $c.before }' > "$CHANGES/$ID.revert.json"
echo "revert file: flagchanges/$ID.revert.json"

# Re-evaluate the sample users in the real environment and compare with the table in the PR.
GOT=$(evaluate "$KEY" "$F" | jq -s -c '[.[] | {id, result}]')
WANT=$(jq -c '[.table[] | {id, result: .after}]' <<<"$C")
if [ "$GOT" = "$WANT" ]; then echo "verified: $(jq length <<<"$GOT")/$(jq length <<<"$GOT") users match the PR table"
else echo "MISMATCH: re-evaluation differs from the PR table"; jq -rn --argjson g "$GOT" --argjson w "$WANT" '$w | to_entries[] | select(.value != $g[.key]) | "  \(.value.id): expected \(.value.result), got \($g[.key].result)"'; exit 4; fi
