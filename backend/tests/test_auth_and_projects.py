from fastapi.testclient import TestClient
import pytest
from sqlalchemy import select

from app.core.config import settings
from app.core.security import auth_rate_limiter
from app.db.base import Base
from app.db.models import Project, User, UserSession
from app.db.session import get_engine, reset_engine
from app.main import app


SAMPLE_REQUEST = (
    "I need a website for my college. Students should log in and see their attendance and marks. "
    "Teachers should manage student records. It should work on mobile. We need it as soon as possible."
)


@pytest.fixture()
def isolated_db(tmp_path, monkeypatch):
    """Provide a fresh isolated SQLite database per test matching production schema."""
    db_path = tmp_path / "briefready_test.db"
    monkeypatch.setattr(settings, "DATABASE_URL", f"sqlite:///{db_path}")
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    monkeypatch.setattr(settings, "COOKIE_SECURE", False)
    monkeypatch.setattr(settings, "COOKIE_SAMESITE", "lax")
    monkeypatch.setattr(settings, "AUTH_RATE_LIMIT_ENABLED", True)
    auth_rate_limiter.reset()
    reset_engine()

    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    yield engine

    reset_engine()
    auth_rate_limiter.reset()


def _register(client: TestClient, full_name: str, email: str, password: str = "StrongPass1"):
    return client.post(
        "/api/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "password": password,
            "confirm_password": password,
        },
    )


def _generate_demo_brief(client: TestClient, raw_request: str = SAMPLE_REQUEST) -> dict:
    res = client.post(
        "/api/briefs/analyze",
        json={"raw_request": raw_request, "mode": "demo"},
    )
    assert res.status_code == 200
    return res.json()


def test_registration_hashes_password_and_sets_httponly_cookie(isolated_db):
    client = TestClient(app)
    res = _register(client, "Alice Mercer", "alice@example.com", "StrongPass1")
    assert res.status_code == 201
    data = res.json()
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["full_name"] == "Alice Mercer"
    assert "password" not in data["user"]
    assert "password_hash" not in data["user"]

    # Cookie must be HttpOnly
    set_cookie = res.headers.get("set-cookie", "").lower()
    assert settings.SESSION_COOKIE_NAME.lower() in set_cookie
    assert "httponly" in set_cookie

    # Verify DB stores Argon2id hash, never plaintext
    from sqlalchemy.orm import Session

    with Session(isolated_db) as db:
        user = db.scalar(select(User).where(User.email == "alice@example.com"))
        assert user is not None
        assert user.password_hash != "StrongPass1"
        assert user.password_hash.startswith("$argon2")


def test_duplicate_email_rejected_case_insensitively(isolated_db):
    client = TestClient(app)
    first = _register(client, "Alice", "alice@example.com")
    assert first.status_code == 201

    second = _register(client, "Alice Duplicate", "ALICE@EXAMPLE.COM")
    assert second.status_code == 409
    assert second.json()["detail"]["code"] == "EMAIL_EXISTS"


def test_registration_validation_errors(isolated_db):
    client = TestClient(app)

    bad_email = _register(client, "Alice", "not-an-email")
    assert bad_email.status_code == 422

    weak_pw = _register(client, "Alice", "weak@example.com", "short")
    assert weak_pw.status_code == 422

    no_digit = _register(client, "Alice", "nodigit@example.com", "NoDigitsHere")
    assert no_digit.status_code == 422

    mismatch = client.post(
        "/api/auth/register",
        json={
            "full_name": "Alice",
            "email": "mismatch@example.com",
            "password": "StrongPass1",
            "confirm_password": "DifferentPass1",
        },
    )
    assert mismatch.status_code == 422


def test_login_logout_and_session_invalidation(isolated_db):
    client = TestClient(app)
    reg = _register(client, "Bob Stone", "bob@example.com", "StrongPass1")
    assert reg.status_code == 201

    # Save raw cookie token before logout to verify server-side revocation
    old_token = client.cookies.get(settings.SESSION_COOKIE_NAME)
    assert old_token

    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "bob@example.com"

    # Logout revokes DB session and clears cookie
    out = client.post("/api/auth/logout")
    assert out.status_code == 200
    assert client.get("/api/auth/me").status_code == 401

    # Replaying old cookie after logout MUST fail
    replay_client = TestClient(app)
    replay_client.cookies.set(settings.SESSION_COOKIE_NAME, old_token)
    assert replay_client.get("/api/auth/me").status_code == 401

    # Invalid login fails safely
    bad_pw = client.post("/api/auth/login", json={"email": "bob@example.com", "password": "WrongPassword9"})
    assert bad_pw.status_code == 401
    assert bad_pw.json()["detail"]["code"] == "INVALID_CREDENTIALS"

    unknown = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "WrongPassword9"})
    assert unknown.status_code == 401

    # Valid login succeeds
    good = client.post("/api/auth/login", json={"email": "bob@example.com", "password": "StrongPass1"})
    assert good.status_code == 200
    assert client.get("/api/auth/me").status_code == 200


def test_protected_projects_require_authentication(isolated_db):
    client = TestClient(app)
    assert client.get("/api/projects").status_code == 401
    assert client.get("/api/auth/me").status_code == 401
    brief = _generate_demo_brief(client)
    res = client.post(
        "/api/projects",
        json={
            "title": brief["project_title"],
            "original_request": brief["original_request"],
            "brief_data": brief,
        },
    )
    assert res.status_code == 401


