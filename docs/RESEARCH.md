# Toggle Wars — Phase 1 Research

Written 29 Nov 2026, 15:00 IST. **Deadline: 29 Nov 2026, 20:00 IST. No late entries.** VERIFIED: [overview](https://www.wemakedevs.org/hackathons/flagsmith), [rules](https://www.wemakedevs.org/hackathons/flagsmith/rules)

Tags: **V** = VERIFIED on an official page (link given) · **I** = INFERRED · **U** = UNKNOWN

## One-screen summary

- **You may enter several tracks with one project, and it is judged in each one (V, rules).** This matters more than anything else here.
- Required: a public GitHub repo, a README covering setup and how Flagsmith is used, and a "short" demo video. The rules set no length, licence or format (V, rules). Whether code written before 26 Nov counts is not stated (U).
- Every track is scored on Use of Flagsmith, Impact, Creativity and Demo video. Each track adds its own criteria. The page gives no weights (V).
- **Self-hosted open-source Flagsmith includes Experimentation at no cost** (`EXPERIMENTATION_ENABLED=true`; Postgres can act as the warehouse for evaluation) (V, [self-hosting](https://docs.flagsmith.com/experimentation/self-hosting)). Whether the free Cloud plan can turn Experimentation on is U.
- The open-source edition has **one project only**. Change Requests, scheduling, RBAC, audit logs and Stale Flag Detection are paid (V, [version comparison](https://docs.flagsmith.com/version-comparison)).
- Agent tooling is mature: **CLI v2** (Go; `--json`/`--jq`; `--api-url` for self-hosted; `evaluate --test`) and an **MCP server** that can be self-hosted with Docker or stdio. The MCP server includes experiment tools. The CLI has no dedicated experiment command, but `flagsmith api` passes calls through to the API (V/I).
- **I found no official Flagsmith skills repo**, yet Track 4 says winners "are merged into the official Flagsmith skills repo" (U; ask on Discord).
- **The field is crowded.** A GitHub search shows about 494 repos mentioning Flagsmith created since 1 Nov. These already exist: VS Code flag lens, stale-flag sweepers, environment drift diff, blast-radius preview, CI gate, several experiment agents and skills, and incident drills (V, GitHub search; only about 18 inspected).

## A. The hackathon

| Item | Detail | Tag |
|---|---|---|
| Dates | 26 Nov, 8 AM IST, to 29 Nov, 8 PM IST. Online. Building before the start is allowed | V |
| Teams | 1–4 people, each on one team only, all registered | V |
| Flagsmith | Must be "a core part". The term is undefined | V |
| AI tools | Allowed. You must be able to explain the code | V |
| Licence | No requirement | V |
| Video | "Short" only. No limit given | V |
| Results date | Not stated | U |
| Bonus | Starring the Flagsmith repo enters a random AirPods draw | V |
| Support | Flagsmith Discord https://discord.gg/hFhxNtXzgm | V |

Possible contradiction: Track 1's tip assumes four days of real traffic, but simulated traffic is allowed. Track 4 mentions an official skills repo that I could not find. Track 2's tip names the MCP server, but Flagsmith's own coding-agent prompt says not to use the MCP server for experiments because it "can't start experiments" ([setup prompt](https://docs.flagsmith.com/experimentation/set-up-with-a-coding-agent)), while the MCP docs list experiment tools (in beta). It is unclear which is current (U).

### Per-track table

| | T1 Test Something Real | T2 AI Agents + Flags | T3 Build on OSS Flagsmith | T4 Agent Skills |
|---|---|---|---|---|
| Prize | $2,000 | $1,000 | PS5 + GTA 6 bundle | $500, plus merge into the official repo |
| Asks | A real A/B test with Experimentation (simulated traffic OK) | An agent or tool that operates Flagsmith for you | Self-host Flagsmith and build an integration, dashboard, plugin or template on it | A SKILL.md package that does a complete job via the CLI (not a single command) |
| Track criteria | One good experiment, hypothesis, variants behind a flag, metric from real events, explainable results | Uses CLI/API/MCP, saves real time, human approves changes, clear output | Self-hosted, integrations/plugins, dev tools, easy for others to reuse | Completes the job, token efficiency, creative CLI use, production safety |
| Building blocks | Experimentation, SDK `trackEvent`, demo app | CLI v2, Admin API, MCP, webhooks | Docker compose, Admin API, webhooks, MCP Docker image, SDKs, OpenFeature | CLI v2 `--json`/`--jq`, `evaluate --test`, git/gh |
| Free-tier feasibility | Self-hosted: yes (V). Cloud: U | Yes. Self-hosted API and CLI are free | Yes. BSD-3 core | Yes. CLI works against self-hosted |
| Setup cost | ~30–45 min (instrumenting, events can lag "up to a few hours" on the Cloud warehouse) | ~15 min | ~10–20 min if Docker works | ~10 min |
| Not a candidate | ✔ (per your instruction) | | | |

Example ideas from the page are likely crowded (I): see section F.

## B. Flagsmith basics

- **Organisation → Project → Environment** (dev/staging/prod). A **feature** exists once per project, and its on/off state and **value** are set per environment (V, [basic features](https://docs.flagsmith.com/basic-features)).
- **Multivariate** flag: a list of values with percentage weightings. Weightings only apply when you ask for flags *for an identity* (V).
- **Identity** = a user, per environment. **Traits** = key/value data about that user. **Segment** = rules over traits, such as `plan = pro` or a "% split". The split hashes the identity, so it is sticky and grows without reshuffling users (V, [segments](https://docs.flagsmith.com/basic-features/segments), [rollout](https://docs.flagsmith.com/managing-flags/rollout/rollout-by-percentage)).
- **Remote evaluation**: each lookup calls the API. **Local evaluation**: a server SDK downloads the whole environment document (every 60 s by default) and evaluates it in-process. This needs a `ser.` server key and is available in all 9 server SDKs (V, [server-side](https://docs.flagsmith.com/clients/server-side)).

## C. Experimentation (beta)

- Flow: connect a warehouse → create a metric (Occurrence/Count/Sum/Mean, with a direction) → create an experiment (multivariate flag, traffic %, split, primary metric) → instrument → analyse → roll out the winner (V, [docs](https://docs.flagsmith.com/experimentation)).
- SDK calls: `getExperimentFlag()` logs exposure automatically. `trackEvent('purchase', {value})` logs a conversion. React offers `useExperiment`. Supported: JS 12.4+, React, Python, Java, Node, Go, Flutter (V; minimum versions are inconsistent across pages).
- Statistics are Bayesian: lift, 95% credible interval and win probability. Above 95% counts as winning, below 5% as losing (V, [statistics](https://docs.flagsmith.com/experiment-statistics)).
- **Cloud**: a managed warehouse requires no setup. Bring-your-own warehouse requires Scale-Up or above. The pricing page lists Free as including "100k users in experiments", but older text said Enterprise-only. Can a free account turn it on today? **U, check in the dashboard.** The first events can take hours to appear (V).
- **Self-hosted OSS**: "no edition restriction" (V). `EXPERIMENTATION_ENABLED=true`. Postgres can serve as the warehouse "for evaluating experimentation only". Events older than 10 days or batches over 2 MiB are rejected (V, [self-hosting](https://docs.flagsmith.com/experimentation/self-hosting)). docker-compose ships ClickHouse (V per agent; I).
- **Coding-agent prompt**: uses CLI v2 (`login`, `api`). It creates the flag with a `control` variant, a metric and the experiment, shows a diff, waits for approval, and can simulate traffic. It stops if no warehouse is configured (V).

## D. Developer surface

- **APIs**: the Flags/SDK API uses the public `X-Environment-Key` (`GET /flags/`, `POST /identities/`). The Admin API uses `Authorization: Api-Key <org token>` and does everything the dashboard does, with Swagger at `/api/v1/docs/` (V, [API overview](https://docs.flagsmith.com/integrating-with-flagsmith/flagsmith-api-overview)). Open issue #7679 says the OpenAPI schema does not match live responses (V).
- **CLI v2** (`Flagsmith/flagsmith-cli`, Go, updated 25 Nov) (V, README):
  - Install with brew, `curl get.flagsmith.com | sh`, npm `@flagsmith/cli`, go install or Docker.
  - Commands: `flag list/get/update/enable/disable` (with `--segment`, `--identifier`, `--weight`); `feature`, `segment`, `environment clone/document`; `evaluate --identity --trait --test`; `api <path>` passthrough.
  - Global flags: `--json`, `--jq`, `--api-url`. Environment variables: `FLAGSMITH_API_KEY`, `FLAGSMITH_ENVIRONMENT_KEY`. Supports OIDC in CI.
  - The old oclif CLI is "Legacy".
- **MCP server**: hosted at mcp.flagsmith.com, or self-hosted via the `flagsmith/flagsmith-mcp` image or `uvx … #subdirectory=mcp` over stdio.
  - Tools cover features, versions, multivariate options, segment overrides, environments, experiments and metrics (beta), code references, and lifecycle counts.
  - Change requests and release pipelines are Enterprise only (V, [MCP](https://docs.flagsmith.com/integrating-with-flagsmith/mcp-server)).
- **Webhooks**: environment webhooks (`FLAG_UPDATED`/`FLAG_DELETED`) and audit-log webhooks, both signed with HMAC-SHA256 in `X-Flagsmith-Signature` (V). Whether audit-log webhooks work on OSS, given that audit logs are paid, is U.
- **Integrations**: Terraform provider, Backstage plugin, Jira, GitHub (including Code References), Datadog, Webhook. OpenFeature providers exist for JS, Python, Java, PHP and Ruby (V). OFREP support is an open request, #3617 (V).
- **Agent Skills spec** (V, [spec](https://agentskills.io/specification)): a folder containing `SKILL.md` with frontmatter `name` (lowercase-hyphen, must match the folder) and `description` (≤1024 chars). Optional folders: `scripts/`, `references/`, `assets/`. Keep it under 500 lines or about 5k tokens. Validate with `skills-ref validate`.
- Official Flagsmith skills: none found (an org search for "skill" returns 0). Third-party skills exist (membranedev, hookdeck, testland). Competitor patterns to compare: launchdarkly/ai-tooling, growthbook/skills (V).

## E. Self-hosting

- Quickstart (V, [README](https://raw.githubusercontent.com/Flagsmith/flagsmith/main/README.md)):
  ```
  curl -o docker-compose.yml https://raw.githubusercontent.com/Flagsmith/flagsmith/main/docker-compose.yml
  docker compose up
  ```
  This runs the API and dashboard in one container on :8000 (API at `/api/v1/`) plus Postgres. A task processor is recommended. Images are built for amd64, arm64 and armv7 (V).
- Resource needs are not documented (U). Roughly 2 GB RAM free is a guess (I). The vendor claims setup takes under a minute; plan for 5–15 min with image pulls (I).
- Gotchas (V):
  - The first user is created through the "Get Started" screen. No credentials appear in the logs.
  - `DJANGO_ALLOWED_HOSTS` and `DJANGO_CSRF_TRUSTED_ORIGINS` must be set for remote access.
  - Images from v2.288.0 use OCI manifests, so old Docker Engine versions fail to pull them.
  - Email activation bug #2352.
- Licence: BSD-3 core. Enterprise features are closed source (V, [FAQ](https://docs.flagsmith.com/support/faq/open-source-self-hosted)).
- Paid or not in OSS: multiple projects, Change Requests, Flag Scheduling, RBAC, Audit Logs, SAML. Stale Flag Detection is Scale-Up or above (V); whether it works on OSS is U, probably not (I).

## F. What already exists

Where I looked: GitHub org search, the api.github.com repo and issue search (not fully available to every agent), docs.flagsmith.com, flagsmith.com/blog, and general web search. "Not found" ≠ "does not exist".

- **Official**: Terraform, Backstage plugin, CLI v2, MCP server, Code References, Datadog. Not found: an official VS Code or JetBrains extension, TUI, Raycast extension or browser devtools.
- **Top open issues by reactions** (all low, max 7): dependent flags #1674, value validation #3457, OFREP #3617, kill switch #651, compare/apply features across environments #542, segment-rule diff in the audit log #6726, OpenAPI mismatch #7679, unit-testing docs #4524, cross-project compare #3751.
- **Complaints**: governance features (approvals, audit, RBAC) are paid; the OSS edition allows only one project; realtime updates need your own infrastructure (V, G2 review and Unleash comparison page; these sources are biased).
- **Entries already public for this hackathon** (a sample from about 18 repos):

| Area | Repos |
|---|---|
| VS Code lens | FlagLens (DaZeDLooN/toggle-wars) |
| Stale flags | flagsweep, flag-retirement-skill |
| Environment drift | FlagDiff |
| Blast radius | flagtwin, release-contract |
| CI gate | headcount |
| Experiment agents and skills | marshal, verdict, exposure-doctor, experiment-designer, flagsmith-verdict, ulysses, flag-gate |
| Incident drills | drillswitch, TrustGate |

## Gaps observed (observations only, not proposals)

1. Governance features are paid. The OSS edition has no approvals, audit trail or scheduling.
2. I found no official Flagsmith skills repo, despite the Track 4 wording.
3. I found no OFREP bridge, and there is an open request for one.
4. Dependent flags and value validation are the most-requested open issues.
5. The self-hosted Experimentation setup has many steps (env var, warehouse choice, event ingestion limits).
6. The OpenAPI spec does not match live responses (#7679).
7. Crowding: stale flags, drift, editor lens, CI gates and experiment skills each already have 1–7 public entries.

## Open questions

1. What fields does the signed-in submission form have? Does it have a track selector or a video limit? (You)
2. Can free Cloud turn on Experimentation without contacting sales? (Check the dashboard)
3. Where is the "official Flagsmith skills repo"? (Discord)
4. Is pre-26 Nov code allowed? (Probably irrelevant: you are starting fresh)
5. Do environment and audit webhooks fire on OSS self-hosted? (Test locally)

## Sources

All links are inline above. Main ones: wemakedevs.org/hackathons/flagsmith (overview, rules, resources) · docs.flagsmith.com (experimentation, self-hosting, CLI, MCP, API overview, segments, version comparison, stale flags) · flagsmith.com/pricing · github.com/Flagsmith/flagsmith, flagsmith-cli · agentskills.io/specification · api.github.com search (issues and repos).
