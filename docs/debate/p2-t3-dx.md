# ofrep-flagsmith: OFREP gateway for Flagsmith

**Pitch:** One `docker compose up` gives self-hosted Flagsmith plus a small OFREP-compliant gateway, so any stock OpenFeature OFREP provider (web, Node, Go, Rust, .NET, etc.) works against Flagsmith with zero Flagsmith SDK and zero custom provider code.

**Track:** 3 (Build on OSS Flagsmith). Secondary fit: none needed.

**User:** Platform and app developers who standardised on OpenFeature (or want vendor-neutral code) and run or evaluate self-hosted Flagsmith. Also anyone wanting to swap flag backends without code changes.

**Painful problem:** Flagsmith has OpenFeature providers only for JS, Python, Java, PHP, Ruby. Every other language/runtime has to use a Flagsmith SDK or nothing. OFREP is the standard way around this, but Flagsmith does not speak it.

**Evidence:**
- Open feature request Flagsmith/flagsmith #3617 for OFREP. VERIFIED (research file, section D/F).
- Research found no OFREP bridge. VERIFIED as "not found", not proof of absence.
- Flipt and Logfire already ship OFREP endpoints, so demand and a reference pattern exist. VERIFIED (web search: Flipt docs, Logfire docs).
- OFREP spec is Apache-2.0 with published OpenAPI (0.1/0.2). VERIFIED (openfeature.dev).
- Whether a gateway already exists on GitHub: UNKNOWN (check once with a GitHub search before building).

**What Flagsmith does:** Gateway (Go or Node, ~300 lines) implements `POST /ofrep/v1/evaluate/flags/{key}`, `POST /ofrep/v1/evaluate/flags`, and the configuration endpoint. It maps OFREP context (`targetingKey` -> identity, other attributes -> traits) to Flagsmith `POST /api/v1/identities/` using the `X-Environment-Key`, then maps `enabled` + `feature_state_value` to OFREP value/variant/reason. Optional: ETag/bulk support and webhook-driven cache invalidation via the `FLAG_UPDATED` environment webhook.

**30-second demo:** Terminal: `docker compose up`. A seed script creates flags and a `plan=pro` segment. Three tiny apps in three languages (browser OFREP web provider, Go, Rust/.NET) all use only the off-the-shelf OFREP provider. Flip a flag in the Flagsmith dashboard; all three change. Then run the official OFREP conformance/test calls and show green output.

**Closest existing:** Flagsmith's own OpenFeature providers (limited languages, need a Flagsmith SDK). Flipt/Logfire native OFREP (other products). A generic OFREP-to-X proxy for Flagsmith: not found.

**Hardest risk:** Type and error mapping fidelity (Flagsmith values are strings; need type coercion, FLAG_NOT_FOUND, TYPE_MISMATCH codes) and OFREP spec version drift. Mitigate by targeting 0.2.0 single-flag and bulk only.

**MVP:**
- Gateway with single + bulk evaluation, config endpoint, bearer/API-key passthrough of the env key.
- Docker image and compose overlay with Flagsmith and Postgres.
- Seed script (flags, segment, multivariate).
- Test suite replaying OFREP cases with real OFREP provider packages.
- README with 3 copy-paste snippets.

**Hours:** ~1.5 h (tight but feasible; keep to Go or Node).

**Zero-cost proof:** OSS Flagsmith in Docker, Postgres only, open-source OFREP providers, no LLM or paid API at runtime. Fits 8 GB RAM.

## Rebuttal
Conceded: opensmith (V, per panel) makes the OFREP bridge a weaker duplicate. Withdrawn. Replacement:

**flagmatrix: run your existing test suite across flag combinations, with one command.**
`npx flagmatrix -- npm test` (or `pytest`). It reads flags from self-hosted Flagsmith (`flagsmith environment document`, offline), generates a pairwise set of flag states, serves each as a local mock Flagsmith API (the Flagsmith SDK's `api_url` plus offline/local-eval mode), runs the test command once per combination, and prints a table of which combos fail and the minimal flag pair that breaks.

**Pain:** teams test only the default flag state; untested combinations ship. Evidence: #4524 (unit-testing docs request) VERIFIED in research; "which combination breaks" demand INFERRED, UNKNOWN whether prior art exists (one GitHub search needed; not in the brief's or panel's crowded list).

**Demo moment:** a sample app with 4 flags, green on defaults; flagmatrix shows flags `new-checkout` + `promo-banner` both ON fails, in a red/green grid, in 20 seconds.

**MVP:** document fetch; pairwise generator (~40 lines); mock server serving the SDK document format; runner and table; sample app; README. About 1.5 h.

**Risk:** getting the mock server to match the environment document or flags JSON the SDKs expect. Mitigate by supporting one SDK (JS or Python) via env var `FLAGSMITH_API_URL`.

**Zero cost:** all local, OSS, no LLM.
