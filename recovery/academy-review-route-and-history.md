# Academy 365 · Review route and v2 history preparation

15 December 2026. Draft branch only; do not publish or change live database until the release gate passes.

## Account review route
- Existing profile history is reused (no extra network query or storage). The existing "Час повторити?" panel now groups assessed lessons: repair, due, unknown history, later.
- First strong attempt: +1 day. A strong score (9–10) on a distinct day at or after the currently due date advances the interval through 3, 7, 14, 30 days, capped at 30. Scores 7–8 reset to one day; scores below 7 prioritize repair. Multiple strong attempts on the same day do not increase interval. Dates use Europe/Kyiv; calculation uses the available records only.
- A missing attempt record or disagreement between latest visible score and canonical last_score gives no inferred date. History pagination is disclosed and the route recalculates when more history loads. This is not proof of durable mastery or a calibrated forgetting model. It does not change XP, completion, awards, missions or grade history.
- Links go directly to summary (stage 6) and independent practice (stage 5). Account logout clears the recommendation DOM. Existing history remains authoritative; no duplicate history list.
- Tests: date boundary, spacing and same-day attempts, failed retry after a pass, moderate score, missing/mismatched history, unpublished lessons, review navigation. Regression check passed for commit a2ca89d. Browser checks of the latest revision remain separate.

## v2 history contract
Draft SQL adds academy_exam_v2_history(), authenticated only, using the established active-session check and private implementation. Returns latest submitted receipt per lesson plus up to 50 recent receipts and has_more, not frozen questions or keys. Receipts are historical: best_score/completed reflect submission time, not necessarily current canonical progress. SQL tests assert own receipt visibility, no anonymous execution, no cross-account result and no question/key fields. No v2 history is live; no UI transport is connected to the profile. A SQL delimiter issue was found in rehearsal and corrected; the subsequent rehearsal must pass before rollout. The previous official grade endpoint is untouched in production.

## Private bank revision
The separately delivered revision 3 contains 420 draft items, with another 14 variants rewritten across 14 days. The number of groups with identical option-text sets is 115 of 140 (down from 128). Same option sets are not always wrong; genuine parallelism, item difficulty, distractor quality and full theory alignment still require human subject review and pilot data. All items remain unapproved. Never publish the bank in this public repository.

## Remaining gates
- Complete independent subject review and pilot; confirm all 30 alternatives/day privately.
- Implement authenticated UI transport, account-scoped receipt fetching and current canonical progress reconciliation; add pagination beyond 50, explicit v1/v2 labels, export/deletion/retention and account-switch tests. Keep v2 disabled until the full cutover plan is ready.
- Review full CI and browser checks, verify recovery rehearsal, coordinate static release markers and offline cache. No live database or main deployment in this branch.
