# PHOENIX Academy — Release 66 validation

2026-11-29. Frontend remains 63. This is an audit checkpoint, not stable 1.0. No live learning records, grants, Auth settings or frontend code changed.

## Passed in this audit
- PostgreSQL DO block impersonated authenticated role with each of two existing account subjects, using server session ID if available. For each of ten public Academy tables, SELECT count matched the actual count of own records and zero foreign records were visible (20 assertions). Owner dashboard v3 returned data only when owner membership and active session were both present. Only one account had an active server session, so full two-live-session OAuth testing remains pending. No individual IDs, answers or notes were emitted.
- 14/14 application tables have RLS; anon has no direct table/column access; authenticated has no direct access to the four private tables. 19 public Academy functions are invoker functions, zero executable by anon. Confirmed direct write access denied for progress, practice attempts and formal Beyond exam attempts; Beyond training events deliberately allow limited column inserts under own-row policy and are self-reported, not formal exam results.
- Two formal Beyond exam configurations, both disabled.
- Source checks on main: 365 unique curriculum titles, 264 literal HTML IDs, no duplicates or unmatched literal dollar-helper ID references; all 22 referenced external JS files fetched and syntax-compiled, plus service worker and three inline scripts. No matching secret-key patterns in scanned source (not a full secret scanner or history scan). HTML/PWA/service worker version 63 agrees. Manifest standalone, scope ./.
- Existing automated regression and mobile test code confirmed present. Mobile configuration covers Chromium/WebKit and four screen sizes. Actual full suite not run in this audit. GitHub connector returned no PR workflow runs or combined statuses for frontend commit bf38b4b078c737b84c68edd42298aa82f829065e; these endpoints do not establish push workflow status. Local git clone blocked by DNS/network.

## Remaining mandatory gates
1. Inspect push workflow results or manually run regression and mobile workflows on GitHub Actions. Capture pass/fail and commit SHA.
2. Two physical devices: real Telegram OAuth, reload, account isolation, cross-device progress, notes, conflicts, offline guest, reconnect, and logout. Check both iPhone/Safari and Telegram WebView; Android if available. Verify a normal signed-in user cannot use owner RPCs or mutate others' records.
3. Disposable test account: server scoring, repeated submissions, personal export and confirmed deletion. Do not delete real accounts or enable unfinished exams for test.
4. Release 65: independent encrypted dump and isolated restore must actually be performed and verified.
5. Confirm Auth provider configuration/redirects in Dashboard; leaked-password protection warning remains. Four private RLS/no-policy INFO findings are expected and should not be opened.
6. Owner approval of public policy and data retention, support contact and launch terms.

Stable 1.0 not released; do not represent source checks as full browser or end-to-end results. No paid services activated.
