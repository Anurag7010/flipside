#!/usr/bin/env bash
# Live checks against the running, seeded Flagsmith. Needs no GitHub merge. Prints PASS/FAIL lines.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
S=skills/flipside/scripts fails=0
pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; fails=$((fails + 1)); }

# Unit check of the drift diff (no Flagsmith needed).
source $S/lib.sh; set +e
d=$(drift '{"default":{"enabled":false,"value":"a"},"segment":null}' '{"default":{"enabled":false,"value":"b"},"segment":null}')
[ $? -eq 1 ] && [ "$d" = 'DRIFT: default.value was "a", now "b". Refusing.' ] && pass "drift message" || fail "drift message: $d"
drift '{"a":1}' '{"a":1}' >/dev/null && pass "no drift when equal" || fail "no drift when equal"
t=$(table $'{"id":"a","traits":"","result":"OFF"}\n{"id":"b","traits":"","result":"OFF"}' $'{"id":"b","result":"ON"}\n{"id":"a","result":"OFF"}')
[ "$(jq -c '[.[] | [.id, .after, .flips]]' <<<"$t")" = '[["a","OFF",false],["b","ON",true]]' ] && pass "table joins on user id" || fail "table join: $t"
table '{"id":"a","traits":"","result":"OFF"}' '{"id":"x","result":"ON"}' >/dev/null 2>&1 && fail "table accepted a missing user" || pass "table refuses a missing user"
br=$(print_table '[{"id":"a","traits":"plan=pro,country=IN","before":"OFF","after":"ON","flips":true},{"id":"b","traits":"plan=pro,country=SG","before":"OFF","after":"ON","flips":true},{"id":"c","traits":"plan=free,country=US","before":"OFF","after":"OFF","flips":false}]' | tail -1)
[ "$br" = "flipping users: country=IN,SG · plan=pro (all 2)" ] && pass "blast-radius line" || fail "blast-radius line: $br"

./demo/seed.sh >/dev/null && pass "seed (idempotent re-run)" || fail "seed"

before=$(flagsmith flag get checkout-banner --json --jq '{enabled,value,segment_overrides}')
out=$($S/preview.sh checkout-banner Development "value=test-run")
after=$(flagsmith flag get checkout-banner --json --jq '{enabled,value,segment_overrides}')
[ "$before" = "$after" ] && pass "preview leaves Flagsmith unchanged" || fail "preview changed state: $before → $after"
[ "$(echo "$out" | grep -c '→')" -eq 10 ] && pass "table has 10 rows" || fail "table rows"
id=$(echo "$out" | sed -n 's/^id=\([^ ]*\).*/\1/p'); rm -f "flagchanges/$id.json"
[ "$(flagsmith environment list --json --jq '[.[].name | select(startswith("flipside-scratch"))] | length')" = 0 ] && pass "scratch env cleaned up" || fail "scratch env left behind"

$S/apply.sh no-such-change >/dev/null; [ $? -eq 2 ] && pass "apply with no PR exits 2" || fail "apply with no PR"

echo "$fails failure(s)"; exit $fails
