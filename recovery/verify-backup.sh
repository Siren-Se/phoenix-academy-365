#!/usr/bin/env bash
# Local verification only; no database connection or extraction to disk.
set +x
set -euo pipefail
umask 077
: "${AGE_IDENTITY_FILE:?Set your local age identity file}"
[[ $# -eq 1 && -f "$1" && -r "$AGE_IDENTITY_FILE" ]] || { echo 'Usage: verify-backup.sh archive.age (local identity required)' >&2; exit 1; }
script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
age -d -i "$AGE_IDENTITY_FILE" -- "$1" | python3 "$script_dir/verify-archive.py"
