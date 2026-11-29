# Flagsmith CLI cheatsheet (v2.0.0, self-hosted)

Every line here was run against self-hosted Flagsmith at http://localhost:8000 on 2026-11-29.
Non-interactive use needs `FLAGSMITH_NO_INPUT=1`, and every write needs `--yes`.
Without `--yes` the CLI exits with: `Error: pass --yes to confirm ...`.

## Auth and binding
| Command | Purpose |
|---|---|
| `flagsmith --api-url http://localhost:8000 login` | Browser OAuth login; the credential is stored in the macOS keychain. The printed link says `:8080`; on Docker change it to `:8000`. |
| `flagsmith --api-url http://localhost:8000 init` | Writes `flagsmith.json` (project id, client-side env key, apiUrl). Needs a TTY. |
| `flagsmith auth status` | Shows the instance, identity and credential source. |
| `flagsmith config` | Shows the resolved project, environment and API URL. |

Both `--api-url http://localhost:8000` and `http://localhost:8000/api/v1/` resolve to the same host.

## Read
| Command | Output |
|---|---|
| `flagsmith flag list --json --jq length` | number of flags |
| `flagsmith flag get <f> --json` | `{feature,type,description,enabled,value,segment_overrides,identity_overrides,...}` |
| `flagsmith flag get <f> --segment <name\|id> --json` | `{feature,segment:{id,name},priority,enabled,value}` |
| `flagsmith project list --json` | projects (the plain-text mode printed "No projects." while one existed: use `--json`) |
| `flagsmith environment list --json` | `[{name,api_key,...}]` |
| `flagsmith api '<path>' --jq <expr>` | raw Admin API passthrough, e.g. `/api/v1/projects/` |

## Evaluate (transient: nothing is persisted)
| Command | Output |
|---|---|
| `flagsmith eval <f> --identity alice --trait plan=pro --jq .enabled` | `true` / `false` |
| `... --jq '"\(.enabled) \(.reason)"'` | `true TARGETING_MATCH; segment=spike-pro` or `false DEFAULT` |
| `flagsmith -e <client-key> eval ...` | evaluate against another environment |

Proof that identities are not persisted:
`flagsmith api '/api/v1/environments/<key>/identities/' --jq '.results|length'` → `0` after the evals.

## Write
| Command | Effect |
|---|---|
| `flagsmith feature create <f> --description "..."` | standard feature, off by default |
| `flagsmith flag update <f> --enable\|--disable --yes` | environment default |
| `flagsmith flag update <f> --enable --segment <name> --yes` | creates or updates a segment override |
| `flagsmith segment create <name> --rules '<json>' --yes` | rules use the API shape below |
| `flagsmith feature delete <f> --yes` / `flagsmith segment delete <name> --yes` | cleanup |

Segment rules shape (VERIFIED):
`{"type":"ALL","rules":[{"type":"ANY","conditions":[{"property":"plan","operator":"EQUAL","value":"pro"}]}]}`

## Scratch environment (how preview computes "after")
| Command | Effect |
|---|---|
| `flagsmith environment clone Development flipside-scratch --yes` | about 0.4 s; copies flags and overrides |
| `flagsmith environment delete flipside-scratch --yes` | removes it |

The clone's key comes from `environment list --json | jq -r '.[]|select(.name=="flipside-scratch").api_key'`.
Proof: enabled the flag in the scratch environment → bob/free evaluated `true` there, while Development's default stayed `false`.

## Not yet verified
- `flag update --value` for string values, and `eval --jq .value`.
- `flagsmith segment` / `flag get` behaviour with multiple segment overrides.
