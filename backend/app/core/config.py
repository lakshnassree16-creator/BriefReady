from pathlib import Path
from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    """Application configuration loaded from environment variables or .env."""

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    ENVIRONMENT: str = "development"

    # Neon PostgreSQL connection string (keep strictly server-side)
    DATABASE_URL: str = ""

    # Session & HTTP-only cookie settings
    SESSION_COOKIE_NAME: str = "briefready_session"
    SESSION_EXPIRE_DAYS: int = 7
    COOKIE_SECURE: bool | None = None
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] | None = None
    COOKIE_DOMAIN: str = ""

    # Authentication rate limiting (per IP, sliding window)
    AUTH_RATE_LIMIT_ENABLED: bool = True
    AUTH_LOGIN_MAX_ATTEMPTS: int = 10
    AUTH_LOGIN_WINDOW_SECONDS: int = 300
    AUTH_REGISTER_MAX_ATTEMPTS: int = 5
    AUTH_REGISTER_WINDOW_SECONDS: int = 900

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() == "production"

    @property
    def cors_origins_list(self) -> list[str]:
        origins = [item.strip().rstrip("/") for item in self.CORS_ORIGINS.split(",") if item.strip()]
        return origins or ["http://localhost:5173"]

    @property
    def effective_cookie_secure(self) -> bool:
        if self.effective_cookie_samesite == "none":
            # Browsers unconditionally reject SameSite=None cookies without Secure.
            return True
        if self.COOKIE_SECURE is not None:
            return self.COOKIE_SECURE
        return self.is_production

    @property
    def effective_cookie_samesite(self) -> Literal["lax", "strict", "none"]:
        if self.COOKIE_SAMESITE is not None:
            return self.COOKIE_SAMESITE
        # In production cross-origin (Vercel -> Render) deployments, SameSite=None; Secure is required.
        # When using a same-origin Vercel /api rewrite proxy, set COOKIE_SAMESITE=lax.
        return "none" if self.is_production else "lax"

    @property
    def effective_cookie_domain(self) -> str | None:
        cleaned = self.COOKIE_DOMAIN.strip()
        return cleaned or None

    @property
    def database_configured(self) -> bool:
        return bool(self.DATABASE_URL.strip())


settings = Settings()
