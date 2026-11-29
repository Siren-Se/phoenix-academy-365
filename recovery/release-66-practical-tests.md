# Release 66 — practical server tests and remaining device acceptance
2026-11-29. No persistent changes to production learning records, Auth settings, grants or frontend. Existing active account was simulated inside SQL only; no credentials, IDs or answer keys were returned. Test writes were confined to a PL/pgSQL exception subtransaction, intentionally rolled back, and original row counts and absence of test attempt IDs verified.

## Server tests passed
- Published lesson stage advances and cannot regress.
- Correct answers scored 10/10; intentionally wrong answers scored 0/10; best remains 10 and last becomes 0.
- Replay of same attempt ID and score creates exactly one row; same ID with conflicting score and malformed answer array rejected.
- Checked note write succeeds, stale baseline reports conflict and does not replace newer reflection; independent learning-note field preserved; new note appears in personal export.
- Both disabled PSYC 110 exams return unavailable.
- For each of two existing subjects, all ten personal export collections match own row counts and omit user_id (20 collection checks). Test uses database JWT-claim simulation, not actual OAuth.
- For both subjects, fake/nonexistent session ID rejected by stage, scoring, Beyond start, and owner dashboard (8 checks). Personal export uses row ownership rather than a live session check; existing unexpired access tokens may retain ordinary own-row access until token expiry. This is not a demonstration of token theft or cross-account exposure.
- Intentional rollback verified. No real account deletion attempted.

## Device acceptance (owner)
1. Open https://siren-se.github.io/phoenix-academy-365/ in Safari/Chrome, and separately from Telegram. Guest: open lesson 001, search, note and bookmark, reload, navigate calendar, return to home. Check no horizontal overflow and no inaccessible buttons.
2. On device A sign in through Telegram with an ordinary test account; on device B sign in to the same account. Save a distinctive test note on A, reload B and confirm; save progress, reload A, verify. Simultaneously edit the same note from both devices: confirm conflict display and safe recovery.
3. Switch to airplane mode after public cache preparation. Guest reading should work; cloud writes must not falsely claim success. Reconnect and verify correct synchronization or explicit retry. Check logout and guest/account separation. No real private notes in screenshots.
4. On a separate ordinary account verify owner page unavailable, own export excludes another account's entries; use disposable account for delete/export test (not owner or existing participant). Verify fresh sign-in/registration behavior after deletion.
5. GitHub Actions: https://github.com/Siren-Se/phoenix-academy-365/actions — inspect or manually dispatch mobile browser checks and regression workflow if available. Record run conclusion and tested commit. Connector cannot dispatch/list push workflow runs; container git ls-remote failed DNS. No full browser pass claimed.
6. Confirm backup + isolated restoration from release 65, Auth provider settings, privacy decisions before stable 1.0.

A server pass is not an end-to-end UI pass. Do not tag stable release until remaining gates are verified.
