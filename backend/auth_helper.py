import jwt
import functools
from flask import request, jsonify

SECRET_KEY = 'scm_secret_key_2025'

def create_token(user):
    import datetime
    payload = {
        'id': user['id'],
        'username': user['username'],
        'role': user['role'],
        'exp': datetime.datetime.utcnow() + datetime.timedelta(days=7)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm='HS256')

def token_required(f):
    @functools.wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get('Authorization', '')
        if auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
        if not token:
            return jsonify({'error': 'Token missing'}), 401
        try:
            data = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
            current_user = {
                'id': data['id'],
                'username': data['username'],
                'role': data['role']
            }
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Token expired'}), 401
        except Exception:
            return jsonify({'error': 'Token invalid'}), 401
        return f(current_user, *args, **kwargs)
    return decorated

def role_required(*allowed_roles):
    def decorator(f):
        @functools.wraps(f)
        def decorated(*args, **kwargs):
            token = None
            auth_header = request.headers.get('Authorization', '')
            if auth_header.startswith('Bearer '):
                token = auth_header.split(' ')[1]
            if not token:
                return jsonify({'error': 'Token missing'}), 401
            try:
                data = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
                current_user = {
                    'id': data['id'],
                    'username': data['username'],
                    'role': data['role']
                }
            except jwt.ExpiredSignatureError:
                return jsonify({'error': 'Token expired'}), 401
            except Exception:
                return jsonify({'error': 'Token invalid'}), 401
            if current_user['role'] not in allowed_roles:
                return jsonify({'error': 'Access denied: insufficient permissions'}), 403
            return f(current_user, *args, **kwargs)
        return decorated
    return decorator