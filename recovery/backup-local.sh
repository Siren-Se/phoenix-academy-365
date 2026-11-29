#!/usr/bin/env bash
# Linux / WSL; run only on a trusted encrypted disk, outside Git.
set +x
set -euo pipefail
umask 077
for tool in supabase age tar sha256sum python3 git; do command -v "$tool" >/dev/null || { printf 'Missing tool: %s\n' "$tool" >&2; exit 1; }; done
: "${AGE_RECIPIENT:?Set your own age public recipient}"
: "${AGE_IDENTITY_FILE:?Set the local path to your own age identity for verification}"
: "${PHOENIX_BACKUP_DIR:?Set a private absolute directory outside the repository}"
[[ -r "$AGE_IDENTITY_FILE" ]] || { echo 'Identity not readable' >&2; exit 1; }
[[ "$PHOENIX_BACKUP_DIR" = /* ]] || { echo 'Absolute output directory required' >&2; exit 1; }
mkdir -p -- "$PHOENIX_BACKUP_DIR"
dest="$(cd -- "$PHOENIX_BACKUP_DIR" && pwd -P)"
if git -C "$dest" rev-parse --is-inside-work-tree >/dev/null 2>&1; then echo 'Do not use a Git working tree for backups' >&2; exit 1; fi
script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
read -r -s -p 'Supabase database connection string (not logged): ' db_url
printf '\n'
[[ "$db_url" == postgresql://* || "$db_url" == postgres://* ]] || { echo 'Invalid connection string' >&2; exit 1; }
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
work="$(mktemp -d "$dest/.phoenix-working.XXXXXXXX")"
trap 'unset db_url; rm -rf -- "$work"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
suffix="${work##*.}"
final="$dest/phoenix-$stamp-$suffix.tar.gz.age"
dump() {
  # Suppress potentially sensitive CLI diagnostics from terminal/CI logs.
  if ! supabase db dump --db-url "$db_url" "$@" > "$work/dump.log" 2>&1; then
    echo 'Dump failed; no archive published. Check CLI configuration privately.' >&2
    exit 1
  fi
}
dump -f "$work/roles.sql" --role-only
dump -f "$work/schema.sql"
dump -f "$work/data.sql" --use-copy --data-only -x storage.buckets_vectors -x storage.vector_indexes
dump -f "$work/history_schema.sql" --schema supabase_migrations
dump -f "$work/history_data.sql" --use-copy --data-only --schema supabase_migrations
unset db_url
files=(roles.sql schema.sql data.sql history_schema.sql history_data.sql)
for f in "${files[@]}"; do [[ -s "$work/$f" ]] || { echo "Empty dump: $f" >&2; exit 1; }; done
printf 'UTC=%s\nFORMAT=phoenix-logical-v2\n' "$stamp" > "$work/metadata.txt"
(cd "$work" && sha256sum "${files[@]}" metadata.txt > SHA256SUMS)
tar -C "$work" -czf - "${files[@]}" metadata.txt SHA256SUMS | age -r "$AGE_RECIPIENT" -o "$work/archive.age"
bash "$script_dir/verify-backup.sh" "$work/archive.age"
# Hard link publishes the verified ciphertext atomically, without overwriting.
ln -- "$work/archive.age" "$final"
if ! (cd "$dest" && sha256sum "$(basename "$final")" > "$work/archive.sha256" && ln -- "$work/archive.sha256" "$(basename "$final").sha256"); then
  echo 'Verified encrypted archive exists, but external checksum could not be published.' >&2
  exit 1
fi
echo 'Verified encrypted logical archive created. Isolated database restore and second private copy still required.'
