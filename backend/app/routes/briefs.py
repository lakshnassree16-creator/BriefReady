import re
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.core.config import settings
from app.schemas.brief import AnalyzeBriefRequest, BriefResponse
from app.services.demo_service import analyze_with_demo
from app.services.export_service import generate_docx, generate_pdf
from app.services.gemini_service import GeminiServiceError, analyze_with_gemini

router = APIRouter(prefix="/api", tags=["briefs"])


def _safe_filename(title: str, ext: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", title.lower()).strip("-") or "briefready-brief"
    return f"{slug[:60]}.{ext}"


@router.get("/health")
async def health_check() -> dict:
    """Report backend readiness and service configuration flags (no secrets)."""
    return {
        "status": "ok",
        "service": "BriefReady API",
        "gemini_configured": bool(settings.GEMINI_API_KEY.strip()),
        "gemini_model": settings.GEMINI_MODEL,
        "database_configured": settings.database_configured,
    }


@router.post("/briefs/analyze", response_model=BriefResponse)
async def analyze_brief(payload: AnalyzeBriefRequest) -> BriefResponse:
    """Analyze an unstructured project request into an evidence-backed brief."""
    if payload.mode == "demo":
        return analyze_with_demo(payload.raw_request)

    try:
        return await analyze_with_gemini(payload.raw_request)
    except GeminiServiceError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={
                "code": exc.code,
                "message": exc.message,
                "can_use_demo": True,
            },
        ) from exc


@router.post("/briefs/export/pdf")
async def export_brief_pdf(brief: BriefResponse) -> Response:
    """Export the current (possibly user-edited) brief as a PDF file."""
    pdf_bytes = generate_pdf(brief)
    filename = _safe_filename(brief.project_title, "pdf")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/briefs/export/docx")
async def export_brief_docx(brief: BriefResponse) -> Response:
    """Export the current (possibly user-edited) brief as a DOCX Word file."""
    docx_bytes = generate_docx(brief)
    filename = _safe_filename(brief.project_title, "docx")
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
