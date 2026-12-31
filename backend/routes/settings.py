from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash, generate_password_hash

from auth_helper import token_required
from db import query
from tenant import organization_id, tenant_required

settings_bp = Blueprint('settings', __name__)

# ── GET /api/settings/ ────────────────────────────────────────
@settings_bp.route('/', methods=['GET'])
@token_required
@tenant_required
def get_settings(current_user):
    org_id = organization_id(current_user)
    user = query(
        "SELECT id, organization_id, username, email, role, full_name, phone, department, position "
        "FROM users WHERE id=%s AND organization_id=%s",
        (current_user['id'], org_id),
        fetchone=True,
    )
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify({
        'status': 'success',
        'profile': user,
        'settings': {
            'theme': 'light',
            'language': 'english',
            'notifications_enabled': True,
            'email_alerts': True,
            'low_stock_alerts': True,
            'currency': 'NPR',
            'timezone': 'Asia/Kathmandu',
            'date_format': 'DD/MM/YYYY',
            'compact_view': False,
        },
        'data': user,
    })

# ── PUT /api/settings/profile ─────────────────────────────────
@settings_bp.route('/profile', methods=['PUT'])
@token_required
@tenant_required
def update_profile(current_user):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    org_id = organization_id(current_user)
    query(
        "UPDATE users SET full_name=%s, email=%s, phone=%s, department=%s, position=%s "
        "WHERE id=%s AND organization_id=%s",
        (
            data.get('full_name'),
            data.get('email'),
            data.get('phone'),
            data.get('department'),
            data.get('position'),
            current_user['id'],
            org_id,
        ),
        commit=True,
    )
    return jsonify({'status': 'success', 'message': 'Profile updated'})

# ── PUT /api/settings/change-password ────────────────────────
@settings_bp.route('/change-password', methods=['PUT'])
@token_required
@tenant_required
def change_password(current_user):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    old_password = data.get('current_password')
    new_password = data.get('new_password')
    if not old_password or not new_password:
        return jsonify({'error': 'Current password and new password are required'}), 400
    if len(new_password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters'}), 400

    org_id = organization_id(current_user)
    user = query(
        "SELECT password_hash FROM users WHERE id=%s AND organization_id=%s",
        (current_user['id'], org_id),
        fetchone=True,
    )
    if not user or not check_password_hash(user['password_hash'], old_password):
        return jsonify({'error': 'Current password is incorrect'}), 400

    query(
        "UPDATE users SET password_hash=%s WHERE id=%s AND organization_id=%s",
        (generate_password_hash(new_password), current_user['id'], org_id),
        commit=True,
    )
    return jsonify({'status': 'success', 'message': 'Password changed'})

# ── PUT /api/settings/update ──────────────────────────────────
@settings_bp.route('/update', methods=['PUT'])
@token_required
@tenant_required
def update_settings(current_user):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400
    return jsonify({
        'status': 'success',
        'message': 'Settings accepted',
        'data': data,
    })