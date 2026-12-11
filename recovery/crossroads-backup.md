# Crossroads backup and privacy contract (draft release 147)

- Production migration candidate: recovery/draft-crossroads-credit.sql. Do not apply until approval and passing CI.
- The verified receipt resides in academy_private.crossroads_results. It has one row per user, uses a foreign key to auth.users with ON DELETE CASCADE, and has no direct user read/write grant.
- The existing encrypted logical archive procedure must include this private schema and auth identity rows. The synthetic full PostgreSQL dump/restore rehearsal checks restoration of the receipt, its privileges and guarded RPC. It is not a verification of Supabase CLI's production export, an actual backup of production, or a recovery-time guarantee.
- Existing backup-local.sh and verify-backup.sh require a privately held age identity and an output directory outside Git. After generating a real archive, verify the checksum, confirm schema and data include academy_private.crossroads_results and the corresponding identities, and rehearse on a separate environment. Do not put real data in CI or Git.
- Local browser drafts are not part of server backup. Structured draft is included in the user's explicit export; personal free-text notes stay in memory and can be copied into the mission protocol only by user choice.
- Account deletion cascades to the live receipt. Previously created encrypted archives remain subject to the owner's retention policy. No retention interval or backup schedule has been assumed.
- Awards do not add XP; only the first server-confirmed receipt counts. Guest practice is local and does not generate a server award.
