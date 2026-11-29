#!/usr/bin/env bash
# revert.sh <id> — restores the state from before apply.sh <id>. Refuses if the flag changed since that apply.
source "$(dirname "$0")/lib.sh"
[ $# -eq 1 ] || die "usage: revert.sh <id>"
R="$CHANGES/$1.revert.json"
[ -f "$R" ] || die "no revert file $R (was apply.sh $1 run here?)"

F=$(jq -r .feature "$R") ENV=$(jq -r .environment "$R") SEG=$(jq -r '.segment // ""' "$R")
KEY=$(env_key "$ENV")
NOW=$(state "$KEY" "$F" "$SEG")
[ "$(hash "$NOW")" = "$(jq -r .after_hash "$R")" ] || { drift "$(jq -c .after "$R")" "$NOW" && echo "DRIFT: state hash changed. Refusing."; exit 3; }

if [ -n "$SEG" ] && [ "$(jq -c .restore.segment "$R")" = null ]; then
  # The override did not exist before apply: delete it.
  flagsmith -e "$KEY" flag delete "$F" --segment "$SEG" --yes >/dev/null 2>&1 || die "could not delete override $SEG"
elif [ -n "$SEG" ]; then
  set_flag "$KEY" "$F" "$SEG" "$(jq -c .restore.segment.enabled "$R")" "$(jq -c .restore.segment.value "$R")"
else
  # shortcut: a null original value cannot be restored through --value; fine for the demo flags, which never start null-with-a-value-change.
  set_flag "$KEY" "$F" "" "$(jq -c .restore.default.enabled "$R")" "$(jq -c .restore.default.value "$R")"
fi

GOT=$(state "$KEY" "$F" "$SEG")
if [ "$GOT" = "$(jq -c -S .restore "$R")" ]; then echo "reverted: $F in $ENV matches the pre-apply snapshot"
else echo "PARTIAL: state after revert differs from the snapshot"; drift "$(jq -c .restore "$R")" "$GOT" | sed 's/ Refusing\.//' || true; exit 4; fi
