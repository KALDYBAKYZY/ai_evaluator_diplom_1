import pytest

from app.core.security import create_access_token, decode_access_token, hash_password, verify_password
from app.schemas.user import check_password_strength

pytestmark = pytest.mark.unit


def test_password_is_hashed_not_plain():
    hashed = hash_password("Secret123")
    assert hashed != "Secret123"
    assert hashed.startswith("$2")
    assert verify_password("Secret123", hashed)
    assert not verify_password("wrong", hashed)


def test_token_roundtrip_and_tampering():
    token = create_access_token(5, "student")
    payload = decode_access_token(token)
    assert payload["sub"] == "5"
    assert payload["role"] == "student"
    assert decode_access_token(token + "x") is None


@pytest.mark.parametrize("password", ["short1", "onlyletters", "12345678"])
def test_weak_passwords_rejected(password):
    with pytest.raises(ValueError):
        check_password_strength(password)
