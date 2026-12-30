from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.brief import BriefResponse

ProjectStatus = Literal["draft", "in_review", "approved", "archived"]


class ProjectCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    original_request: str = Field(..., min_length=1, max_length=25000)
    brief_data: BriefResponse
    status: ProjectStatus = "draft"

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Project title cannot be empty.")
        return cleaned

    @field_validator("original_request")
    @classmethod
    def clean_original_request(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Original request cannot be empty.")
        return cleaned


class ProjectUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    original_request: str | None = Field(default=None, min_length=1, max_length=25000)
    brief_data: BriefResponse | None = None
    status: ProjectStatus | None = None

    @field_validator("title")
    @classmethod
    def clean_optional_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Project title cannot be empty.")
        return cleaned


class ProjectSummaryResponse(BaseModel):
    """Lightweight project card representation for the My Projects dashboard."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    short_description: str
    status: ProjectStatus
    requirements_count: int
    pending_decisions_count: int
    deliverables_completed: int
    deliverables_total: int
    analysis_mode: str
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    """Full saved project including complete structured brief JSONB."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    original_request: str
    brief_data: dict
    status: ProjectStatus
    requirements_count: int
    pending_decisions_count: int
    deliverables_completed: int
    deliverables_total: int
    created_at: datetime
    updated_at: datetime
