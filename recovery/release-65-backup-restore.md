# PHOENIX Academy · Release 65 — backup and recovery

Status: documented and inventoried, NOT a completed backup or restoration. 2026-11-29. No changes to live database, permissions, Auth, or frontend.

## Scope and source checkpoint
- Code checkpoint before this document: ae27b7bf5f3afd29df271e31a28bc3b0a20e6dae (main, frontend 63). Keep an independent private clone/archive of the repository, not only GitHub history.
- Include PostgreSQL schema, data, roles, migration history, academy_private, auth users/identities and applicable custom Auth/Storage policies/triggers. Keep OAuth settings, redirects, secrets and deployment configuration in a separate encrypted owner-controlled inventory. Never publish private exam keys, personal data or credentials.
- Storage currently has no buckets/objects, but check at every backup; database dumps do not contain Storage file bytes.
- Supabase Free: manual off-site exports per official guidance. No plan change or paid project approved.
- Official procedure: https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore and https://supabase.com/docs/guides/platform/backups.

## Proposed schedule (owner approval)
During pilot: weekly and before schema migrations, major releases, or destructive changes. Before public launch: daily, proposed RPO 24 hours; RTO target 4 hours, not measured. Proposed retention: seven daily and four weekly encrypted snapshots, subject to approved privacy/deletion policy. Store two encrypted copies on separate media/location under owner control. Keep decryption secret separately. Never use public GitHub, public links, chat, CI artifacts or browser local storage for database dumps.

## First backup on a trusted computer
1. Install Supabase CLI, Docker, PostgreSQL client and an established encryption utility. Check CLI version and `supabase db dump --help`. Use a private, encrypted local volume outside every repository and synced folder. Restrict file permissions (umask 077 on POSIX). Do not use shared devices or paste credentials in chat.
2. In Supabase Connect, obtain the Session pooler connection string, with database password entered locally. Never commit it, log it, or pass it in a chat. Use an owner-controlled secret mechanism to set OLD_DB_URL. Use TLS. Ensure maintenance window / no concurrent writes during the multiple dump commands, otherwise cross-file consistency is not guaranteed. Coordinate with participants; this document does not activate maintenance mode.
3. In that private directory, follow the current official CLI procedure:
```sh
supabase db dump --db-url "$OLD_DB_URL" -f roles.sql --role-only
supabase db dump --db-url "$OLD_DB_URL" -f schema.sql
supabase db dump --db-url "$OLD_DB_URL" -f data.sql --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
supabase db dump --db-url "$OLD_DB_URL" -f history_schema.sql --schema supabase_migrations
supabase db dump --db-url "$OLD_DB_URL" -f history_data.sql --use-copy --data-only --schema supabase_migrations
```
Stop on any failure; never treat a partial export as complete. Review official instructions for custom auth/storage schema diffs and extensions; capture custom changes separately if present. Check that expected application schemas, auth records, private configs and migration history are represented without displaying their content. Capture counts below within the maintenance window. Back up Storage object bytes independently if any. Save Git commit, version, UTC time, tool versions and checksums in private manifest. Encrypt the complete archive using an established tool (e.g. GPG symmetric encryption with a strong unique passphrase entered interactively), verify decryption and checksums before removing temporary plaintext from the encrypted volume. Unset OLD_DB_URL after use. Store a second encrypted copy separately.
4. Never push backup files or manifests containing live data into GitHub.

## Non-destructive verification query
Run in source immediately before dump and in isolated restore environment; compare privately. No row data or answer keys are returned.
```sql
select
 (select count(*) from auth.users) as accounts,
 (select count(*) from auth.identities) as identities,
 (select count(*) from academy_private.owners) as owners,
 (select count(*) from academy_private.exam_keys) as exam_keys,
 (select count(*) from academy_private.beyond_published_units) as published_units,
 (select count(*) from academy_private.beyond_exam_configs) as exam_configs,
 (select count(*) from academy_private.beyond_exam_configs where enabled) as enabled_exams,
 (select count(*) from public.academy_profiles) as profiles,
 (select count(*) from public.academy_progress) as progress,
 (select count(*) from public.academy_favorites) as favorites,
 (select count(*) from public.academy_notes) as notes,
 (select count(*) from public.academy_attempts) as attempts,
 (select count(*) from public.academy_suggestions) as suggestions,
 (select count(*) from public.academy_course_study) as course_study,
 (select count(*) from public.academy_reports) as reports,
 (select count(*) from public.academy_beyond_events) as beyond_events,
 (select count(*) from public.academy_beyond_exam_attempts) as beyond_attempts,
 (select count(*) from storage.buckets) as buckets,
 (select count(*) from storage.objects) as objects;
```
Also verify RLS on all application tables, direct grants, FK validity, index validity, migration history and RPC permissions. Counts alone do not establish correct restore.

## Restoration drill
Never restore over the live Academy for a drill. Use a fresh isolated local Supabase instance or private separate compatible project after cost review. No public frontend, real OAuth redirects or outgoing communications in test environment. Follow official CLI restore steps for roles, schema and data with single transaction and ON_ERROR_STOP; reconcile migration history and any Auth/Storage customizations separately. Reconfigure secrets/redirects only for test, verify existing sessions are not usable against production/test interchangeably, use synthetic test accounts for functional tests. Check foreign keys, RLS, owner access, progress, notes, exam controls and that restored keys remain private. Record elapsed time, errors and checks; securely remove temporary restored data afterward. Do not resurrect deleted accounts from older backups; reconcile deletion requests before any production restore.

## Gate to stable release
- [x] Free plan and scope reviewed; 18 migrations confirmed.
- [x] Non-destructive baseline inventory captured in current audit.
- [ ] Independent code archive confirmed.
- [ ] Real encrypted database dump produced and second copy verified.
- [ ] Isolated restore completed and tested.
- [ ] Owner approves schedule and retention.
- [ ] Release 66: full regression, browser and physical device tests.

The current connector cannot produce a full PostgreSQL dump or restore a dump to a private local instance. The owner must perform the privileged export/restore in a trusted environment; do not work around this by reading private rows through chat or storing them in GitHub. No actual backup is claimed.
