"""Validate decrypted tar stream without writing member data to disk."""
import hashlib
import re
import sys
import tarfile

FILES = {"roles.sql", "schema.sql", "data.sql", "history_schema.sql", "history_data.sql", "metadata.txt"}
EXPECTED = FILES | {"SHA256SUMS"}
try:
    seen = {}
    manifest = None
    with tarfile.open(fileobj=sys.stdin.buffer, mode="r|gz") as archive:
        for member in archive:
            name = member.name
            if name not in EXPECTED or name in seen or not member.isfile() or member.size <= 0:
                raise ValueError("Unexpected, duplicate, nonregular or empty archive member")
            stream = archive.extractfile(member)
            digest = hashlib.sha256()
            if name == "SHA256SUMS":
                if member.size > 4096:
                    raise ValueError("Oversize checksum manifest")
                manifest = stream.read().decode("ascii")
                digest.update(manifest.encode("ascii"))
            else:
                for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                    digest.update(chunk)
            seen[name] = digest.hexdigest()
    if set(seen) != EXPECTED or manifest is None:
        raise ValueError("Missing archive member")
    checks = {}
    for line in manifest.splitlines():
        match = re.fullmatch(r"([0-9a-f]{64})  ([a-zA-Z_.]+)", line)
        if not match or match[2] not in FILES or match[2] in checks:
            raise ValueError("Invalid checksum manifest")
        checks[match[2]] = match[1]
    if set(checks) != FILES or any(checks[name] != seen[name] for name in FILES):
        raise ValueError("Checksum mismatch")
    # Consume the remaining age plaintext so authentication completes.
    while sys.stdin.buffer.read(1024 * 1024):
        pass
except (OSError, ValueError, UnicodeError, tarfile.TarError, EOFError):
    print("Archive verification failed", file=sys.stderr)
    sys.exit(1)
print("Archive member checksums verified")
