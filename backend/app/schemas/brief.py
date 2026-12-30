from typing import Literal
from pydantic import BaseModel, Field, field_validator


PriorityLevel = Literal["critical", "important", "optional"]


class AnalyzeBriefRequest(BaseModel):
    """Incoming project request payload submitted for AI brief analysis."""

    raw_request: str = Field(
        ...,
        min_length=10,
        max_length=15000,
        description="Raw, unstructured project request text from a client or stakeholder.",
    )
    mode: Literal["gemini", "demo"] = Field(
        default="gemini",
        description="Analysis engine mode. Live 'gemini' is default; 'demo' is an explicit offline fallback.",
    )

    @field_validator("raw_request")
    @classmethod
    def validate_non_empty_request(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 10:
            raise ValueError("Project request must contain at least 10 non-whitespace characters.")
        return cleaned


class ConfirmedRequirement(BaseModel):
    id: str = Field(default="")
    description: str = Field(..., min_length=1)
    source_quote: str = Field(..., min_length=1)
    category: str = Field(default="Functional")
    status: Literal["confirmed"] = "confirmed"
    quote_verified: bool = True


class UnclearWording(BaseModel):
    id: str = Field(default="")
    original_quote: str = Field(..., min_length=1)
    reason: str = Field(..., min_length=1)
    clarification_needed: str = Field(..., min_length=1)
    quote_verified: bool = True


class MissingDecision(BaseModel):
    id: str = Field(default="")
    decision: str = Field(..., min_length=1)
    reason: str = Field(..., min_length=1)
    priority: PriorityLevel = "important"


class DeliverableItem(BaseModel):
    id: str = Field(default="")
    title: str = Field(..., min_length=1)
    completed: bool = False
    category: str = Field(default="Deliverable")


class ClarificationQuestion(BaseModel):
    id: str = Field(default="")
    question: str = Field(..., min_length=1)
    priority: PriorityLevel = "important"
    focus_area: str = Field(default="Scope")


class PotentialConflict(BaseModel):
    id: str = Field(default="")
    summary: str = Field(..., min_length=1)
    quote_a: str = Field(..., min_length=1)
    quote_b: str = Field(..., min_length=1)
    impact: str = Field(default="")


class GeminiBriefOutput(BaseModel):
    """Strict structured JSON schema expected from Gemini."""

    project_title: str = Field(..., min_length=1)
    project_purpose: str = Field(..., min_length=1)
    overview: str = Field(..., min_length=1)
    objectives: list[str] = Field(default_factory=list)
    target_users: list[str] = Field(default_factory=list)
    confirmed_requirements: list[ConfirmedRequirement] = Field(default_factory=list)
    unclear_wording: list[UnclearWording] = Field(default_factory=list)
    missing_decisions: list[MissingDecision] = Field(default_factory=list)
    deliverables: list[DeliverableItem] = Field(default_factory=list)
    clarification_questions: list[ClarificationQuestion] = Field(default_factory=list)
    potential_conflicts: list[PotentialConflict] = Field(default_factory=list)


class BriefResponse(GeminiBriefOutput):
    """Complete API & export payload including verbatim source request and provenance."""

    original_request: str
    analysis_mode: Literal["gemini", "demo"] = "gemini"
    model_used: str = ""
    custom_notes: str = ""
