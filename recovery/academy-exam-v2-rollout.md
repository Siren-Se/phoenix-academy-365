# Academy 365 · Exam v2 · rollout contract

15.12.2026. Draft only; do not deploy or seed production yet. Public repository contains the schema and synthetic tests, not real candidate bank or keys. The separate editorial file delivered privately contains 420 draft formulations (14 × 10 skill slots × 3 parallel variants), often with shared answer sets. It must be independently reviewed for correctness, distractors, complexity, coverage and equivalence before private import. Cognitive-level quotas are design labels, not measured item difficulty.

## Assessment
- 10 items: one of three reviewed variants from each of 10 slots; two knowledge, three understanding, three application, two analysis as editorial design.
- Each start selects and shuffles questions and options on the server. A snapshot freezes the version, public question payload and private keys. The browser receives no answers, explanations or key map.
- Submit an object mapping question IDs to opaque option IDs. Require an active session, ownership, exactly ten valid choices and unexpired attempt. No client-supplied score. Do not reveal correct choices after grading; return score and topics to review. Repeated submission returns stored receipt, not a second credit.
- Preserve previous best score, completion, mission eligibility and XP by writing the existing canonical attempt/progress tables in a single transaction. No deletion or rewriting of previous grades. Guest/offline practice remains locally usable and must not be presented as verified v2 credit.
- Draft parameters: 24-hour resumption and five new starts per lesson per 24 hours. These are proposals, not approved policy; evaluate accessibility and learner workload before rollout. No penalty for resuming.
- A small item pool is not cheat-proof: learners can remember or share seen prompts. V2 prevents trivial client-key inspection, not all collusion.

## Safe cutover
1. Keep all v1 content and credit routes unchanged until QA. No rollout rows are installed by the draft. Review the exact production schema/function definitions, grants, API schemas, backup/export/delete workflows and outbox contract before applying any migration.
2. Import reviewed bank privately into academy_private; no public branches, source maps, static bundles, client storage or public backup. Validate 30 reviewed alternatives per day; stable opaque option IDs, unique wording and no answer leakage.
3. Integrate v2 client for signed-in participants, including day 1 special route and shared engine, access states, start/resume/submit, pending/offline behavior and server receipts. Refresh account progress from canonical server state. New v2 must not enter legacy outbox queue. Preserve v1 offline learning and guest practice, but label their trust level accurately. Test on mobile and desktop.
4. Use a published grace period for v1 users and drain queued submissions before the per-day cutoff. Existing v1 starts were not registered server-side, so cannot distinguish genuinely in-progress v1 exams from new attempts after cutoff. Never promise all unsubmitted v1 attempts can finish indefinitely. Accepted historical attempt IDs remain idempotent.
5. After grace, close new v1 credit for a lesson at the same time v2 becomes available. Do not advertise verified v2 if legacy scoring can still bypass it. Confirm 30 reviewed items and successful start/submit BEFORE scheduling the cutoff. Rollback disables new starts explicitly; do not accidentally reopen an insecure old credit route. Existing v2 attempts remain valid until expiry even if version changes.
6. Add data export/deletion of v2 attempts, retention/minimization rules, migration/recovery runbooks and verified backup/restore. Audit both roles and non-exposed schema configuration; ensure no default grants leak keys. No production DB change in this PR.
7. Add integration tests for wrong owner, no session, anon, no bank, malformed answers, duplicate submit, old and new version coexistence, stale cached client, legacy bypass, concurrent submission, rate limit, expiration, highest score, account deletion, restore, and no keys in network/cache. Synthetic SQL rehearsal is included but not equivalent to live Supabase tests.
8. Only after tests: version static assets and offline worker together, pilot a small set of days, then expand in stages. No reset of achievements.

Reference: https://supabase.com/docs/guides/database/functions and https://supabase.com/docs/guides/api/securing-your-api .
