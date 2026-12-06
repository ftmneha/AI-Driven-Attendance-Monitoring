import time
import pytest
from app.services.security import generate_hmac_signature, validate_timestamp, verify_hmac_signature
from fastapi import HTTPException


def test_hmac_valid_and_invalid():
    ts = int(time.time())
    fake_image = b"fake-jpeg-bytes"
    sig = generate_hmac_signature("DEL-01", ts, fake_image)

    # Valid signature passes
    assert verify_hmac_signature("DEL-01", ts, fake_image, sig) is True

    # Tampered image fails with 401
    with pytest.raises(HTTPException) as err:
        verify_hmac_signature("DEL-01", ts, b"tampered-bytes", sig)
    assert err.value.status_code == 401


def test_timestamp_valid_and_expired():
    now = int(time.time())
    assert validate_timestamp(str(now)) == now

    # 10 minutes old should fail
    old_ts = str(now - 600)
    with pytest.raises(HTTPException) as err:
        validate_timestamp(old_ts)
    assert err.value.status_code == 401