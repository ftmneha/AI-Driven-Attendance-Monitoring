"""Phase 10 — alerts listing, filtering, detail, and status workflow tests."""

from app.db.models import Alert, User
from tests.conftest import auth_header


def test_alerts_require_auth(client):
    assert client.get("/alerts").status_code == 401
    assert client.get("/alerts/1").status_code == 401
    assert client.patch("/alerts/1", json={"status": "under_review"}).status_code == 401


def test_list_alerts_filters_and_role_scoping(
    client, seeded_db, admin_token, officer_token, manager_delhi_token
):
    all_resp = client.get("/alerts", headers=auth_header(admin_token))
    assert all_resp.status_code == 200
    all_alerts = all_resp.json()
    assert len(all_alerts) == 16
    assert all(a["snapshot_id"] is None for a in all_alerts)

    # Officer also sees all 16
    assert len(client.get("/alerts", headers=auth_header(officer_token)).json()) == 16

    # Filter by centre, type, severity, status
    crit_resp = client.get(
        "/alerts?severity=critical&status=pending", headers=auth_header(admin_token)
    )
    assert crit_resp.status_code == 200
    crit = crit_resp.json()
    assert len(crit) >= 2
    assert all(a["severity"] == "critical" and a["status"] == "pending" for a in crit)

    eq_resp = client.get(
        "/alerts?centre_id=MUM-02&type=missing_equipment",
        headers=auth_header(admin_token),
    )
    assert eq_resp.status_code == 200
    eq_rows = eq_resp.json()
    assert len(eq_rows) >= 1
    assert all(
        a["centre_id"] == "MUM-02" and a["type"] == "missing_equipment"
        for a in eq_rows
    )

    # Date range filter
    target_date = all_alerts[0]["timestamp"][:10]
    date_resp = client.get(
        f"/alerts?date_from={target_date}&date_to={target_date}",
        headers=auth_header(admin_token),
    )
    assert date_resp.status_code == 200
    assert len(date_resp.json()) >= 1
    assert all(a["timestamp"][:10] == target_date for a in date_resp.json())

    empty_dates = client.get(
        "/alerts?date_from=2020-01-01&date_to=2020-01-02",
        headers=auth_header(admin_token),
    )
    assert empty_dates.status_code == 200
    assert empty_dates.json() == []

    # Manager scoping: sees only own centre; asking for other centre returns 403
    mgr_resp = client.get("/alerts", headers=auth_header(manager_delhi_token))
    assert mgr_resp.status_code == 200
    mgr_alerts = mgr_resp.json()
    assert len(mgr_alerts) >= 1
    assert all(a["centre_id"] == "DEL-01" for a in mgr_alerts)

    mgr_other = client.get(
        "/alerts?centre_id=MUM-02", headers=auth_header(manager_delhi_token)
    )
    assert mgr_other.status_code == 403


def test_get_single_alert_scoping_and_404(
    client, seeded_db, admin_token, manager_delhi_token
):
    delhi_alert = seeded_db.query(Alert).filter_by(centre_id="DEL-01").first()
    mumbai_alert = seeded_db.query(Alert).filter_by(centre_id="MUM-02").first()

    own = client.get(
        f"/alerts/{delhi_alert.id}", headers=auth_header(manager_delhi_token)
    )
    assert own.status_code == 200
    assert own.json()["id"] == delhi_alert.id

    other = client.get(
        f"/alerts/{mumbai_alert.id}", headers=auth_header(manager_delhi_token)
    )
    assert other.status_code == 403

    missing = client.get("/alerts/99999", headers=auth_header(admin_token))
    assert missing.status_code == 404


def test_patch_alert_workflow_permissions_and_validation(
    client, seeded_db, admin_token, officer_token, manager_delhi_token
):
    pending_alert = (
        seeded_db.query(Alert)
        .filter_by(centre_id="DEL-01", status="pending")
        .first()
    )
    officer_user = seeded_db.query(User).filter_by(username="officer").one()
    admin_user = seeded_db.query(User).filter_by(username="admin").one()

    # Manager is forbidden (403) even on own centre's alert
    mgr_patch = client.patch(
        f"/alerts/{pending_alert.id}",
        json={"status": "under_review", "remark": "Trying to update"},
        headers=auth_header(manager_delhi_token),
    )
    assert mgr_patch.status_code == 403

    # Invalid status -> 422
    bad_status = client.patch(
        f"/alerts/{pending_alert.id}",
        json={"status": "banana", "remark": "Invalid"},
        headers=auth_header(officer_token),
    )
    assert bad_status.status_code == 422

    # Officer moves pending -> under_review with remark
    review_resp = client.patch(
        f"/alerts/{pending_alert.id}",
        json={"status": "under_review", "remark": "Checking CCTV log"},
        headers=auth_header(officer_token),
    )
    assert review_resp.status_code == 200
    reviewed = review_resp.json()
    assert reviewed["status"] == "under_review"
    assert reviewed["remark"] == "Checking CCTV log"
    assert reviewed["reviewed_by"] == officer_user.id
    assert reviewed["updated_at"] is not None

    # Admin resolves without clearing remark when remark is omitted
    resolved_resp = client.patch(
        f"/alerts/{pending_alert.id}",
        json={"status": "resolved"},
        headers=auth_header(admin_token),
    )
    assert resolved_resp.status_code == 200
    resolved = resolved_resp.json()
    assert resolved["status"] == "resolved"
    assert resolved["remark"] == "Checking CCTV log"
    assert resolved["reviewed_by"] == admin_user.id

    # Missing alert -> 404
    missing_patch = client.patch(
        "/alerts/99999",
        json={"status": "resolved"},
        headers=auth_header(admin_token),
    )
    assert missing_patch.status_code == 404
