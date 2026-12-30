import re
from app.schemas.brief import (
    BriefResponse,
    ClarificationQuestion,
    ConfirmedRequirement,
    DeliverableItem,
    GeminiBriefOutput,
    MissingDecision,
    PotentialConflict,
    UnclearWording,
)
from app.utils.quote_verifier import verify_and_normalize_brief

VAGUE_PHRASES: list[tuple[str, str, str]] = [
    (
        r"\bas soon as possible\b|\basap\b",
        "Expresses urgency without a calendar date, milestone, or launch window.",
        "Confirm the exact target launch date, MVP deadline, and whether phased delivery is acceptable.",
    ),
    (
        r"\buser[- ]friendly\b|\beasy to use\b|\bintuitive\b",
        "Subjective usability claim with no measurable UX or accessibility criteria.",
        "Define target user proficiency, accessibility standards (e.g., WCAG AA), and key usability flows.",
    ),
    (
        r"\badvanced features\b|\bmodern\b|\bsmart\b",
        "Open-ended scope label that hides concrete functional requirements.",
        "List the exact capabilities expected in v1 versus future phases.",
    ),
    (
        r"\bsecure\b|\bsafe\b|\bprotected\b",
        "Does not specify authentication, encryption, compliance, or role boundaries.",
        "Clarify authentication method, data sensitivity, compliance rules, and permission levels.",
    ),
    (
        r"\bfast\b|\bhigh performance\b|\bscalable\b",
        "Lacks concrete latency targets, concurrency numbers, or traffic expectations.",
        "Specify expected active users, peak concurrent load, and acceptable response times.",
    ),
    (
        r"\bwork on mobile\b|\bmobile[- ]friendly\b|\bresponsive\b",
        "Ambiguous between a responsive web app, PWA, or dedicated native iOS/Android apps.",
        "Confirm whether responsive mobile browser support is sufficient or native mobile apps are required.",
    ),
    (
        r"\bsoon\b|\bquickly\b|\burgent\b",
        "Relative timeframe cannot be translated into sprint capacity or resource planning.",
        "Provide a concrete target date and identify any external event driving the timeline.",
    ),
    (
        r"\baffordable\b|\blow cost\b|\bcheap\b|\bbudget[- ]friendly\b",
        "Provides no numeric budget ceiling or cost constraints.",
        "Establish an approved budget range for development and ongoing hosting/maintenance.",
    ),
]

CONFLICT_RULES: list[tuple[str, str, str, str]] = [
    (
        r"\bno login\b|\bwithout (?:any )?login\b|\bno authentication\b|\bpublic access only\b",
        r"\b(?:users?|students?|teachers?|admins?|customers?) (?:must|should|need to) log ?in\b|\blogin\b|\bprivate accounts?\b|\brole[- ]based\b",
        "Contradictory authentication requirements: one statement avoids login while another requires user sign-in.",
        "Clarify which areas are public and which roles require authenticated accounts.",
    ),
    (
        r"\bweb[- ]only\b|\bno mobile app\b|\bdesktop only\b",
        r"\bnative (?:ios|android|mobile) app\b|\bapp store\b|\bplay store\b|\bwork offline on phones\b",
        "Conflicting platform targets between web/desktop-only scope and native mobile app expectations.",
        "Confirm the exact target platforms for Phase 1 so engineering scope is unambiguous.",
    ),
    (
        r"\bzero budget\b|\bfree\b|\bno cost\b",
        r"\b24/7 (?:support|sla)\b|\bdedicated servers?\b|\bcustom enterprise\b|\bpaid (?:sms|ai|payment)\b",
        "Budget constraint conflicts with infrastructure or operational expectations that incur recurring costs.",
        "Align third-party/hosting costs with a realistic operational budget.",
    ),
    (
        r"\boffline[- ]first\b|\bwork completely offline\b|\bno internet\b",
        r"\breal[- ]time (?:sync|chat|tracking|live updates)\b",
        "Offline-only operation conflicts with continuous real-time synchronization expectations.",
        "Define which workflows must queue offline and which require live connectivity.",
    ),
]


def _split_sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+|\n+", text.strip())
    return [p.strip() for p in parts if len(p.strip()) >= 4]


def _categorize_sentence(sentence: str) -> str:
    lower = sentence.lower()
    if any(k in lower for k in ["log in", "login", "auth", "password", "role", "admin", "permission"]):
        return "Authentication & Access"
    if any(k in lower for k in ["mobile", "ios", "android", "responsive", "device", "browser"]):
        return "Platform & Compatibility"
    if any(k in lower for k in ["pay", "checkout", "cart", "order", "invoice", "stripe", "shipping"]):
        return "Commerce & Payments"
    if any(k in lower for k in ["attendance", "marks", "grade", "student", "teacher", "record", "data", "report"]):
        return "Data & Workflows"
    return "Functional"


