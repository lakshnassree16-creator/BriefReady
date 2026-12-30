from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.auth_deps import get_current_user, get_session_from_request
from app.core.config import settings
from app.core.security import (
    auth_rate_limiter,
    clear_session_cookie,
    generate_session_token,
    get_client_ip,
    hash_password,
    hash_session_token,
    password_needs_rehash,
    session_expiry_from_now,
    set_session_cookie,
    verify_password,
)
from app.db.models import User, UserSession
from app.db.session import get_db
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    UserResponse,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _issue_session(db: Session, response: Response, user: User) -> None:
    """Create a revocable DB-backed session and attach it via an HTTP-only cookie."""
    # Opportunistically purge expired sessions for this user
    db.execute(
        delete(UserSession).where(
            UserSession.user_id == user.id,
            UserSession.expires_at <= datetime.now(timezone.utc),
        )
    )
    raw_token = generate_session_token()
    session_row = UserSession(
        user_id=user.id,
        token_hash=hash_session_token(raw_token),
        expires_at=session_expiry_from_now(),
    )
    db.add(session_row)
    db.commit()
    set_session_cookie(response, raw_token)


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_user(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Register a new user account with Argon2id password hashing and start a session."""
    client_ip = get_client_ip(request)
    auth_rate_limiter.check(
        key=f"register:{client_ip}",
        max_attempts=settings.AUTH_REGISTER_MAX_ATTEMPTS,
        window_seconds=settings.AUTH_REGISTER_WINDOW_SECONDS,
    )

    existing = db.scalar(select(User.id).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "EMAIL_EXISTS",
                "message": "An account with this email address already exists. Please sign in instead.",
            },
        )

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "EMAIL_EXISTS",
                "message": "An account with this email address already exists. Please sign in instead.",
            },
        ) from exc

    db.refresh(user)
    _issue_session(db, response, user)

    return AuthResponse(
        user=UserResponse.model_validate(user),
        message="Account created successfully.",
    )


@router.post("/login", response_model=AuthResponse)
def login_user(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    """Authenticate an existing user and issue an HTTP-only session cookie."""
    client_ip = get_client_ip(request)
    auth_rate_limiter.check(
        key=f"login:{client_ip}",
        max_attempts=settings.AUTH_LOGIN_MAX_ATTEMPTS,
        window_seconds=settings.AUTH_LOGIN_WINDOW_SECONDS,
    )

    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "Invalid email address or password.",
            },
        )

    if password_needs_rehash(user.password_hash):
        user.password_hash = hash_password(payload.password)
        db.add(user)
        db.commit()

    _issue_session(db, response, user)

    return AuthResponse(
        user=UserResponse.model_validate(user),
        message="Signed in successfully.",
    )


@router.post("/logout", response_model=MessageResponse)
def logout_user(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Revoke the current server-side session and clear the HTTP-only cookie."""
    session_row = get_session_from_request(request, db)
    if session_row is not None:
        db.delete(session_row)
        db.commit()
    clear_session_cookie(response)
    return MessageResponse(message="Signed out successfully.")


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    """Return the authenticated user's profile."""
    return UserResponse.model_validate(current_user)
