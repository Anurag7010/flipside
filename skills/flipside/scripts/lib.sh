#!/usr/bin/env bash
# Shared helpers for preview.sh, apply.sh, revert.sh. Sourced, not run.
set -euo pipefail
export FLAGSMITH_NO_INPUT=1
ROOT="$(git rev-parse --show-toplevel)"
SAMPLES="${FLIPSIDE_SAMPLES:-$ROOT/demo/samples.json}"
CHANGES="$ROOT/flagchanges"

die() { echo "ERROR: $*" >&2; exit 1; }

# env_key <environment name> → client-side key. Dies if missing, so no command ever falls back to flagsmith.json's env.
env_key() {
  local k; k=$(flagsmith environment list --json | jq -r --arg n "$1" '.[] | select(.name==$n) | .api_key')
  [ -n "$k" ] || die "environment '$1' not found"
  echo "$k"
}

# state <key> <feature> [segment] → normalised JSON of the fields a change can touch (sorted keys, one line).
state() {
  local key=$1 f=$2 seg=${3:-} base so out
  base=$(flagsmith -e "$key" flag get "$f" --json --jq '{enabled,value,segment_overrides,identity_overrides}')
  so=null
  if [ -n "$seg" ]; then
    if out=$(flagsmith -e "$key" flag get "$f" --segment "$seg" --json --jq '{enabled,value,priority}' 2>&1); then so=$out
    elif [[ "$out" != *"has no override"* ]]; then die "$out"; fi
  fi
  jq -cS -n --argjson d "$base" --argjson s "$so" '{default:$d, segment:$s}'
}

hash() { printf '%s' "$1" | shasum -a 256 | cut -c1-64; }

# drift <old state> <new state> → prints one DRIFT line per changed field; returns 1 if any.
drift() {
  local lines
  lines=$(jq -rn --argjson a "$1" --argjson b "$2" '
    def flat: [paths(type != "object") as $p | {key: ($p | map(tostring) | join(".")), value: getpath($p)}] | from_entries;
    ($a | flat) as $x | ($b | flat) as $y
    | ($x + $y | keys[]) as $k | select($x[$k] != $y[$k])
    | "DRIFT: \($k) was \($x[$k] | tojson), now \($y[$k] | tojson). Refusing."')
  [ -z "$lines" ] && return 0
  echo "$lines"; return 1
}

# set_flag <key> <feature> <segment|""> <enabled true|false|null> <value json|null>
set_flag() {
  local key=$1 f=$2 seg=$3 en=$4 val=$5 args=()
  [ "$en" = true ] && args+=(--enable)
  [ "$en" = false ] && args+=(--disable)
  [ "$val" != null ] && args+=(--value "$(jq -r . <<<"$val")")
  [ -n "$seg" ] && args+=(--segment "$seg")
  [ ${#args[@]} -gt 0 ] || die "nothing to change"
  flagsmith -e "$key" flag update "$f" "${args[@]}" --yes >/dev/null 2>&1 || die "flag update $f ${args[*]} failed"
}

# evaluate <key> <feature> → one JSON line per sample user: {id,traits,result}
evaluate() {
  local key=$1 f=$2 id traits tflags
  jq -c '.users[]' "$SAMPLES" | while read -r u; do
    id=$(jq -r .id <<<"$u")
    tflags=(); while read -r t; do tflags+=(--trait "$t"); done < <(jq -r '.traits | to_entries[] | "\(.key)=\(.value)"' <<<"$u")
    traits=$(jq -r '[.traits | to_entries[] | "\(.key)=\(.value)"] | join(",")' <<<"$u")
    flagsmith -e "$key" eval "$f" --identity "$id" "${tflags[@]}" \
      --jq "{id: \"$id\", traits: \"$traits\", result: (if .enabled | not then \"OFF\" elif .value == null then \"ON\" else \"ON(\(.value))\" end)}" \
      | jq -c . || { echo "ERROR: evaluation failed for $id" >&2; exit 1; }  # bash 3.2 has no inherit_errexit
  done
}

# table <before lines> <after lines> → JSON array of {id,traits,before,after,flips}, joined on user id
table() {
  jq -n -c --argjson b "$(jq -s . <<<"$1")" --argjson a "$(jq -s . <<<"$2")" '
    ($a | map({(.id): .result}) | add) as $am
    | [ $b[] | if $am[.id] == null then error("no after-result for \(.id)") else
        {id, traits, before: .result, after: $am[.id], flips: (.result != $am[.id])} end ]'
}

# users_drift <key> <feature> <change json> → prints DRIFT lines if any sample user's current result differs from the PR's "before"; returns 1 if so.
# Catches edits the state hash cannot see (e.g. another segment's override toggled; override counts unchanged).
users_drift() {
  local got want
  got=$(evaluate "$1" "$2" | jq -s -c '[.[] | {id, result}]')
  want=$(jq -c '[.table[] | {id, result: .before}]' <<<"$3")
  [ "$got" = "$want" ] && return 0
  jq -rn --argjson g "$got" --argjson w "$want" \
    '($g | map({(.id): .result}) | add) as $gm | $w[] | select(.result != $gm[.id])
     | "DRIFT: user \(.id) was \(.result), now \($gm[.id]). Refusing."'
  return 1
}

# print_table <table json> → compact fixed-format lines
print_table() {
  jq -r '.[] | "\(.id | . + "        " | .[0:8]) \(.traits | . + "                    " | .[0:20]) \(.before)→\(.after)\(if .flips then "  *" else "" end)"' <<<"$1"
  jq -r '"\([.[] | select(.flips)] | length) of \(length) users flip (* = flips; users are SIMULATED)"' <<<"$1"
  # Blast radius: what the flipping users have in common, per trait.
  jq -r '[.[] | select(.flips and .traits != "") | .traits | split(",") | map(split("=") | {(.[0]): .[1]}) | add] as $u
    | select($u | length > 0)
    | "flipping users: " + ([$u[] | keys[]] | unique | map(. as $k | ([$u[][$k]] | unique) as $v
        | if ($v | length) == 1 then "\($k)=\($v[0]) (all \($u | length))" else "\($k)=\($v | join(","))" end) | join(" · "))' <<<"$1"
}