def _infer_title(raw_request: str) -> str:
    lower = raw_request.lower()
    if "college" in lower or "student" in lower or "attendance" in lower:
        return "College Student & Faculty Portal"
    if any(k in lower for k in ["shop", "store", "e-commerce", "ecommerce", "product", "cart"]):
        return "E-Commerce Storefront Platform"
    if any(k in lower for k in ["mobile app", "ios", "android"]):
        return "Mobile Application Initiative"
    first_clause = _split_sentences(raw_request)[0] if _split_sentences(raw_request) else raw_request
    words = first_clause.split()[:7]
    title = " ".join(words).rstrip(".,!?:;")
    return f"{title} — Project Brief" if title else "Client Project Brief"


def _extract_users(raw_request: str) -> list[str]:
    candidates = [
        ("Students", r"\bstudents?\b"),
        ("Teachers / Faculty", r"\bteachers?\b|\bfaculty\b|\binstructors?\b"),
        ("Administrators", r"\badmins?\b|\badministrators?\b|\bstaff\b"),
        ("Customers / Shoppers", r"\bcustomers?\b|\bshoppers?\b|\bbuyers?\b"),
        ("Mobile Users", r"\bmobile\b"),
        ("End Users", r"\busers?\b|\bclients?\b"),
    ]
    found = [label for label, pat in candidates if re.search(pat, raw_request, re.IGNORECASE)]
    return found or ["Primary End Users (to be confirmed with client)"]