def test_full_project_crud_and_persistence_across_logout_login(isolated_db):
    client = TestClient(app)
    # Guest generates brief first
    brief = _generate_demo_brief(client)

    # Registers and saves the previously generated brief
    assert _register(client, "Carol Dev", "carol@example.com").status_code == 201
    create_res = client.post(
        "/api/projects",
        json={
            "title": "College Portal v1",
            "original_request": brief["original_request"],
            "brief_data": brief,
            "status": "draft",
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    project_id = created["id"]
    assert created["title"] == "College Portal v1"
    assert created["requirements_count"] == len(brief["confirmed_requirements"])
    assert created["pending_decisions_count"] == len(brief["missing_decisions"])

    # Edit brief, toggle deliverable checkbox, add notes, update status
    edited_brief = {**created["brief_data"]}
    edited_brief["overview"] = "Updated college portal overview after kickoff."
    edited_brief["custom_notes"] = "Client confirmed Phase 1 starts next month."
    edited_brief["deliverables"][0]["completed"] = True

    update_res = client.put(
        f"/api/projects/{project_id}",
        json={
            "title": "College Portal — Phase 1",
            "status": "in_review",
            "brief_data": edited_brief,
        },
    )
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["title"] == "College Portal — Phase 1"
    assert updated["status"] == "in_review"
    assert updated["deliverables_completed"] == 1

    # Logout and log back in (simulating refresh / another device)
    assert client.post("/api/auth/logout").status_code == 200
    assert client.post("/api/auth/login", json={"email": "carol@example.com", "password": "StrongPass1"}).status_code == 200

    # List, search, filter, sort
    listed = client.get("/api/projects?search=Phase&status=in_review&sort=updated_desc")
    assert listed.status_code == 200
    items = listed.json()
    assert len(items) == 1
    assert items[0]["id"] == project_id

    # Reopen saved project and verify all edits persisted
    reopened = client.get(f"/api/projects/{project_id}")
    assert reopened.status_code == 200
    data = reopened.json()
    assert data["brief_data"]["overview"] == "Updated college portal overview after kickoff."
    assert data["brief_data"]["custom_notes"] == "Client confirmed Phase 1 starts next month."
    assert data["brief_data"]["deliverables"][0]["completed"] is True

    # Delete project
    delete_res = client.delete(f"/api/projects/{project_id}")
    assert delete_res.status_code == 204
    assert client.get(f"/api/projects/{project_id}").status_code == 404
    assert client.get("/api/projects").json() == []


def test_user_data_isolation_and_spoofed_user_id_ignored(isolated_db):
    client_a = TestClient(app)
    client_b = TestClient(app)

    reg_a = _register(client_a, "User A", "a@example.com")
    reg_b = _register(client_b, "User B", "b@example.com")
    assert reg_a.status_code == 201 and reg_b.status_code == 201
    user_b_id = reg_b.json()["user"]["id"]

    brief = _generate_demo_brief(client_a)
    # Attempt to spoof user_id belonging to User B in payload
    create_a = client_a.post(
        "/api/projects",
        json={
            "title": "User A Confidential Brief",
            "original_request": brief["original_request"],
            "brief_data": brief,
            "user_id": user_b_id,
        },
    )
    assert create_a.status_code == 201
    project_id = create_a.json()["id"]

    # User A sees it; User B sees empty list and cannot read, update, or delete
    assert len(client_a.get("/api/projects").json()) == 1
    assert client_b.get("/api/projects").json() == []
    assert client_b.get(f"/api/projects/{project_id}").status_code == 404
    assert client_b.put(f"/api/projects/{project_id}", json={"title": "Hacked Title"}).status_code == 404
    assert client_b.delete(f"/api/projects/{project_id}").status_code == 404

    # Confirm User A's project was untouched
    check_a = client_a.get(f"/api/projects/{project_id}")
    assert check_a.status_code == 200
    assert check_a.json()["title"] == "User A Confidential Brief"


def test_login_rate_limiting(isolated_db, monkeypatch):
    monkeypatch.setattr(settings, "AUTH_LOGIN_MAX_ATTEMPTS", 3)
    monkeypatch.setattr(settings, "AUTH_LOGIN_WINDOW_SECONDS", 60)
    auth_rate_limiter.reset()

    client = TestClient(app)
    for _ in range(3):
        r = client.post("/api/auth/login", json={"email": "x@example.com", "password": "BadPassword1"})
        assert r.status_code == 401

    limited = client.post("/api/auth/login", json={"email": "x@example.com", "password": "BadPassword1"})
    assert limited.status_code == 429
    assert "retry-after" in {k.lower() for k in limited.headers.keys()}


def test_missing_database_url_keeps_guest_workflow_working(monkeypatch):
    monkeypatch.setattr(settings, "DATABASE_URL", "")
    reset_engine()
    client = TestClient(app)

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["database_configured"] is False

    # Guest generation still works
    brief = _generate_demo_brief(client)
    assert brief["analysis_mode"] == "demo"

    # Auth endpoints fail cleanly with 503
    me = client.get("/api/auth/me")
    assert me.status_code == 503
    assert me.json()["detail"]["code"] == "DATABASE_NOT_CONFIGURED"
