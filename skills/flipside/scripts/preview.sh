#!/usr/bin/env bash
# preview.sh <feature> <environment> <change> — shows who flips. Changes nothing in <environment>.
#   change: on | off | value=<text> | segment:<name>=on|off
# Writes flagchanges/<id>.json and prints the who-flips table and the id.
source "$(dirname "$0")/lib.sh"
[ $# -eq 3 ] || die "usage: preview.sh <feature> <environment> on|off|value=<text>|segment:<name>=on|off"
F=$1 ENV=$2 CH=$3 SEG="" EN=null VAL=null

case "$CH" in
  on) EN=true ;;
  off) EN=false ;;
  value=*) VAL=$(jq -Rn --arg v "${CH#value=}" '$v') ;;
  segment:*=on) SEG=${CH#segment:}; SEG=${SEG%=on}; EN=true ;;
  segment:*=off) SEG=${CH#segment:}; SEG=${SEG%=off}; EN=false ;;
  *) die "unknown change '$CH'" ;;
esac

KEY=$(env_key "$ENV")
BEFORE=$(state "$KEY" "$F" "$SEG")
B_EVAL=$(evaluate "$KEY" "$F")

# "after" is evaluated by Flagsmith itself in a throwaway clone of the environment.
ID="$F-$(date +%Y%m%d%H%M%S)"
SCRATCH="flipside-scratch-$ID"
flagsmith environment clone "$ENV" "$SCRATCH" --yes >/dev/null 2>&1 || die "could not clone $ENV"
trap 'flagsmith environment delete "$SCRATCH" --yes >/dev/null 2>&1 || echo "WARN: delete scratch env $SCRATCH by hand" >&2' EXIT
SKEY=$(env_key "$SCRATCH")
[ "$SKEY" != "$KEY" ] || die "scratch key equals real key"
set_flag "$SKEY" "$F" "$SEG" "$EN" "$VAL"
A_EVAL=$(evaluate "$SKEY" "$F")

TABLE=$(table "$B_EVAL" "$A_EVAL")
[ "$(state "$KEY" "$F" "$SEG")" = "$BEFORE" ] || die "$ENV changed during preview; re-run"

mkdir -p "$CHANGES"
jq -n --arg id "$ID" --arg f "$F" --arg env "$ENV" --arg seg "$SEG" --arg ch "$CH" \
  --argjson en "$EN" --argjson val "$VAL" --argjson before "$BEFORE" --arg h "$(hash "$BEFORE")" \
  --argjson table "$TABLE" --arg text "$(print_table "$TABLE")" '{
    id: $id, feature: $f, environment: $env, change: $ch,
    target: {segment: (if $seg == "" then null else $seg end), enabled: $en, value: $val},
    before: $before, before_hash: $h, table: $table,
    pr_body: "Flipside change request: `\($f)` in **\($env)** → `\($ch)`\n\nNothing changes in Flagsmith until this PR is merged and `apply.sh \($id)` runs. Apply refuses if the flag changed after this preview (before_hash `\($h[0:12])`).\n\n```\n\($text)\n```\n"
  }' > "$CHANGES/$ID.json"

echo "$F in $ENV: $CH"
print_table "$TABLE"
echo "id=$ID  file=flagchanges/$ID.json  before_hash=$(hash "$BEFORE" | cut -c1-12)"
