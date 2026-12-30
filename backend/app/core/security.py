from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
import hashlib
import re
import secrets
from threading import Lock
import time

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from fastapi import HTTPException, Request, Response, status

from app.core.config import settings

# Argon2id with OWASP-recommended parameters (via argon2-cffi)
_password_hasher = PasswordHasher()

PASSWORD_MIN_LENGTH = 8
PASSWORD_MAX_LENGTH = 128


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against a stored Argon2id hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def password_needs_rehash(password_hash: str) -> bool:
    try:
        return _password_hasher.check_needs_rehash(password_hash)
    except (VerificationError, InvalidHashError):
        return False


def validate_password_policy(password: str) -> str:
    """Enforce a sensible password policy with clear user-facing errors."""
    if len(password) < PASSWORD_MIN_LENGTH:
        raise ValueError(f"Password must be at least {PASSWORD_MIN_LENGTH} characters long.")
    if len(password) > PASSWORD_MAX_LENGTH:
        raise ValueError(f"Password must be at most {PASSWORD_MAX_LENGTH} characters long.")
    if not re.search(r"[a-z]", password):
        raise ValueError("Password must include at least one lowercase letter.")
    if not re.search(r"[A-Z]", password):
        raise ValueError("Password must include at least one uppercase letter.")
    if not re.search(r"\d", password):
        raise ValueError("Password must include at least one number.")
    return password


def generate_session_token() -> str:
    """Generate a cryptographically strong opaque session token."""
    return secrets.token_urlsafe(48)


def hash_session_token(raw_token: str) -> str:
    """Store only the SHA-256 digest of the session token in the database."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def session_expiry_from_now() -> datetime:
    days = max(1, min(int(settings.SESSION_EXPIRE_DAYS), 90))
    return datetime.now(timezone.utc) + timedelta(days=days)


def set_session_cookie(response: Response, raw_token: str) -> None:
    max_age = max(1, min(int(settings.SESSION_EXPIRE_DAYS), 90)) * 24 * 60 * 60
    cookie_kwargs: dict = {
        "key": settings.SESSION_COOKIE_NAME,
        "value": raw_token,
        "max_age": max_age,
        "httponly": True,
        "secure": settings.effective_cookie_secure,
        "samesite": settings.effective_cookie_samesite,
        "path": "/",
    }
    domain = settings.effective_cookie_domain
    if domain:
        cookie_kwargs["domain"] = domain
    response.set_cookie(**cookie_kwargs)


def clear_session_cookie(response: Response) -> None:
    cookie_kwargs: dict = {
        "key": settings.SESSION_COOKIE_NAME,
        "path": "/",
        "httponly": True,
        "secure": settings.effective_cookie_secure,
        "samesite": settings.effective_cookie_samesite,
    }
    domain = settings.effective_cookie_domain
    if domain:
        cookie_kwargs["domain"] = domain
    response.delete_cookie(**cookie_kwargs)


def get_client_ip(request: Request) -> str:
    """Resolve client IP respecting reverse-proxy X-Forwarded-For header safely."""
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        first_ip = forwarded.split(",")[0].strip()
        if first_ip:
            return first_ip
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


class SlidingWindowRateLimiter:
    """Lightweight in-memory sliding-window rate limiter for auth endpoints."""

    def __init__(self) -> None:
        self._events: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str, max_attempts: int, window_seconds: int) -> None:
        if not settings.AUTH_RATE_LIMIT_ENABLED:
            return
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._events[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_attempts:
                retry_after = max(1, int(window_seconds - (now - bucket[0])))
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail={
                        "code": "RATE_LIMITED",
                        "message": "Too many attempts. Please wait a moment and try again.",
                    },
                    headers={"Retry-After": str(retry_after)},
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._events.clear()


auth_rate_limiter = SlidingWindowRateLimiter()
