import io
import time
import requests
from PIL import Image
from app.services.security import generate_hmac_signature

BASE_URL = "http://127.0.0.1:8000"


def make_test_image(color: tuple[int, int, int]) -> bytes:
    """Create a small unique JPEG image in memory."""
    img = Image.new("RGB", (200, 200), color=color)
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def login(username: str, password: str) -> str:
    resp = requests.post(f"{BASE_URL}/auth/login", json={"username": username, "password": password})
    if resp.status_code == 422:
        resp = requests.post(f"{BASE_URL}/auth/login", data={"username": username, "password": password})
    resp.raise_for_status()
    return resp.json()["access_token"]


print("1. Logging in as Admin...")
token = login("admin", "admin123")
auth_header = {"Authorization": f"Bearer {token}"}

# Three virtual training centres with 3 different images and reported attendance
centres = [
    {"centre_id": "DEL-01", "reported_count": 50, "color": (255, 0, 0)},
    {"centre_id": "MUM-02", "reported_count": 15, "color": (0, 255, 0)},
    {"centre_id": "BLR-03", "reported_count": 10, "color": (0, 0, 255)},
]

for c in centres:
    cid = c["centre_id"]
    img_bytes = make_test_image(c["color"])
    ts = str(int(time.time()))
    sig = generate_hmac_signature(cid, int(ts), img_bytes)

    # Test A: Valid HMAC + Timestamp verification
    r_verify = requests.post(
        f"{BASE_URL}/snapshots/verify-upload",
        headers={**auth_header, "X-Timestamp": ts, "X-Signature": sig},
        data={"centre_id": cid},
        files={"file": (f"{cid}.jpg", img_bytes, "image/jpeg")},
    )
    print(f"[{cid}] HMAC verify -> {r_verify.status_code} {r_verify.json()}")

    # Test B: Upload snapshot (runs AI detection + attendance/equipment alerts)
    r_snap = requests.post(
        f"{BASE_URL}/snapshots",
        headers=auth_header,
        data={"centre_id": cid, "reported_count": str(c["reported_count"])},
        files={"file": (f"{cid}.jpg", img_bytes, "image/jpeg")},
    )
    print(f"[{cid}] Snapshot upload -> {r_snap.status_code}")

# Test C: Duplicate image rejection (re-send DEL-01's exact same image)
dup_bytes = make_test_image((255, 0, 0))
r_dup = requests.post(
    f"{BASE_URL}/snapshots",
    headers=auth_header,
    data={"centre_id": "DEL-01", "reported_count": "50"},
    files={"file": ("dup.jpg", dup_bytes, "image/jpeg")},
)
print(f"[DEL-01] Duplicate image test (expect 409) -> {r_dup.status_code}")

# Test D: Wrong HMAC signature rejection
r_bad = requests.post(
    f"{BASE_URL}/snapshots/verify-upload",
    headers={**auth_header, "X-Timestamp": str(int(time.time())), "X-Signature": "wrong_signature"},
    data={"centre_id": "DEL-01"},
    files={"file": ("bad.jpg", dup_bytes, "image/jpeg")},
)
print(f"[DEL-01] Bad HMAC test (expect 401) -> {r_bad.status_code}")

# Test E: View generated alerts and audit logs
alerts = requests.get(f"{BASE_URL}/alerts", headers=auth_header).json()
logs = requests.get(f"{BASE_URL}/audit-logs", headers=auth_header).json()
print(f"Total alerts in DB: {len(alerts)}")
print(f"Total audit logs recorded: {len(logs)}")