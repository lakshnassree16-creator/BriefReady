import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routes.auth import router as auth_router
from app.routes.briefs import router as briefs_router
from app.routes.projects import router as projects_router

logger = logging.getLogger(__name__)

app = FastAPI(
    title="BriefReady API",
    description="AI-Powered Project Requirement Analysis & Brief Generation Platform",
    version="2.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept"],
)

app.include_router(briefs_router)
app.include_router(auth_router)
app.include_router(projects_router)

if not settings.is_production and any(o.startswith("https://") for o in settings.cors_origins_list):
    logger.warning(
        "HTTPS origin detected in CORS_ORIGINS while ENVIRONMENT=%s "
        "(effective cookie settings: secure=%s, samesite=%s). "
        "Set ENVIRONMENT=production on Render to enable production cookie defaults.",
        settings.ENVIRONMENT,
        settings.effective_cookie_secure,
        settings.effective_cookie_samesite,
    )


@app.get("/")
async def root() -> dict:
    return {
        "name": "BriefReady API",
        "version": "2.1.0",
        "docs": "/docs",
        "health": "/api/health",
    }
