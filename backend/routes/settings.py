from flask import Blueprint, request, jsonify
from functools import wraps
import jwt
import os

settings_bp = Blueprint('settings', __name__)

SECRET_KEY = os.environ.get('SECRET_KEY', 'scm_secret_key_2025')

# ── Helper: add CORS headers to ANY response ──────────────────
def add_cors(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS'
    return response

# ── Token decorator that returns CORS-safe errors ─────────────
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None

        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(' ')[1]

        if not token:
            res = jsonify({'error': 'Token is missing'})
            res.status_code = 401
            return add_cors(res)

        try:
            data = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
            current_user_id = data.get('user_id') or data.get('id')
            current_user_role = data.get('role', 'customer')
        except jwt.ExpiredSignatureError:
            res = jsonify({'error': 'Token has expired'})
            res.status_code = 401
            return add_cors(res)
        except jwt.InvalidTokenError:
            res = jsonify({'error': 'Invalid token'})
            res.status_code = 401
            return add_cors(res)

        return f(current_user_id, current_user_role, *args, **kwargs)
    return decorated

# ── OPTIONS preflight for all settings routes ─────────────────
@settings_bp.route('/', defaults={'path': ''}, methods=['OPTIONS'])
@settings_bp.route('/<path:path>', methods=['OPTIONS'])
def options_handler(path=''):
    res = jsonify({})
    return add_cors(res), 200

# ── GET /api/settings/ ────────────────────────────────────────
@settings_bp.route('/', methods=['GET'])
@token_required
def get_settings(current_user_id, current_user_role):
    try:
        # Replace this block with your actual DB query
        # Example: user = User.query.get(current_user_id)
        settings_data = {
            'user_id': current_user_id,
            'role': current_user_role,
            'notifications_enabled': True,
            'theme': 'light',
            'language': 'en',
        }
        res = jsonify({'status': 'success', 'data': settings_data})
        return add_cors(res), 200

    except Exception as e:
        res = jsonify({'error': str(e)})
        return add_cors(res), 500

# ── PUT /api/settings/profile ─────────────────────────────────
@settings_bp.route('/profile', methods=['PUT'])
@token_required
def update_profile(current_user_id, current_user_role):
    try:
        data = request.get_json()
        if not data:
            res = jsonify({'error': 'No data provided'})
            return add_cors(res), 400

        # Replace with your actual DB update logic
        # Example: User.query.filter_by(id=current_user_id).update(data)
        res = jsonify({'status': 'success', 'message': 'Profile updated'})
        return add_cors(res), 200

    except Exception as e:
        res = jsonify({'error': str(e)})
        return add_cors(res), 500

# ── PUT /api/settings/change-password ────────────────────────
@settings_bp.route('/change-password', methods=['PUT'])
@token_required
def change_password(current_user_id, current_user_role):
    try:
        data = request.get_json()
        if not data:
            res = jsonify({'error': 'No data provided'})
            return add_cors(res), 400

        old_password = data.get('old_password')
        new_password = data.get('new_password')

        if not old_password or not new_password:
            res = jsonify({'error': 'Both old and new password are required'})
            return add_cors(res), 400

        # Replace with your actual password change logic
        # Example: verify old_password hash, update with new hash
        res = jsonify({'status': 'success', 'message': 'Password changed'})
        return add_cors(res), 200

    except Exception as e:
        res = jsonify({'error': str(e)})
        return add_cors(res), 500

# ── PUT /api/settings/update ──────────────────────────────────
@settings_bp.route('/update', methods=['PUT'])
@token_required
def update_settings(current_user_id, current_user_role):
    try:
        data = request.get_json()
        if not data:
            res = jsonify({'error': 'No data provided'})
            return add_cors(res), 400

        # Replace with your actual settings update logic
        res = jsonify({'status': 'success', 'message': 'Settings updated', 'data': data})
        return add_cors(res), 200

    except Exception as e:
        res = jsonify({'error': str(e)})
        return add_cors(res), 500