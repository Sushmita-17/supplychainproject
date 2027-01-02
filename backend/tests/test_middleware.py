import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from middleware import sanitize_string, validate_email, validate_phone


def test_validate_email_accepts_valid_address():
    assert validate_email('owner@example.com')


def test_validate_email_rejects_invalid_address():
    assert not validate_email('invalid-email')


def test_validate_phone_accepts_nepal_number():
    assert validate_phone('+977 9800000000')


def test_sanitize_string_encodes_html():
    sanitized = sanitize_string('<script>alert("x")</script>')
    assert '<script>' not in sanitized
    assert '&lt;script&gt;' in sanitized
