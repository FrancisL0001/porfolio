"""Print an argon2 hash for ADMIN_PASSWORD_HASH. Usage: python -m app.hash_password"""

import getpass
import sys

from app.services.auth import hash_password

MIN_LENGTH = 12


def main() -> int:
    password = getpass.getpass("Admin password: ")
    if len(password) < MIN_LENGTH:
        print(f"Use at least {MIN_LENGTH} characters.", file=sys.stderr)
        return 1
    if getpass.getpass("Repeat it: ") != password:
        print("The passwords do not match.", file=sys.stderr)
        return 1
    print(hash_password(password))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
