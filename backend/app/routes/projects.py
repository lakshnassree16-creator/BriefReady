from datetime import datetime, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import asc, desc, select
from sqlalchemy.orm import Session

from app.core.auth_deps import get_current_user
from app.db.models import Project, User
from app.db.session import get_db
from app.schemas.project import (
    ProjectCreateRequest,
    ProjectDetailResponse,
    ProjectStatus,
    ProjectSummaryResponse,
    ProjectUpdateRequest,
)

router = APIRouter(prefix="/api/projects", tags=["projects"])

SortOption = Literal["updated_desc", "updated_asc", "created_desc", "title_asc"]


def _extract_metrics(brief_data: dict) -> dict:
    confirmed = brief_data.get("confirmed_requirements") or []
    missing = brief_data.get("missing_decisions") or []
    deliverables = brief_data.get("deliverables") or []
    overview = (brief_data.get("overview") or brief_data.get("project_purpose") or "").strip()
    if len(overview) > 180:
        short_desc = overview[:177].rstrip() + "..."
    else:
        short_desc = overview or "Structured project brief saved in BriefReady."

    completed_count = sum(1 for item in deliverables if isinstance(item, dict) and item.get("completed"))

    return {
        "short_description": short_desc,
        "requirements_count": len(confirmed) if isinstance(confirmed, list) else 0,
        "pending_decisions_count": len(missing) if isinstance(missing, list) else 0,
        "deliverables_completed": completed_count,
        "deliverables_total": len(deliverables) if isinstance(deliverables, list) else 0,
        "analysis_mode": str(brief_data.get("analysis_mode") or "gemini"),
    }


def _to_summary(project: Project) -> ProjectSummaryResponse:
    metrics = _extract_metrics(project.brief_data or {})
    return ProjectSummaryResponse(
        id=project.id,
        title=project.title,
        short_description=metrics["short_description"],
        status=project.status,  # type: ignore[arg-type]
        requirements_count=metrics["requirements_count"],
        pending_decisions_count=metrics["pending_decisions_count"],
        deliverables_completed=metrics["deliverables_completed"],
        deliverables_total=metrics["deliverables_total"],
        analysis_mode=metrics["analysis_mode"],
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def _to_detail(project: Project) -> ProjectDetailResponse:
    metrics = _extract_metrics(project.brief_data or {})
    return ProjectDetailResponse(
        id=project.id,
        title=project.title,
        original_request=project.original_request,
        brief_data=project.brief_data or {},
        status=project.status,  # type: ignore[arg-type]
        requirements_count=metrics["requirements_count"],
        pending_decisions_count=metrics["pending_decisions_count"],
        deliverables_completed=metrics["deliverables_completed"],
        deliverables_total=metrics["deliverables_total"],
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def _get_owned_project_or_404(db: Session, project_id: UUID, user_id: UUID) -> Project:
    """Strictly scope every single-project lookup to the authenticated owner."""
    project = db.scalar(
        select(Project).where(Project.id == project_id, Project.user_id == user_id)
    )
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "PROJECT_NOT_FOUND",
                "message": "Project not found.",
            },
        )
    return project


@router.get("", response_model=list[ProjectSummaryResponse])
def list_projects(
    search: str = Query(default="", max_length=120),
    project_status: ProjectStatus | None = Query(default=None, alias="status"),
    sort: SortOption = Query(default="updated_desc"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ProjectSummaryResponse]:
    """List only the authenticated user's saved projects with search, filter, and sorting."""
    stmt = select(Project).where(Project.user_id == current_user.id)

    if project_status is not None:
        stmt = stmt.where(Project.status == project_status)

    order_clause = {
        "updated_desc": desc(Project.updated_at),
        "updated_asc": asc(Project.updated_at),
        "created_desc": desc(Project.created_at),
        "title_asc": asc(Project.title),
    }[sort]
    stmt = stmt.order_by(order_clause)

    projects = list(db.scalars(stmt).all())

    query = search.strip().lower()
    if query:
        filtered: list[Project] = []
        for proj in projects:
            brief_data = proj.brief_data or {}
            haystack = " ".join(
                [
                    proj.title or "",
                    proj.original_request or "",
                    str(brief_data.get("overview") or ""),
                    str(brief_data.get("project_purpose") or ""),
                ]
            ).lower()
            if query in haystack:
                filtered.append(proj)
        projects = filtered

    return [_to_summary(p) for p in projects]


@router.post("", response_model=ProjectDetailResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectDetailResponse:
    """Save a generated/edited project brief under the authenticated user's account."""
    brief_dict = payload.brief_data.model_dump()
    brief_dict["project_title"] = payload.title

    project = Project(
        user_id=current_user.id,  # Never accept user_id from request payload
        title=payload.title,
        original_request=payload.original_request,
        brief_data=brief_dict,
        status=payload.status,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _to_detail(project)


@router.get("/{project_id}", response_model=ProjectDetailResponse)
def get_project(
    project_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectDetailResponse:
    """Fetch a single saved project owned by the authenticated user."""
    project = _get_owned_project_or_404(db, project_id, current_user.id)
    return _to_detail(project)


@router.put("/{project_id}", response_model=ProjectDetailResponse)
def update_project(
    project_id: UUID,
    payload: ProjectUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectDetailResponse:
    """Update a saved project's title, status, original request, or brief content."""
    project = _get_owned_project_or_404(db, project_id, current_user.id)

    if payload.title is not None:
        project.title = payload.title

    if payload.original_request is not None:
        project.original_request = payload.original_request

    if payload.status is not None:
        project.status = payload.status

    if payload.brief_data is not None:
        updated_brief = payload.brief_data.model_dump()
        updated_brief["project_title"] = project.title
        project.brief_data = updated_brief
    elif payload.title is not None and isinstance(project.brief_data, dict):
        # Keep title synchronized inside brief_data JSONB when renaming from dashboard
        project.brief_data = {**project.brief_data, "project_title": project.title}

    project.updated_at = datetime.now(timezone.utc)
    db.add(project)
    db.commit()
    db.refresh(project)
    return _to_detail(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Permanently delete a saved project owned by the authenticated user."""
    project = _get_owned_project_or_404(db, project_id, current_user.id)
    db.delete(project)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
