"""Phase 3 — authentication, JWT, and role-based access tests."""

import pytest
from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.auth import (
    create_token,
    decode_token,
    ensure_centre_access,
    hash_password,
    require_role,
    verify_password,
)
from app.db.models import User
from app.db.session import get_db
from tests.conftest import auth_header


def test_password_hashing_and_jwt_round_trip():
    hashed = hash_password("pass123")
    assert hashed != "pass123"
    assert verify_password("pass123", hashed) is True
    assert verify_password("wrong", hashed) is False

    token = create_token({"sub": "admin", "role": "admin", "centre_id": None})
    payload = decode_token(token)
    assert payload["sub"] == "admin"
    assert payload["role"] == "admin"
    assert "exp" in payload


@pytest.mark.parametrize(
    ("username", "password", "expected_role", "expected_centre"),
    [
        ("admin", "admin123", "admin", None),
        ("officer", "officer123", "monitoring_officer", None),
        ("manager_delhi", "manager123", "centre_manager", "DEL-01"),
        ("manager_mumbai", "manager123", "centre_manager", "MUM-02"),
    ],
)
def test_login_all_demo_users(
    client, username, password, expected_role, expected_centre
):
    resp = client.post("/auth/login", json={"username": username, "password": password})
    assert resp.status_code == 200
    body = resp.json()
    assert body["token_type"] == "bearer"
    payload = decode_token(body["access_token"])
    assert payload["sub"] == username
    assert payload["role"] == expected_role
    assert payload["centre_id"] == expected_centre


def test_login_wrong_password_and_unknown_user_return_401(client):
    bad_pw = client.post(
        "/auth/login", json={"username": "admin", "password": "wrongpassword"}
    )
    assert bad_pw.status_code == 401
    assert "detail" in bad_pw.json()

    unknown = client.post(
        "/auth/login", json={"username": "nobody", "password": "admin123"}
    )
    assert unknown.status_code == 401


def test_me_returns_current_user_for_each_role(
    client, admin_token, officer_token, manager_delhi_token, manager_mumbai_token
):
    expectations = [
        (admin_token, "admin", "admin", None),
        (officer_token, "officer", "monitoring_officer", None),
        (manager_delhi_token, "manager_delhi", "centre_manager", "DEL-01"),
        (manager_mumbai_token, "manager_mumbai", "centre_manager", "MUM-02"),
    ]
    for token, expected_username, expected_role, expected_centre in expectations:
        resp = client.get("/auth/me", headers=auth_header(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["username"] == expected_username
        assert data["role"] == expected_role
        assert data["centre_id"] == expected_centre
        assert "password_hash" not in data


def test_me_requires_valid_token(client):
    missing = client.get("/auth/me")
    assert missing.status_code == 401

    invalid = client.get("/auth/me", headers=auth_header("not.a.jwt"))
    assert invalid.status_code == 401

    expired = create_token({"sub": "admin"}, expires_minutes=-5)
    expired_resp = client.get("/auth/me", headers=auth_header(expired))
    assert expired_resp.status_code == 401


def test_require_role_blocks_unauthorized_users(
    seeded_db, admin_token, officer_token, manager_delhi_token
):
    temp_app = FastAPI()
    temp_app.dependency_overrides[get_db] = lambda: seeded_db

    @temp_app.get("/officer-only")
    def officer_route(
        user: User = Depends(require_role("admin", "monitoring_officer")),
    ):
        return {"username": user.username}

    temp_client = TestClient(temp_app)
    assert temp_client.get("/officer-only").status_code == 401
    assert (
        temp_client.get("/officer-only", headers=auth_header(admin_token)).status_code
        == 200
    )
    assert (
        temp_client.get("/officer-only", headers=auth_header(officer_token)).status_code
        == 200
    )
    forbidden = temp_client.get(
        "/officer-only", headers=auth_header(manager_delhi_token)
    )
    assert forbidden.status_code == 403


def test_ensure_centre_access_scoping(seeded_db):
    admin = seeded_db.query(User).filter_by(username="admin").one()
    officer = seeded_db.query(User).filter_by(username="officer").one()
    mgr_delhi = seeded_db.query(User).filter_by(username="manager_delhi").one()

    ensure_centre_access(admin, "MUM-02")
    ensure_centre_access(officer, "BLR-03")
    ensure_centre_access(mgr_delhi, "DEL-01")

    with pytest.raises(HTTPException) as exc_info:
        ensure_centre_access(mgr_delhi, "MUM-02")
    assert exc_info.value.status_code == 403
