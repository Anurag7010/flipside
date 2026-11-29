# Quorum: change approvals, scheduling and a tamper-evident audit trail for OSS Flagsmith

**Pitch:** A small sidecar that gives free self-hosted Flagsmith the paid governance trio (Change Requests, Flag Scheduling, Audit Log). Prod writes go through an approval gate, and any change made around the gate is detected via webhook and auto-reverted.

**Track(s):** T3 (primary). Secondary: T2, because it is a human-approves-changes layer that agents and the CLI can also call.

**User:** A small team or startup self-hosting Flagsmith OSS, where one shared admin token means anyone can flip prod.

**Painful problem:** On OSS, a prod flag flip is one unreviewed API call, with no record of who did it and no way to schedule it. Governance is the main reason teams buy Enterprise.

**Evidence it's real:**
- VERIFIED (research A/E, version-comparison docs): Change Requests, Scheduling, RBAC and Audit Logs are paid; OSS has one project.
- VERIFIED (research F): complaints about paywalled governance; issue #6726 (segment-rule diff in the audit log), #542 (compare/apply across environments).
- INFERRED: demand is real, but issue reactions are low (max 7).
- UNKNOWN: whether FLAG_UPDATED webhooks fire on OSS (research open question 5). I would test this in the first 10 minutes.

**What Flagsmith does in it:**
- Admin API: read the state of the prod environment, and apply approved changes (feature-state PATCH). The CLI `flagsmith api` passthrough could do the same.
- Environment webhooks (`FLAG_UPDATED`, HMAC `X-Flagsmith-Signature`): detect out-of-band changes.
- Optional `environment document` / `flag list --json` for snapshot and revert.
- Flagsmith is the system of record. Quorum holds only the queue and the audit chain.

**30-second demo moment:** A dev runs `flagsmith flag enable checkout-v2` against the Quorum proxy URL. The reply says "pending, needs 1 approval". The reviewer clicks Approve in a small web page and the flag flips. Then someone edits the same flag directly in the Flagsmith dashboard. A webhook fires, Quorum reverts it within seconds, and the audit page shows a red "unapproved change reverted" row.

**Closest existing solutions:**
- Flagsmith Enterprise Change Requests: paid.
- Unleash, GrowthBook and LaunchDarkly approvals: different products.
- Terraform/GitOps flows: heavier, and they do not stop dashboard edits.
- UNKNOWN: whether any hackathon entry does this. The research's crowded list has no governance entry.

**Hardest technical risk:**
- Proxying the Admin API faithfully. Mitigation: gate only the PATCH/PUT/POST routes that change feature states, and pass everything else through.
- Revert loops, where the revert triggers its own webhook. Mitigation: tag the actor and ignore webhooks echoing Quorum's own writes.
- The webhook payload may lack the actor. Mitigation: diff against the last-known-approved snapshot.

**MVP:**
- FastAPI or Node proxy in front of the Admin API. Writes to the prod environment become pending requests, stored in SQLite.
- Approve and reject web page, with a two-person rule switch.
- Scheduler (APScheduler) that applies approved changes at a set time, plus an optional auto-rollback timer.
- Webhook receiver with HMAC check, drift detection and auto-revert.
- Hash-chained audit log (each row carries the hash of the previous row) and a `verify` command that detects tampering.
- docker-compose that adds Quorum next to Flagsmith, plus a README with a seeded demo script.

**Hours estimate:** About 5 hours of focused work, which fits in the 90-minute window only with a trimmed MVP: proxy plus approve page, then webhook revert, with scheduling and the hash chain as stretch. The 3 minutes of demo is mostly the revert moment.

**Zero-cost proof:** OSS Flagsmith in docker compose (Postgres only), FastAPI, SQLite, vanilla HTML. No paid APIs and no LLM at runtime. Runs in about 200 MB beside Flagsmith on 8 GB.

## Rebuttal

Withdrawn as a standalone entry. The panel is right: FlagGate and flagtrail occupy approvals and tamper-evident audit, and my proxy, scheduler, revert and hash chain do not fit 90 minutes. I could not confirm that webhook auto-revert is new, and a tool that fights teammates is a hard sell.

I would not build a trimmed Quorum. The one piece worth keeping is drift detection: a webhook receiver that verifies the HMAC and compares `FLAG_UPDATED` `new_state` against the last approved snapshot. Its job is to alert, with no revert. It is about 60 lines and would strengthen P4's refusal-on-drift moment. I back P4 as the lead entry, with this receiver as an optional add-on only if the before-hash check is already working.
