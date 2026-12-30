from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routes.auth import router as auth_router
from app.routes.briefs import router as briefs_router
from app.routes.projects import router as projects_router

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


@app.get("/")
async def root() -> dict:
    return {
        "name": "BriefReady API",
        "version": "2.1.0",
        "docs": "/docs",
        "health": "/api/health",
    }
