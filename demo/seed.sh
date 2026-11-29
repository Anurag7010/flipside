#!/usr/bin/env bash
# Creates the demo segment and flags in the bound project. Safe to re-run: existing objects are skipped.
set -euo pipefail
export FLAGSMITH_NO_INPUT=1

has() { flagsmith "$1" list --json --jq "[.[].name] | index(\"$2\") != null"; }

if [ "$(has segment pro-users)" = true ]; then echo "skip segment pro-users"; else
  flagsmith segment create pro-users --description "plan = pro" --yes \
    --rules '{"type":"ALL","rules":[{"type":"ANY","conditions":[{"property":"plan","operator":"EQUAL","value":"pro"}]}]}' >/dev/null 2>&1
  echo "created segment pro-users"
fi

if [ "$(has feature new-checkout)" = true ]; then echo "skip feature new-checkout"; else
  flagsmith feature create new-checkout --description "New checkout flow (demo)" >/dev/null 2>&1
  echo "created feature new-checkout (off)"
fi

if [ "$(has feature checkout-banner)" = true ]; then echo "skip feature checkout-banner"; else
  flagsmith feature create checkout-banner --description "Checkout banner copy (demo)" --value "Classic checkout" --enabled >/dev/null 2>&1
  echo "created feature checkout-banner (on, \"Classic checkout\")"
fi

flagsmith flag list --json --jq '.[] | "\(.feature) enabled=\(.enabled) value=\(.value)"'
