from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash, generate_password_hash

from auth_helper import token_required, role_required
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


@settings_bp.route('/organization', methods=['GET'])
@role_required('admin')
@tenant_required
def get_organization(current_user):
    org_id = organization_id(current_user)
    organization = query(
        "SELECT id, name, slug, pan_number, vat_number, address, city, province, "
        "phone, email, fiscal_year_start, subscription_plan, onboarding_completed, status "
        "FROM organizations WHERE id=%s",
        (org_id,),
        fetchone=True,
    )
    if not organization:
        return jsonify({'error': 'Organization not found'}), 404
    return jsonify({'organization': organization})


@settings_bp.route('/organization', methods=['PUT'])
@role_required('admin')
@tenant_required
def update_organization(current_user):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    org_id = organization_id(current_user)
    name = str(data.get('name') or '').strip()
    if not name:
        return jsonify({'error': 'Organization name is required'}), 400

    query(
        "UPDATE organizations SET name=%s, pan_number=%s, vat_number=%s, address=%s, "
        "city=%s, province=%s, phone=%s, email=%s, fiscal_year_start=%s, "
        "onboarding_completed=%s WHERE id=%s",
        (
            name,
            data.get('pan_number'),
            data.get('vat_number'),
            data.get('address'),
            data.get('city'),
            data.get('province'),
            data.get('phone'),
            data.get('email'),
            data.get('fiscal_year_start', 'Baishakh'),
            1 if data.get('onboarding_completed') else 0,
            org_id,
        ),
        commit=True,
    )
    return jsonify({'message': 'Organization updated'})


@settings_bp.route('/branches', methods=['GET'])
@role_required('admin')
@tenant_required
def get_branches(current_user):
    org_id = organization_id(current_user)
    branches = query(
        "SELECT * FROM organization_branches "
        "WHERE organization_id=%s AND is_active=1 ORDER BY is_primary DESC, name",
        (org_id,),
    )
    return jsonify({'branches': branches or []})


@settings_bp.route('/branches', methods=['POST'])
@role_required('admin')
@tenant_required
def create_branch(current_user):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    name = str(data.get('name') or '').strip()
    code = str(data.get('code') or '').strip().upper()
    if not name or not code:
        return jsonify({'error': 'Branch name and code are required'}), 400

    org_id = organization_id(current_user)
    existing = query(
        "SELECT id FROM organization_branches "
        "WHERE organization_id=%s AND code=%s",
        (org_id, code),
        fetchone=True,
    )
    if existing:
        return jsonify({'error': 'Branch code already exists'}), 409

    if data.get('is_primary'):
        query(
            "UPDATE organization_branches SET is_primary=0 "
            "WHERE organization_id=%s",
            (org_id,),
            commit=True,
        )

    branch_id = query(
        "INSERT INTO organization_branches "
        "(organization_id, name, code, branch_type, address, city, province, phone, is_primary) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)",
        (
            org_id,
            name,
            code,
            data.get('branch_type', 'godown'),
            data.get('address'),
            data.get('city'),
            data.get('province'),
            data.get('phone'),
            1 if data.get('is_primary') else 0,
        ),
        commit=True,
    )
    return jsonify({'message': 'Branch created', 'id': branch_id}), 201


@settings_bp.route('/branches/<int:branch_id>', methods=['PUT'])
@role_required('admin')
@tenant_required
def update_branch(current_user, branch_id):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    org_id = organization_id(current_user)
    existing = query(
        "SELECT id FROM organization_branches "
        "WHERE id=%s AND organization_id=%s",
        (branch_id, org_id),
        fetchone=True,
    )
    if not existing:
        return jsonify({'error': 'Branch not found'}), 404

    name = str(data.get('name') or '').strip()
    code = str(data.get('code') or '').strip().upper()
    if not name or not code:
        return jsonify({'error': 'Branch name and code are required'}), 400

    if data.get('is_primary'):
        query(
            "UPDATE organization_branches SET is_primary=0 "
            "WHERE organization_id=%s",
            (org_id,),
            commit=True,
        )

    query(
        "UPDATE organization_branches SET name=%s, code=%s, branch_type=%s, "
        "address=%s, city=%s, province=%s, phone=%s, is_primary=%s "
        "WHERE id=%s AND organization_id=%s",
        (
            name,
            code,
            data.get('branch_type', 'godown'),
            data.get('address'),
            data.get('city'),
            data.get('province'),
            data.get('phone'),
            1 if data.get('is_primary') else 0,
            branch_id,
            org_id,
        ),
        commit=True,
    )
    return jsonify({'message': 'Branch updated'})


@settings_bp.route('/branches/<int:branch_id>', methods=['DELETE'])
@role_required('admin')
@tenant_required
def delete_branch(current_user, branch_id):
    org_id = organization_id(current_user)
    existing = query(
        "SELECT id, is_primary FROM organization_branches "
        "WHERE id=%s AND organization_id=%s",
        (branch_id, org_id),
        fetchone=True,
    )
    if not existing:
        return jsonify({'error': 'Branch not found'}), 404
    if existing.get('is_primary'):
        return jsonify({'error': 'Primary branch cannot be deleted'}), 400

    query(
        "UPDATE organization_branches SET is_active=0 "
        "WHERE id=%s AND organization_id=%s",
        (branch_id, org_id),
        commit=True,
    )
    return jsonify({'message': 'Branch deleted'})