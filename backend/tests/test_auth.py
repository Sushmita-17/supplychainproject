import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from config import get_required_env


def test_required_env_rejects_missing_value(monkeypatch):
    monkeypatch.delenv('TEST_REQUIRED_SETTING', raising=False)
    try:
        get_required_env('TEST_REQUIRED_SETTING')
        assert False, 'missing required setting should raise'
    except RuntimeError as error:
        assert 'TEST_REQUIRED_SETTING' in str(error)
