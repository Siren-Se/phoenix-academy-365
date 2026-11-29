# PHOENIX Academy · Release 64 (database stabilization)

29.11.2026. Frontend remains release 63: no client or service-worker changes are needed for this database-only patch.

## Applied and verified

Supabase migration `20261129120102_release_64_beyond_exam_foreign_key_index`:

```sql
CREATE INDEX IF NOT EXISTS beyond_exam_config_fk_idx
ON public.academy_beyond_exam_attempts (course_key, exam_key, version);
```

Index is valid and ready. Performance advisor no longer reports the unindexed foreign key. Both currently unused indexes are retained (reports and the new exam-config index); there is not enough workload to judge their usefulness. No changes to RLS, grants or learning records.

## Authentication review

Both existing identities use custom Telegram OAuth; zero accounts have stored password hashes. This does not establish that other providers are disabled. Leaked-password protection remains disabled and is a Pro-or-higher feature per https://supabase.com/docs/guides/auth/password-security. Review provider settings in the dashboard; retain Telegram and disable unneeded providers only after confirming their intended use. No paid plan or Auth settings changed. Four private RLS/no-policy informational findings remain intentionally closed to direct access; do not add permissive policies to silence them.

## Pending gates

- Verify Auth provider settings and permitted redirects in dashboard.
- Release 65: encrypted private backup and restoration drill; never commit account records, answer keys, or secrets to public GitHub.
- Release 66: regression and browser test results, real Telegram login, two-account isolation and synchronization, physical mobile devices, export/deletion test on disposable account.
- Public launch: policy decisions, support contact and legal review; keep university exams disabled until content is ready.

No claim of full production readiness or successful browser tests. Follow the gates before stable 1.0.