def analyze_with_demo(raw_request: str) -> BriefResponse:
    """
    Deterministic, clearly-labelled Demo Mode analyzer.
    Extracts real verbatim quotations from the supplied request without fabricating facts.
    Intended strictly as an explicit fallback when Gemini API access is unavailable.
    """
    sentences = _split_sentences(raw_request)
    confirmed: list[ConfirmedRequirement] = []
    unclear: list[UnclearWording] = []
    deliverables: list[DeliverableItem] = []

    for sentence in sentences:
        lower = sentence.lower()
        # Skip pure timeline/urgency-only statements from confirmed functional requirements
        is_pure_urgency = bool(re.fullmatch(r".*\b(asap|as soon as possible|urgent|quickly)\b.*", lower)) and len(sentence.split()) <= 8
        if is_pure_urgency:
            continue

        category = _categorize_sentence(sentence)
        confirmed.append(
            ConfirmedRequirement(
                description=f"Support explicit client requirement: {sentence.rstrip('.')}.",
                source_quote=sentence,
                category=category,
                status="confirmed",
            )
        )
        deliverables.append(
            DeliverableItem(
                title=f"Implement & verify: {sentence.rstrip('.')}",
                completed=False,
                category=category,
            )
        )

    for pattern, reason, clarification in VAGUE_PHRASES:
        match = re.search(pattern, raw_request, flags=re.IGNORECASE)
        if match:
            unclear.append(
                UnclearWording(
                    original_quote=match.group(0),
                    reason=reason,
                    clarification_needed=clarification,
                )
            )

    lower_all = raw_request.lower()
    missing: list[MissingDecision] = []
    missing_checks = [
        (
            not re.search(r"\b\d{4}\b|\bjan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\bweeks?\b|\bmonths?\b", lower_all),
            "Exact delivery deadline & milestones",
            "No concrete target launch date or phased milestone schedule was provided.",
            "critical",
        ),
        (
            not re.search(r"\$\d+|\bbudget\b|\busd\b|\binr\b|\beur\b", lower_all),
            "Project budget & ongoing operational cost ceiling",
            "No development budget or infrastructure spending limit was mentioned.",
            "critical",
        ),
        (
            not re.search(r"\breact\b|\bpython\b|\bnode\b|\bpostgres\b|\bflutter\b|\bnext\b|\bwordpress\b", lower_all),
            "Preferred technology stack & integrations",
            "No required programming languages, frameworks, or existing systems to integrate with were specified.",
            "important",
        ),
        (
            not re.search(r"\boauth\b|\bsso\b|\b2fa\b|\bmfa\b|\bemail\b|\bjwt\b", lower_all),
            "Authentication & security model",
            "Exact sign-in mechanism, password recovery, and role permissions are not defined.",
            "critical" if "log in" in lower_all or "login" in lower_all else "important",
        ),
        (
            not re.search(r"\baws\b|\bvercel\b|\brender\b|\bcloud\b|\bhosting\b|\bon-prem\b", lower_all),
            "Hosting, deployment & domain ownership",
            "Target hosting environment and who owns cloud accounts/domains were not specified.",
            "important",
        ),
        (
            not re.search(r"\b\d+\s*(?:users?|students?|orders?|requests?)\b", lower_all),
            "Expected user scale & data volume",
            "Concurrent usage and total record volume are unknown, affecting architecture sizing.",
            "important",
        ),
        (
            not re.search(r"\bmaintenance\b|\bsupport\b|\bsla\b|\bhandover\b", lower_all),
            "Post-launch maintenance & support plan",
            "No ownership plan for bug fixes, backups, and future updates was stated.",
            "optional",
        ),
    ]

    for condition, decision, reason, priority in missing_checks:
        if condition:
            missing.append(MissingDecision(decision=decision, reason=reason, priority=priority))

    if any(k in lower_all for k in ["shop", "store", "e-commerce", "ecommerce", "product", "order"]):
        if not re.search(r"\bstripe\b|\brazorpay\b|\bpaypal\b|\bupi\b|\bcard\b", lower_all):
            missing.append(
                MissingDecision(
                    decision="Payment gateway & checkout methods",
                    reason="E-commerce request lacks payment provider, currency, and tax/refund rules.",
                    priority="critical",
                )
            )
        if not re.search(r"\bshipping\b|\bdelivery\b|\bcourier\b|\bpickup\b", lower_all):
            missing.append(
                MissingDecision(
                    decision="Shipping, delivery zones & fulfillment workflow",
                    reason="Physical/digital delivery rules and order tracking expectations are missing.",
                    priority="critical",
                )
            )

    conflicts: list[PotentialConflict] = []
    for pat_a, pat_b, summary, impact in CONFLICT_RULES:
        match_a = re.search(pat_a, raw_request, flags=re.IGNORECASE)
        match_b = re.search(pat_b, raw_request, flags=re.IGNORECASE)
        if match_a and match_b and match_a.group(0).lower() != match_b.group(0).lower():
            conflicts.append(
                PotentialConflict(
                    summary=summary,
                    quote_a=match_a.group(0),
                    quote_b=match_b.group(0),
                    impact=impact,
                )
            )

    questions: list[ClarificationQuestion] = [
        ClarificationQuestion(
            question="What is the exact target launch date, and which core capabilities must ship in Phase 1 versus later releases?",
            priority="critical",
            focus_area="Deadline & Scope",
        ),
        ClarificationQuestion(
            question="What is the approved budget range covering design, development, and monthly hosting or third-party services?",
            priority="critical",
            focus_area="Budget",
        ),
        ClarificationQuestion(
            question="Which distinct user roles exist, what actions can each role perform, and how should accounts be created or verified?",
            priority="critical",
            focus_area="Functionality & Security",
        ),
        ClarificationQuestion(
            question="Are there existing databases, spreadsheets, or third-party tools that this system must import from or integrate with?",
            priority="important",
            focus_area="Technical",
        ),
        ClarificationQuestion(
            question="Does 'mobile' require a responsive web application only, or dedicated installable iOS and Android apps?",
            priority="important",
            focus_area="Deliverables",
        ),
        ClarificationQuestion(
            question="Who will maintain content updates, backups, and support requests after handover?",
            priority="optional",
            focus_area="Maintenance",
        ),
    ]

    if not deliverables:
        deliverables.append(
            DeliverableItem(
                title="Complete discovery workshop to lock down Phase 1 functional scope",
                completed=False,
                category="Discovery",
            )
        )

    title = _infer_title(raw_request)
    users = _extract_users(raw_request)

    raw_output = GeminiBriefOutput(
        project_title=title,
        project_purpose=f"Translate the client's initial request into an actionable Phase 1 plan for {title}.",
        overview=(
            f"Demo-mode structural breakdown of the supplied request ({len(raw_request)} characters). "
            f"Extracted {len(confirmed)} grounded statement(s), flagged {len(unclear)} unclear phrase(s), "
            f"and surfaced {len(missing)} open decision(s) requiring client sign-off."
        ),
        objectives=[
            "Deliver the explicitly requested core capabilities without unverified scope assumptions.",
            "Resolve critical deadline, budget, and role-permission gaps prior to build kickoff.",
        ],
        target_users=users,
        confirmed_requirements=confirmed,
        unclear_wording=unclear,
        missing_decisions=missing,
        deliverables=deliverables,
        clarification_questions=questions,
        potential_conflicts=conflicts,
    )

    return verify_and_normalize_brief(
        raw_output=raw_output,
        original_request=raw_request,
        analysis_mode="demo",
        model_used="deterministic-demo-v1 (non-AI fallback)",
    )
