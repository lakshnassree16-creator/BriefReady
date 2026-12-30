from collections.abc import Generator
import logging
import ssl
from threading import Lock
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from fastapi import HTTPException, status
from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

logger = logging.getLogger(__name__)

_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None
_engine_url: str | None = None
_lock = Lock()
_preferred_pg_driver: str | None = None


def _detect_postgres_driver() -> str:
    """Prefer psycopg3 when loadable; fall back to pure-Python pg8000 when blocked (e.g. Windows WDAC/Smart App Control)."""
    global _preferred_pg_driver
    if _preferred_pg_driver is not None:
        return _preferred_pg_driver
    try:
        import psycopg  # noqa: F401
        _preferred_pg_driver = "psycopg"
    except ImportError as exc:
        logger.warning(
            "psycopg could not be loaded (%s); falling back to pure-Python pg8000 driver.",
            exc,
        )
        _preferred_pg_driver = "pg8000"
    return _preferred_pg_driver


def normalize_database_url(raw_url: str) -> str:
    """Normalize PostgreSQL URLs to psycopg3 (or pure-Python pg8000 fallback) while preserving SQLite URLs for tests."""
    url = raw_url.strip()
    if url.startswith("sqlite"):
        return url

    explicit_driver = any(
        marker in url.split("://", 1)[0]
        for marker in ("+psycopg", "+psycopg2", "+pg8000", "+asyncpg")
    )
    if explicit_driver:
        return url

    driver = _detect_postgres_driver()
    if url.startswith("postgres://"):
        return f"postgresql+{driver}://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return f"postgresql+{driver}://" + url[len("postgresql://") :]
    return url


def prepare_engine_url_and_connect_args(url: str) -> tuple[str, dict[str, Any]]:
    """Strip libpq-only query params and configure TLS cleanly for pg8000."""
    connect_args: dict[str, Any] = {}

    if url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
        return url, connect_args

    if url.startswith("postgresql+pg8000://"):
        parts = urlsplit(url)
        query_items = parse_qsl(parts.query, keep_blank_values=True)
        params = {k.lower(): v for k, v in query_items}
        sslmode = params.get("sslmode", "").strip().lower()
        remaining = [
            (k, v)
            for k, v in query_items
            if k.lower() not in {"sslmode", "channel_binding", "sslrootcert", "connect_timeout"}
        ]
        cleaned_url = urlunsplit(
            (parts.scheme, parts.netloc, parts.path, urlencode(remaining), parts.fragment)
        )
        if sslmode != "disable":
            try:
                import certifi

                ssl_ctx = ssl.create_default_context(cafile=certifi.where())
            except ImportError:
                ssl_ctx = ssl.create_default_context()
            connect_args["ssl_context"] = ssl_ctx
        connect_args["timeout"] = 30
        return cleaned_url, connect_args

    return url, connect_args


def _build_engine(url: str) -> Engine:
    effective_url, connect_args = prepare_engine_url_and_connect_args(url)
    engine_kwargs: dict[str, Any] = {"pool_pre_ping": True}

    if not effective_url.startswith("sqlite"):
        # Neon Serverless PostgreSQL pool tuning
        engine_kwargs.update(
            {
                "pool_size": 5,
                "max_overflow": 10,
                "pool_recycle": 300,
                "pool_timeout": 30,
            }
        )

    engine = create_engine(effective_url, connect_args=connect_args, **engine_kwargs)

    if url.startswith("sqlite"):
        @event.listens_for(engine, "connect")
        def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return engine


def get_engine() -> Engine:
    """Lazily initialize and return the SQLAlchemy engine using DATABASE_URL."""
    global _engine, _session_factory, _engine_url

    raw_url = settings.DATABASE_URL.strip()
    if not raw_url:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "DATABASE_NOT_CONFIGURED",
                "message": (
                    "Account authentication and project persistence are unavailable because "
                    "DATABASE_URL is not configured on the backend server. "
                    "You can continue using BriefReady as a guest to generate, edit, copy, and export briefs."
                ),
            },
        )

    normalized = normalize_database_url(raw_url)

    with _lock:
        if _engine is None or _engine_url != normalized:
            if _engine is not None:
                _engine.dispose()
            _engine = _build_engine(normalized)
            _session_factory = sessionmaker(
                bind=_engine,
                autoflush=False,
                autocommit=False,
                expire_on_commit=False,
            )
            _engine_url = normalized

    return _engine


def get_session_factory() -> sessionmaker[Session]:
    get_engine()
    assert _session_factory is not None
    return _session_factory


def reset_engine() -> None:
    """Dispose the active engine (used primarily by tests switching databases)."""
    global _engine, _session_factory, _engine_url
    with _lock:
        if _engine is not None:
            _engine.dispose()
        _engine = None
        _session_factory = None
        _engine_url = None


def get_db() -> Generator[Session, None, None]:
    """Provide a transactional SQLAlchemy database session per request."""
    factory = get_session_factory()
    db = factory()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def check_database_connection() -> bool:
    """Lightweight readiness probe returning False if DB is unconfigured or unreachable."""
    if not settings.database_configured:
        return False
    try:
        engine = get_engine()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
