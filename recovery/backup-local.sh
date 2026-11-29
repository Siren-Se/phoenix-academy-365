#!/usr/bin/env bash
# Run only locally, outside the repository, on a trusted encrypted disk.
set -euo pipefail
umask 077
for tool in supabase age tar sha256sum; do command -v "$tool" >/dev/null || { printf 'Missing tool: %s\n' "$tool" >&2; exit 1; }; done
: "${AGE_RECIPIENT:?Set your own age public recipient; keep the private key separately}"
: "${PHOENIX_BACKUP_DIR:?Set a private absolute directory outside the repository}"
[[ "$PHOENIX_BACKUP_DIR" = /* ]] || { echo 'Absolute output directory required' >&2; exit 1; }
mkdir -p -- "$PHOENIX_BACKUP_DIR"
dest="$(cd -- "$PHOENIX_BACKUP_DIR" && pwd -P)"
if command -v git >/dev/null && git -C "$dest" rev-parse --is-inside-work-tree >/dev/null 2>&1; then echo 'Do not use a Git working tree for backups' >&2; exit 1; fi
read -r -s -p 'Supabase database connection string (not logged): ' db_url
printf '\n'
[[ "$db_url" == postgresql://* || "$db_url" == postgres://* ]] || { echo 'Invalid connection string' >&2; exit 1; }
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
work="$(mktemp -d "$dest/.phoenix-working.XXXXXXXX")"
partial="$dest/phoenix-$stamp.tar.gz.age.partial"
final="$dest/phoenix-$stamp.tar.gz.age"
trap 'unset db_url; rm -rf -- "$work"; rm -f -- "$partial"' EXIT
[[ ! -e "$final" && ! -e "$partial" ]] || { echo 'Backup filename already exists' >&2; exit 1; }
# CLI errors may include connection details. Do not publish logs.
supabase db dump --db-url "$db_url" -f "$work/roles.sql" --role-only
supabase db dump --db-url "$db_url" -f "$work/schema.sql"
supabase db dump --db-url "$db_url" -f "$work/data.sql" --use-copy --data-only -x storage.buckets_vectors -x storage.vector_indexes
supabase db dump --db-url "$db_url" -f "$work/history_schema.sql" --schema supabase_migrations
supabase db dump --db-url "$db_url" -f "$work/history_data.sql" --use-copy --data-only --schema supabase_migrations
unset db_url
for f in roles.sql schema.sql data.sql history_schema.sql history_data.sql; do [[ -s "$work/$f" ]] || { echo "Empty dump: $f" >&2; exit 1; }; done
(cd "$work" && sha256sum *.sql > SHA256SUMS)
printf 'UTC=%s\n' "$stamp" > "$work/metadata.txt"
tar -C "$work" -czf - . | age -r "$AGE_RECIPIENT" -o "$partial"
[[ -s "$partial" ]] || { echo 'Empty encrypted archive' >&2; exit 1; }
mv -- "$partial" "$final"
(cd "$dest" && sha256sum "$(basename "$final")" > "$(basename "$final").sha256")
echo 'Encrypted archive created. Verify decryption and restore separately; copy to a second private location.'
