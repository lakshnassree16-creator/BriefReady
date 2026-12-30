"""Idempotent development seed script for BriefReady.

Creates or verifies a single sample development user account using the
application's existing Argon2id password hashing implementation.

Refuses to run when ENVIRONMENT=production.

Usage (from backend/):
    .\\.venv\\Scripts\\python.exe seed.py
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

# Ensure `app` package is importable regardless of current working directory.
BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import func, select  # noqa: E402

from app.core.config import settings  # noqa: E402
from app.core.security import (  # noqa: E402
    hash_password,
    password_needs_rehash,
    validate_password_policy,
    verify_password,
)
from app.db.models import User  # noqa: E402
from app.db.session import get_session_factory  # noqa: E402

DEFAULT_DEMO_EMAIL = "demo@briefready.com"
DEFAULT_DEMO_PASSWORD = "BriefReady@2026"
DEFAULT_DEMO_FULL_NAME = "BriefReady Demo User"


def seed_demo_user() -> int:
    if settings.is_production:
        print(
            "REFUSED: Sample user seeding is disabled when ENVIRONMENT=production.",
            file=sys.stderr,
        )
        return 1

    if not settings.database_configured:
        print(
            "ERROR: DATABASE_URL is not configured in backend/.env.",
            file=sys.stderr,
        )
        return 1

    email = os.getenv("SEED_DEMO_EMAIL", DEFAULT_DEMO_EMAIL).strip().lower()
    password = os.getenv("SEED_DEMO_PASSWORD", DEFAULT_DEMO_PASSWORD)
    full_name = os.getenv("SEED_DEMO_FULL_NAME", DEFAULT_DEMO_FULL_NAME).strip()

    validate_password_policy(password)

    session_factory = get_session_factory()
    with session_factory() as db:
        existing = db.scalar(
            select(User).where(func.lower(User.email) == email)
        )

        if existing is not None:
            pw_ok = verify_password(password, existing.password_hash)
            hash_is_argon2 = existing.password_hash.startswith("$argon2")
            print(f"Existing sample user found: id={existing.id}, email={existing.email}")
            print(f"  full_name={existing.full_name}")
            print(f"  argon2_hash={hash_is_argon2}")
            print(f"  password_verified={pw_ok}")
            print(f"  needs_rehash={password_needs_rehash(existing.password_hash)}")
            if not pw_ok:
                print(
                    "WARNING: Existing user account password does not match the configured "
                    "sample password. Existing account was NOT overwritten.",
                    file=sys.stderr,
                )
                return 2
            return 0

        user = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(password),
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        # Verify stored hash round-trips through the auth verifier.
        verified = verify_password(password, user.password_hash)
        if not verified or not user.password_hash.startswith("$argon2"):
            print("ERROR: Stored password hash failed verification!", file=sys.stderr)
            return 3

        print(f"Created sample user: id={user.id}, email={user.email}")
        print(f"  full_name={user.full_name}")
        print(f"  argon2_hash={user.password_hash.startswith('$argon2')}")
        print(f"  password_verified={verified}")
        return 0


if __name__ == "__main__":
    raise SystemExit(seed_demo_user())
