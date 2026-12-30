from fastapi.testclient import TestClient
from app.main import app
from app.schemas.brief import ConfirmedRequirement, GeminiBriefOutput
from app.utils.quote_verifier import verify_and_normalize_brief

client = TestClient(app)

TEST_REQUEST_1_COLLEGE = (
    "I need a website for my college. Students should log in and see their attendance and marks. "
    "Teachers should manage student records. It should work on mobile. We need it as soon as possible."
)

TEST_REQUEST_2_ECOMMERCE = (
    "Build a small e-commerce website to sell handmade ceramics and gift boxes. "
    "Shoppers should browse products by category, add items to a cart, and place orders online. "
    "We want it to look modern and user friendly."
)

TEST_REQUEST_3_MOBILE_APP = (
    "We want a mobile application for local fitness trainers to assign daily workout plans "
    "and track client progress. It needs to be fast and secure, and ready soon."
)

TEST_REQUEST_4_CONFLICTS = (
    "Students must log in with private accounts to view grades, and teachers should manage class records. "
    "However, there should be no login or authentication anywhere on the site so visitors can open everything immediately. "
    "Also keep it web-only with no mobile app, while delivering a native iOS app on the App Store."
)

TEST_REQUEST_5_SHORT = "Need a booking website for a dental clinic."


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert "gemini_configured" in data


def test_validation_rejects_too_short_input():
    res = client.post("/api/briefs/analyze", json={"raw_request": "hi", "mode": "demo"})
    assert res.status_code == 422


def test_gemini_mode_returns_explicit_error_when_key_missing(monkeypatch):
    from app.core import config

    monkeypatch.setattr(config.settings, "GEMINI_API_KEY", "")
    res = client.post(
        "/api/briefs/analyze",
        json={"raw_request": TEST_REQUEST_1_COLLEGE, "mode": "gemini"},
    )
    assert res.status_code == 503
    detail = res.json()["detail"]
    assert detail["code"] == "MISSING_API_KEY"
    assert detail["can_use_demo"] is True


def test_quote_verifier_demotes_ungrounded_requirement():
    raw_output = GeminiBriefOutput(
        project_title="College Portal",
        project_purpose="Manage attendance and marks",
        overview="Portal summary.",
        objectives=["Track attendance"],
        target_users=["Students"],
        confirmed_requirements=[
            ConfirmedRequirement(
                description="Students can log in and view attendance",
                source_quote="Students should log in and see their attendance and marks",
                category="Functional",
            ),
            ConfirmedRequirement(
                description="Must integrate with SAP ERP via SSO",
                source_quote="Integrate with SAP ERP using SAML SSO",
                category="Technical",
            ),
        ],
    )
    verified = verify_and_normalize_brief(
        raw_output=raw_output,
        original_request=TEST_REQUEST_1_COLLEGE,
        analysis_mode="gemini",
        model_used="gemini-3.5-flash-lite",
    )
    assert len(verified.confirmed_requirements) == 1
    assert verified.confirmed_requirements[0].source_quote in TEST_REQUEST_1_COLLEGE
    assert any("SAP ERP" in item.decision for item in verified.missing_decisions)
    assert verified.original_request == TEST_REQUEST_1_COLLEGE


