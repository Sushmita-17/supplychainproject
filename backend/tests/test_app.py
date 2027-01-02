import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def test_health_endpoint(monkeypatch):
    monkeypatch.setenv('JWT_SECRET_KEY', 'test-jwt-secret-long')
    monkeypatch.setenv('FLASK_SECRET_KEY', 'test-flask-secret-long')
    monkeypatch.setenv('CORS_ORIGINS', 'http://localhost:3000')
    monkeypatch.setenv('DB_HOST', 'localhost')
    monkeypatch.setenv('DB_PORT', '3306')
    monkeypatch.setenv('DB_USER', 'test')
    monkeypatch.setenv('DB_PASSWORD', '')
    monkeypatch.setenv('DB_NAME', 'test_db')

    import app as app_module
    client = app_module.app.test_client()
    response = client.get('/api/health')
    assert response.status_code == 200
    assert response.get_json()['status'] == 'healthy'
