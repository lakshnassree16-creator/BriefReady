import re
from uuid import uuid4
from app.schemas.brief import (
    BriefResponse,
    ConfirmedRequirement,
    GeminiBriefOutput,
    MissingDecision,
    UnclearWording,
)


def _find_exact_quote_slice(quote: str, source_text: str) -> str | None:
    """
    Verify that `quote` appears in `source_text`.
    Returns the exact substring from `source_text` if found (exact, case-insensitive,
    or whitespace-collapsed match), or None if no grounded match exists.
    """
    cleaned = quote.strip().strip('"').strip("'").strip()
    if len(cleaned) < 2:
        return None

    # 1. Exact substring match
    idx = source_text.find(cleaned)
    if idx != -1:
        return source_text[idx : idx + len(cleaned)]

    # 2. Case-insensitive substring match -> return exact casing from source_text
    lower_idx = source_text.lower().find(cleaned.lower())
    if lower_idx != -1:
        return source_text[lower_idx : lower_idx + len(cleaned)]

    # 3. Whitespace-tolerant regex match against original source_text
    tokens = [re.escape(tok) for tok in cleaned.split() if tok]
    if not tokens:
        return None
    pattern = r"\s+".join(tokens)
    match = re.search(pattern, source_text, flags=re.IGNORECASE)
    if match:
        return match.group(0)

    return None


def _short_id(prefix: str, index: int) -> str:
    return f"{prefix}-{index + 1}-{uuid4().hex[:4]}"


def verify_and_normalize_brief(
    raw_output: GeminiBriefOutput,
    original_request: str,
    analysis_mode: str,
    model_used: str,
) -> BriefResponse:
    """
    Enforce anti-hallucination guarantees on structured AI output:
    - Confirm every confirmed requirement has a verbatim quote present in original_request.
    - Deduplicate requirements.
    - Preserve exact original_request.
    - Assign deterministic/unique IDs for UI editing.
    """
    verified_requirements: list[ConfirmedRequirement] = []
    demoted_decisions: list[MissingDecision] = []
    seen_descriptions: set[str] = set()

    for idx, req in enumerate(raw_output.confirmed_requirements):
        desc_key = re.sub(r"\s+", " ", req.description.strip().lower())
        if not desc_key or desc_key in seen_descriptions:
            continue

        exact_quote = _find_exact_quote_slice(req.source_quote, original_request)
        if exact_quote:
            seen_descriptions.add(desc_key)
            verified_requirements.append(
                ConfirmedRequirement(
                    id=req.id or _short_id("req", len(verified_requirements)),
                    description=req.description.strip(),
                    source_quote=exact_quote,
                    category=req.category.strip() or "Functional",
                    status="confirmed",
                    quote_verified=True,
                )
            )
        else:
            # Never keep an ungrounded requirement in confirmed_requirements
            demoted_decisions.append(
                MissingDecision(
                    id=_short_id("miss-demoted", idx),
                    decision=req.description.strip(),
                    reason=(
                        "Flagged during verification because no exact supporting quote was found "
                        "in the original request; confirm with the client before treating as scope."
                    ),
                    priority="important",
                )
            )

    verified_unclear: list[UnclearWording] = []
    seen_unclear: set[str] = set()
    for item in raw_output.unclear_wording:
        exact_quote = _find_exact_quote_slice(item.original_quote, original_request)
        quote_text = exact_quote if exact_quote else item.original_quote.strip()
        key = quote_text.lower()
        if not quote_text or key in seen_unclear:
            continue
        seen_unclear.add(key)
        verified_unclear.append(
            UnclearWording(
                id=item.id or _short_id("unc", len(verified_unclear)),
                original_quote=quote_text,
                reason=item.reason.strip(),
                clarification_needed=item.clarification_needed.strip(),
                quote_verified=bool(exact_quote),
            )
        )

    missing_decisions = []
    seen_decisions: set[str] = set()
    for item in [*raw_output.missing_decisions, *demoted_decisions]:
        key = re.sub(r"\s+", " ", item.decision.strip().lower())
        if not key or key in seen_decisions:
            continue
        seen_decisions.add(key)
        missing_decisions.append(
            MissingDecision(
                id=item.id or _short_id("miss", len(missing_decisions)),
                decision=item.decision.strip(),
                reason=item.reason.strip(),
                priority=item.priority,
            )
        )

    deliverables = []
    for item in raw_output.deliverables:
        deliverables.append(
            item.model_copy(
                update={
                    "id": item.id or _short_id("deliv", len(deliverables)),
                    "title": item.title.strip(),
                    "category": (item.category or "Deliverable").strip(),
                }
            )
        )

    questions = []
    for item in raw_output.clarification_questions:
        questions.append(
            item.model_copy(
                update={
                    "id": item.id or _short_id("q", len(questions)),
                    "question": item.question.strip(),
                    "focus_area": (item.focus_area or "Scope").strip(),
                }
            )
        )

    conflicts = []
    for item in raw_output.potential_conflicts:
        qa = _find_exact_quote_slice(item.quote_a, original_request)
        qb = _find_exact_quote_slice(item.quote_b, original_request)
        # Only retain conflicts backed by two distinct quotes present in the source text
        if qa and qb and qa.lower() != qb.lower():
            conflicts.append(
                item.model_copy(
                    update={
                        "id": item.id or _short_id("conf", len(conflicts)),
                        "summary": item.summary.strip(),
                        "quote_a": qa,
                        "quote_b": qb,
                        "impact": item.impact.strip(),
                    }
                )
            )

    return BriefResponse(
        project_title=raw_output.project_title.strip(),
        project_purpose=raw_output.project_purpose.strip(),
        overview=raw_output.overview.strip(),
        objectives=[o.strip() for o in raw_output.objectives if o.strip()],
        target_users=[u.strip() for u in raw_output.target_users if u.strip()],
        confirmed_requirements=verified_requirements,
        unclear_wording=verified_unclear,
        missing_decisions=missing_decisions,
        original_request=original_request,
        deliverables=deliverables,
        clarification_questions=questions,
        potential_conflicts=conflicts,
        analysis_mode=analysis_mode,
        model_used=model_used,
        custom_notes="",
    )