def test_scenario_1_college_demo_workflow():
    res = client.post(
        "/api/briefs/analyze",
        json={"raw_request": TEST_REQUEST_1_COLLEGE, "mode": "demo"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["analysis_mode"] == "demo"
    assert data["original_request"] == TEST_REQUEST_1_COLLEGE
    assert len(data["confirmed_requirements"]) >= 3
    for req in data["confirmed_requirements"]:
        assert req["source_quote"] in TEST_REQUEST_1_COLLEGE
        assert req["quote_verified"] is True
    unclear_quotes = [u["original_quote"].lower() for u in data["unclear_wording"]]
    assert any("as soon as possible" in q for q in unclear_quotes)
    assert len(data["missing_decisions"]) >= 3
    assert len(data["deliverables"]) >= 1
    assert len(data["clarification_questions"]) >= 3
    assert data["potential_conflicts"] == []


def test_scenario_2_ecommerce_missing_payment_and_delivery():
    res = client.post(
        "/api/briefs/analyze",
        json={"raw_request": TEST_REQUEST_2_ECOMMERCE, "mode": "demo"},
    )
    assert res.status_code == 200
    data = res.json()
    decisions_text = " ".join(d["decision"].lower() for d in data["missing_decisions"])
    assert "payment" in decisions_text
    assert "shipping" in decisions_text or "delivery" in decisions_text
    assert any("user friendly" in u["original_quote"].lower() for u in data["unclear_wording"])


def test_scenario_3_mobile_app_unclear_deadline_and_security():
    res = client.post(
        "/api/briefs/analyze",
        json={"raw_request": TEST_REQUEST_3_MOBILE_APP, "mode": "demo"},
    )
    assert res.status_code == 200
    data = res.json()
    unclear_quotes = " ".join(u["original_quote"].lower() for u in data["unclear_wording"])
    assert "fast" in unclear_quotes
    assert "secure" in unclear_quotes
    assert "soon" in unclear_quotes


def test_scenario_4_contradictory_instructions_detected():
    res = client.post(
        "/api/briefs/analyze",
        json={"raw_request": TEST_REQUEST_4_CONFLICTS, "mode": "demo"},
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data["potential_conflicts"]) >= 2
    for conflict in data["potential_conflicts"]:
        assert conflict["quote_a"] in TEST_REQUEST_4_CONFLICTS
        assert conflict["quote_b"] in TEST_REQUEST_4_CONFLICTS


def test_scenario_5_short_incomplete_request():
    res = client.post(
        "/api/briefs/analyze",
        json={"raw_request": TEST_REQUEST_5_SHORT, "mode": "demo"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["original_request"] == TEST_REQUEST_5_SHORT
    assert len(data["missing_decisions"]) >= 4
    assert len(data["clarification_questions"]) >= 3


def test_pdf_and_docx_exports():
    res = client.post(
        "/api/briefs/analyze",
        json={"raw_request": TEST_REQUEST_1_COLLEGE, "mode": "demo"},
    )
    brief = res.json()
    brief["custom_notes"] = "Client requested Phase 1 focus on attendance."

    pdf_res = client.post("/api/briefs/export/pdf", json=brief)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF")

    docx_res = client.post("/api/briefs/export/docx", json=brief)
    assert docx_res.status_code == 200
    assert (
        docx_res.headers["content-type"]
        == "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    assert docx_res.content.startswith(b"PK")


def test_gemini_error_mapping_for_unavailable_model_and_quota(monkeypatch):
    from google.genai import errors as genai_errors
    from app.core import config
    from app.services import gemini_service

    monkeypatch.setattr(config.settings, "GEMINI_API_KEY", "test-key")
    monkeypatch.setattr(config.settings, "GEMINI_MODEL", "gemini-2.5-flash")

    def raise_404(*args, **kwargs):
        raise genai_errors.ClientError(
            404,
            {"error": {"code": 404, "message": "Model not found", "status": "NOT_FOUND"}},
        )

    monkeypatch.setattr(gemini_service, "_call_gemini_sync", raise_404)
    res_404 = client.post(
        "/api/briefs/analyze",
        json={"raw_request": TEST_REQUEST_1_COLLEGE, "mode": "gemini"},
    )
    assert res_404.status_code == 502
    assert res_404.json()["detail"]["code"] == "MODEL_UNAVAILABLE"

    def raise_429(*args, **kwargs):
        raise genai_errors.ClientError(
            429,
            {"error": {"code": 429, "message": "Quota exceeded", "status": "RESOURCE_EXHAUSTED"}},
        )

    monkeypatch.setattr(gemini_service, "_call_gemini_sync", raise_429)
    res_429 = client.post(
        "/api/briefs/analyze",
        json={"raw_request": TEST_REQUEST_1_COLLEGE, "mode": "gemini"},
    )
    assert res_429.status_code == 429
    assert res_429.json()["detail"]["code"] == "RATE_LIMITED"
