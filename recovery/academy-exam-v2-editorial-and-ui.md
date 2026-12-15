# Academy 365 · Editorial revision and Exam v2 interface preview

15 December 2026 · draft, no production rollout.

## Private editorial bank

The private revised JSON is delivered separately to the owner; never put it in the public repository or browser bundle. Screened 420 stems and option sets at the structural and editorial-group level. Revised 173 items across 62 of 140 groups (all 14 days represented). 128 groups still share the same set of four answer texts across their variants. 0 items approved for official credit. The revised bank preserves 30 items per lesson and the 2/3/3/2 cognitive design quota for each 10-item exam. This quota is not measured difficulty. Additional independent review must read every stem and distractor against the main theory, assess ambiguous or too-easy choices, test parallel forms, and pilot on consenting learners. Do not seed production.

## Isolated interface

- exam-v2-preview.js provides render(root,{lesson,start,submit,isCurrent,onReceipt}) and renderKnowledge(root,receipts). It is intentionally not referenced by index.html. Both transport functions are injected, so tests require no real account or network.
- Show a start/resume screen, ten selectable question cards with navigation, completion indicator, explicit final confirmation, server receipt, and topics to review. Validate public question payload shape; reject accidental extra question/option fields. No keys, scores or explanations in submission payload. Retry the same attempt and answer mapping after network failure; do not fall back to v1 credit.
- Resume retrieves frozen server questions; unfinished client selections are transient and currently lost on reload. Inform learners before starting. Decide whether to add private server-side draft storage separately; never include keys in cache. Auth guard must be invalidated on account switch/navigation and checked before any receipt affects account state.
- Knowledge map groups the first two weeks into seven strands (days 1/8, 2/9, 3/10, 4/11, 5/12, 6/13, 7/14). It accepts supplied verified receipts, distinguishes score of supplied attempt from best score and completion, lists review topics, and does not equate missing v2 data with incomplete v1 progress. No claim of competence from a single ten-question quiz. Caller must supply authentic, account-scoped receipts in chronological order. No receipt history endpoint, persistent profile, or real account wiring in this prototype.
- tests/exam-v2-preview.cjs uses synthetic questions/receipts to exercise payload rejection, choice and confirmation flow, failed submission and retry, preserved best score, account-switch guard and map output. Isolated execution passed; CI wired separately.

## Before deployment

1. Finish editorial/independent review, diversify remaining variants and check topic coverage. Collect pilot results; do not change pass threshold without owner decision.
2. Wire real authenticated transport and receipt retrieval for both lesson routes, profile and account export/deletion; integrate v1/v2 display without loss of legacy progress. Review private schema and API grants, status and expiry behavior. Verify correct account scope and stale responses; do not expose any private key.
3. Decide draft-resume policy, accessibility, grace period for v1, legacy outbox handling, attempts limit and expiry with owner. No silent cutover.
4. Full browser and recovery rehearsal; version static resources, PWA cache and release marker together; confirm backup before applying any live DB change. See academy-exam-v2-rollout.md.
