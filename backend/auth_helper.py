import os
from datetime import datetime, timedelta
import jwt
import functools
from flask import request, jsonify
from config import get_required_env

SECRET_KEY = get_required_env('JWT_SECRET_KEY')
TOKEN_EXPIRATION_HOURS = int(os.getenv('JWT_EXPIRATION_HOURS', '24'))

def create_token(user):
    payload = {
        'id': user['id'],
        'username': user['username'],
        'role': user['role'],
        'organization_id': user.get('organization_id'),
        'exp': datetime.utcnow() + timedelta(hours=TOKEN_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm='HS256')


def _resolve_current_user(token):
    data = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
    from db import query

    db_user = query(
        "SELECT id, username, role, organization_id, is_active "
        "FROM users WHERE id=%s",
        (data['id'],),
        fetchone=True,
    )
    if not db_user or not db_user.get('is_active'):
        return None, ('User is inactive', 401)

    organization_id = db_user.get('organization_id')
    if organization_id:
        organization = query(
            "SELECT id, status FROM organizations WHERE id=%s",
            (organization_id,),
            fetchone=True,
        )
        if not organization or organization.get('status') != 'active':
            return None, ('Organization is inactive', 403)

    return {
        'id': db_user['id'],
        'username': db_user['username'],
        'role': db_user['role'],
        'organization_id': organization_id,
    }, None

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
            current_user, error = _resolve_current_user(token)
            if error:
                return jsonify({'error': error[0]}), error[1]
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
                current_user, error = _resolve_current_user(token)
                if error:
                    return jsonify({'error': error[0]}), error[1]
            except jwt.ExpiredSignatureError:
                return jsonify({'error': 'Token expired'}), 401
            except Exception:
                return jsonify({'error': 'Token invalid'}), 401
            if current_user['role'] not in allowed_roles:
                return jsonify({'error': 'Access denied: insufficient permissions'}), 403
            return f(current_user, *args, **kwargs)
        return decorated
    return decorator