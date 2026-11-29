#!/usr/bin/env bash
# Synthetic only. Real age encryption, mocked database export; no network to DB.
set -euo pipefail
umask 077
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
mkdir "$work/bin" "$work/output" "$work/fail" "$work/wrong"
age-keygen -o "$work/identity" >/dev/null 2>&1
age-keygen -o "$work/other" >/dev/null 2>&1
export AGE_IDENTITY_FILE="$work/identity"
export AGE_RECIPIENT="$(age-keygen -y "$AGE_IDENTITY_FILE")"
export PHOENIX_BACKUP_DIR="$work/output"
cat > "$work/bin/supabase" <<'MOCK'
#!/usr/bin/env bash
set -eu
while [[ $# -gt 0 ]]; do
  if [[ "$1" == -f ]]; then f="$2"; shift 2; else shift; fi
done
if [[ "${FAIL_DUMP:-0}" == 1 && "$f" == */data.sql ]]; then exit 9; fi
printf '%s\n' '-- synthetic SQL only' > "$f"
MOCK
chmod +x "$work/bin/supabase"
export PATH="$work/bin:$PATH"
run_backup() { printf 'postgresql://synthetic.invalid/postgres\n' | bash "$root/recovery/backup-local.sh"; }
run_backup
run_backup
mapfile -t archives < <(find "$work/output" -name '*.tar.gz.age' -type f)
[[ "${#archives[@]}" == 2 ]]
for a in "${archives[@]}"; do
  bash "$root/recovery/verify-backup.sh" "$a"
  (cd "$work/output" && sha256sum -c "$(basename "$a").sha256")
done
export FAIL_DUMP=1 PHOENIX_BACKUP_DIR="$work/fail"
if run_backup; then echo 'Failed dump was published' >&2; exit 1; fi
[[ -z "$(find "$work/fail" -mindepth 1 -print -quit)" ]]
unset FAIL_DUMP
export PHOENIX_BACKUP_DIR="$work/wrong" AGE_IDENTITY_FILE="$work/other"
if run_backup; then echo 'Wrong identity accepted' >&2; exit 1; fi
[[ -z "$(find "$work/wrong" -mindepth 1 -print -quit)" ]]
export AGE_IDENTITY_FILE="$work/identity"
head -c 128 "${archives[0]}" > "$work/truncated.age"
if bash "$root/recovery/verify-backup.sh" "$work/truncated.age"; then echo 'Truncated archive accepted' >&2; exit 1; fi
mkdir "$work/bad"
printf 'synthetic' > "$work/bad/roles.sql"
tar -C "$work/bad" -czf - roles.sql | age -r "$AGE_RECIPIENT" -o "$work/missing.age"
if bash "$root/recovery/verify-backup.sh" "$work/missing.age"; then echo 'Incomplete manifest accepted' >&2; exit 1; fi
echo 'PASS: encrypted synthetic backup, independent filenames, checksum, wrong key, truncated archive, failed dump and missing manifest'
