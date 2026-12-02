"""Phase 8 — snapshot upload, validation, duplicate, scoping, image serving, and rollback tests."""

from io import BytesIO

from PIL import Image

from app.adapters.mock_detector import MockDetector
from app.db.models import Alert, DetectionResult, ReportedAttendance, SanctionedEquipment, Snapshot
from tests.conftest import auth_header


def _make_image_bytes(fmt: str = "JPEG", size: tuple[int, int] = (64, 64), color=(30, 90, 200)) -> bytes:
    buf = BytesIO()
    Image.new("RGB", size, color=color).save(buf, format=fmt)
    return buf.getvalue()


def test_valid_jpeg_and_png_upload_and_image_download(
    client, tmp_path, monkeypatch, manager_delhi_token, admin_token
):
    monkeypatch.setenv("STORAGE_DIR", str(tmp_path))

    jpg_bytes = _make_image_bytes("JPEG", color=(10, 20, 30))
    resp = client.post(
        "/snapshots",
        data={"centre_id": "DEL-01", "reported_count": "25"},
        files={"file": ("room.jpg", jpg_bytes, "image/jpeg")},
        headers=auth_header(manager_delhi_token),
    )
    assert resp.status_code == 200
    body = resp.json()
    snap_id = body["snapshot"]["id"]
    assert body["snapshot"]["status"] == "processed"
    assert body["detection"]["model"] == "mock"
    assert "boxes" not in body["detection"]

    saved_files = list((tmp_path / "images" / "DEL-01").rglob("*.*"))
    assert len(saved_files) == 1
    assert saved_files[0].suffix == ".jpg"

    img_resp = client.get(
        f"/snapshots/{snap_id}/image", headers=auth_header(manager_delhi_token)
    )
    assert img_resp.status_code == 200
    assert img_resp.headers["content-type"].startswith("image/jpeg")
    assert img_resp.content == jpg_bytes

    # PNG uploaded even with misleading .jpg filename -> saved as .png and served as image/png
    png_bytes = _make_image_bytes("PNG", color=(40, 50, 60))
    png_resp = client.post(
        "/snapshots",
        data={"centre_id": "MUM-02", "reported_count": "20"},
        files={"file": ("misnamed.jpg", png_bytes, "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert png_resp.status_code == 200
    png_id = png_resp.json()["snapshot"]["id"]

    png_files = list((tmp_path / "images" / "MUM-02").rglob("*.*"))
    assert len(png_files) == 1
    assert png_files[0].suffix == ".png"

    dl_png = client.get(f"/snapshots/{png_id}/image", headers=auth_header(admin_token))
    assert dl_png.status_code == 200
    assert dl_png.headers["content-type"].startswith("image/png")
    assert dl_png.content == png_bytes


def test_upload_validation_rejects_bad_type_oversize_and_dimensions(
    client, tmp_path, monkeypatch, manager_delhi_token
):
    monkeypatch.setenv("STORAGE_DIR", str(tmp_path))

    # Text file renamed to .jpg -> 400
    bad_type = client.post(
        "/snapshots",
        data={"centre_id": "DEL-01", "reported_count": "20"},
        files={"file": ("fake.jpg", b"not actually an image", "image/jpeg")},
        headers=auth_header(manager_delhi_token),
    )
    assert bad_type.status_code == 400

    # Oversize (>10 MB) -> 413
    too_big = b"\xff\xd8\xff" + b"0" * (10 * 1024 * 1024 + 10)
    oversize = client.post(
        "/snapshots",
        data={"centre_id": "DEL-01", "reported_count": "20"},
        files={"file": ("huge.jpg", too_big, "image/jpeg")},
        headers=auth_header(manager_delhi_token),
    )
    assert oversize.status_code == 413

    # Over 4000x4000 px -> 400
    wide_png = _make_image_bytes("PNG", size=(4001, 8))
    too_wide = client.post(
        "/snapshots",
        data={"centre_id": "DEL-01", "reported_count": "20"},
        files={"file": ("wide.png", wide_png, "image/png")},
        headers=auth_header(manager_delhi_token),
    )
    assert too_wide.status_code == 400


def test_duplicate_sha256_409_same_centre_and_allowed_different_centre(
    client, tmp_path, monkeypatch, admin_token
):
    monkeypatch.setenv("STORAGE_DIR", str(tmp_path))
    img = _make_image_bytes("JPEG", color=(99, 88, 77))

    first = client.post(
        "/snapshots",
        data={"centre_id": "DEL-01", "reported_count": "20"},
        files={"file": ("c1.jpg", img, "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert first.status_code == 200

    dup = client.post(
        "/snapshots",
        data={"centre_id": "DEL-01", "reported_count": "20"},
        files={"file": ("c1_again.jpg", img, "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert dup.status_code == 409

    other_centre = client.post(
        "/snapshots",
        data={"centre_id": "MUM-02", "reported_count": "20"},
        files={"file": ("c2.jpg", img, "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert other_centre.status_code == 200


def test_manager_upload_and_image_scoping(
    client, tmp_path, monkeypatch, admin_token, manager_delhi_token
):
    monkeypatch.setenv("STORAGE_DIR", str(tmp_path))
    img = _make_image_bytes("JPEG", color=(12, 34, 56))

    forbidden_upload = client.post(
        "/snapshots",
        data={"centre_id": "MUM-02", "reported_count": "20"},
        files={"file": ("room.jpg", img, "image/jpeg")},
        headers=auth_header(manager_delhi_token),
    )
    assert forbidden_upload.status_code == 403

    created = client.post(
        "/snapshots",
        data={"centre_id": "MUM-02", "reported_count": "20"},
        files={"file": ("room.jpg", img, "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert created.status_code == 200
    snap_id = created.json()["snapshot"]["id"]

    assert client.get(f"/snapshots/{snap_id}/image").status_code == 401
    assert (
        client.get(
            f"/snapshots/{snap_id}/image", headers=auth_header(manager_delhi_token)
        ).status_code
        == 403
    )
    assert (
        client.get("/snapshots/99999/image", headers=auth_header(admin_token)).status_code
        == 404
    )


def test_alert_creation_match_no_alert_and_equipment_shortfall(
    client, seeded_db, tmp_path, monkeypatch, admin_token
):
    monkeypatch.setenv("STORAGE_DIR", str(tmp_path))

    # Determine deterministic MockDetector output for two distinct images
    img_match = _make_image_bytes("JPEG", color=(200, 100, 50))
    probe_file = tmp_path / "probe.jpg"
    probe_file.write_bytes(img_match)
    mock_out = MockDetector().detect(str(probe_file))
    probe_file.unlink()

    # Make BLR-03 sanctioned equipment <= mock_out counts so matching upload creates 0 alerts
    for eq in seeded_db.query(SanctionedEquipment).filter_by(centre_id="BLR-03").all():
        eq.sanctioned_qty = min(eq.sanctioned_qty, mock_out["equipment_counts"][eq.item])
    seeded_db.commit()

    clean_resp = client.post(
        "/snapshots",
        data={"centre_id": "BLR-03", "reported_count": str(mock_out["headcount"])},
        files={"file": ("match.jpg", img_match, "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert clean_resp.status_code == 200
    assert clean_resp.json()["alerts"] == []

    # High reported_count (100) + high sanctioned equipment on DEL-01 -> both alert types
    img_alert = _make_image_bytes("JPEG", color=(1, 2, 3))
    mismatch_resp = client.post(
        "/snapshots",
        data={"centre_id": "DEL-01", "reported_count": "100"},
        files={"file": ("mismatch.jpg", img_alert, "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert mismatch_resp.status_code == 200
    alerts = mismatch_resp.json()["alerts"]
    types = {a["type"] for a in alerts}
    assert "attendance_mismatch" in types
    assert "missing_equipment" in types
    att_alert = next(a for a in alerts if a["type"] == "attendance_mismatch")
    assert att_alert["severity"] == "critical"


def test_rollback_cleans_db_and_disk_on_detector_failure(
    client, seeded_db, tmp_path, monkeypatch, manager_delhi_token
):
    monkeypatch.setenv("STORAGE_DIR", str(tmp_path))

    before_att = seeded_db.query(ReportedAttendance).count()
    before_snap = seeded_db.query(Snapshot).count()
    before_det = seeded_db.query(DetectionResult).count()
    before_alerts = seeded_db.query(Alert).count()

    class BrokenDetector:
        def detect(self, image_path: str) -> dict:
            raise RuntimeError("simulated detector crash")

    from app.routes import snapshot_routes

    monkeypatch.setattr(snapshot_routes, "get_detector", lambda: BrokenDetector())

    img = _make_image_bytes("JPEG", color=(77, 66, 55))
    resp = client.post(
        "/snapshots",
        data={"centre_id": "DEL-01", "reported_count": "30"},
        files={"file": ("crash.jpg", img, "image/jpeg")},
        headers=auth_header(manager_delhi_token),
    )
    assert resp.status_code == 500
    assert "simulated detector crash" in resp.json()["detail"]

    assert seeded_db.query(ReportedAttendance).count() == before_att
    assert seeded_db.query(Snapshot).count() == before_snap
    assert seeded_db.query(DetectionResult).count() == before_det
    assert seeded_db.query(Alert).count() == before_alerts
    assert list(tmp_path.rglob("*.jpg")) == []
    assert list(tmp_path.rglob("*.png")) == []


def test_upload_edge_cases_and_alert_appears_in_queue(
    client, tmp_path, monkeypatch, admin_token
):
    monkeypatch.setenv("STORAGE_DIR", str(tmp_path))

    empty_resp = client.post(
        "/snapshots",
        data={"centre_id": "DEL-01", "reported_count": "20"},
        files={"file": ("empty.jpg", b"", "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert empty_resp.status_code == 400

    neg_resp = client.post(
        "/snapshots",
        data={"centre_id": "DEL-01", "reported_count": "-1"},
        files={"file": ("neg.jpg", _make_image_bytes(), "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert neg_resp.status_code == 422

    missing_centre = client.post(
        "/snapshots",
        data={"centre_id": "NOPE-99", "reported_count": "20"},
        files={"file": ("room.jpg", _make_image_bytes(), "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert missing_centre.status_code == 404

    img = _make_image_bytes("JPEG", color=(44, 55, 66))
    ok = client.post(
        "/snapshots",
        data={
            "centre_id": "DEL-01",
            "reported_count": "95",
            "session_time": "2026-12-01T10:30:00Z",
        },
        files={"file": ("iso_time.jpg", img, "image/jpeg")},
        headers=auth_header(admin_token),
    )
    assert ok.status_code == 200
    snap_id = ok.json()["snapshot"]["id"]
    created_ids = {a["id"] for a in ok.json()["alerts"]}
    assert created_ids

    queue = client.get("/alerts?centre_id=DEL-01", headers=auth_header(admin_token)).json()
    matched = [a for a in queue if a["snapshot_id"] == snap_id]
    assert {a["id"] for a in matched} == created_ids
