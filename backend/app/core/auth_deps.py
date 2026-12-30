from datetime import datetime, timezone
from uuid import UUID

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_session_token
from app.db.models import User, UserSession
from app.db.session import get_db


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def get_session_from_request(request: Request, db: Session) -> UserSession | None:
    """Look up an active, non-expired server-side session from the HTTP-only cookie."""
    raw_token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    if not raw_token:
        return None

    token_digest = hash_session_token(raw_token)
    session_row = db.scalar(
        select(UserSession).where(UserSession.token_hash == token_digest)
    )
    if session_row is None:
        return None

    if _ensure_utc(session_row.expires_at) <= datetime.now(timezone.utc):
        # Clean up expired session opportunistically
        db.delete(session_row)
        db.commit()
        return None

    return session_row


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    """Require a valid authenticated session cookie and return the corresponding User."""
    session_row = get_session_from_request(request, db)
    if session_row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "NOT_AUTHENTICATED",
                "message": "Authentication required. Please sign in to continue.",
            },
        )

    user = db.get(User, session_row.user_id)
    if user is None:
        db.delete(session_row)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "INVALID_SESSION",
                "message": "Your session is no longer valid. Please sign in again.",
            },
        )

    return user


def get_current_user_id(current_user: User = Depends(get_current_user)) -> UUID:
    return current_user.id
