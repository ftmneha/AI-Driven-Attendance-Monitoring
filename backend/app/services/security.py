import hashlib
import hmac
import os
import time
from fastapi import HTTPException

# Secret password shared between each centre and the server
DEFAULT_HMAC_SECRET = os.getenv("HMAC_SECRET", "centre_shared_secret_123")
MAX_TIMESTAMP_DRIFT = 300  # 5 minutes (300 seconds)


def validate_timestamp(timestamp_str: str | None) -> int:
    """Make sure the request is fresh (not older or newer than 5 minutes)."""
    if not timestamp_str:
        raise HTTPException(status_code=401, detail="Missing X-Timestamp header")
    try:
        req_ts = int(float(timestamp_str))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid X-Timestamp format")

    now = int(time.time())
    if abs(now - req_ts) > MAX_TIMESTAMP_DRIFT:
        raise HTTPException(status_code=401, detail="Timestamp expired (replay rejected)")
    return req_ts


def generate_hmac_signature(centre_id: str, timestamp: int, file_bytes: bytes, secret: str = DEFAULT_HMAC_SECRET) -> str:
    """Create a secret stamp (HMAC-SHA256) for an image upload."""
    prefix = f"{centre_id}:{timestamp}:".encode("utf-8")
    payload = prefix + file_bytes
    return hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()


def verify_hmac_signature(
    centre_id: str,
    timestamp: int,
    file_bytes: bytes,
    provided_signature: str | None,
    secret: str = DEFAULT_HMAC_SECRET,
) -> bool:
    """Check if the stamp sent by the centre matches what the server expects."""
    if not provided_signature:
        raise HTTPException(status_code=401, detail="Missing X-Signature header")

    expected = generate_hmac_signature(centre_id, timestamp, file_bytes, secret)
    if not hmac.compare_digest(expected, provided_signature):
        raise HTTPException(status_code=401, detail="Invalid HMAC signature")
    return True