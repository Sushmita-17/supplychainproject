import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from db import query
from auth_helper import create_token, token_required
from middleware import AuditLogger
from email_helper import send_reset_link_email, send_otp_email
import secrets
import random
import re
from datetime import datetime, timedelta

auth_bp = Blueprint('auth', __name__)

def _organization_slug(value):
    slug = re.sub(r'[^a-z0-9]+', '-', value.lower()).strip('-')
    return slug or 'organization'

@auth_bp.route('/register', methods=['POST'])
def register():
    d = request.get_json(silent=True)
    if not isinstance(d, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400
    if not d.get('username') or not d.get('password') or not d.get('email'):
        return jsonify({'error': 'Username, email and password required'}), 400
    if len(d['password']) < 8:
        return jsonify({'error': 'Password must be at least 8 characters'}), 400
    existing = query("SELECT id FROM users WHERE username=%s OR email=%s",
                     (d['username'], d['email']), fetchone=True)
    if existing:
        return jsonify({'error': 'Username or email already exists'}), 409
    requested_role = str(d.get('role') or 'customer').lower()
    if requested_role not in {'customer', 'supplier'}:
        return jsonify({'error': 'Admin and staff accounts must be assigned by an administrator'}), 403
    base_slug = _organization_slug(d.get('company_name') or d['username'])
    slug = base_slug
    suffix = 2
    while query("SELECT id FROM organizations WHERE slug=%s", (slug,), fetchone=True):
        slug = f"{base_slug}-{suffix}"
        suffix += 1
    organization_name = d.get('company_name') or f"{d['username']} Organization"
    organization_id = query(
        "INSERT INTO organizations (name, slug, status) VALUES (%s, %s, 'active')",
        (organization_name, slug),
        commit=True,
    )
    query(
        "INSERT INTO organization_branches "
        "(organization_id, name, code, branch_type, city, is_primary, is_active) "
        "VALUES (%s,%s,'MAIN','head_office',%s,1,1)",
        (organization_id, f"{organization_name} Main Branch", d.get('city')),
        commit=True,
    )
    hashed = generate_password_hash(d['password'])
    uid = query(
        "INSERT INTO users (organization_id, username, email, password_hash, role, full_name, customer_type, company_name) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,%s)",
        (organization_id, d['username'], d['email'], hashed, requested_role, d.get('full_name', ''),
         d.get('customer_type'), d.get('company_name')),
        commit=True
    )
    query(
        "INSERT INTO organization_members (organization_id, user_id, role) VALUES (%s,%s,%s)",
        (organization_id, uid, requested_role),
        commit=True,
    )
    AuditLogger.log(
        'auth.register_success',
        user_id=uid,
        organization_id=organization_id,
        action='create',
        resource_type='user',
        resource_id=uid,
        details={'username': d['username'], 'role': requested_role},
        ip_address=request.remote_addr,
    )
    return jsonify({'message': 'Account created successfully', 'id': uid}), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    d = request.get_json(silent=True)
    if not isinstance(d, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400
    if not d.get('username') or not d.get('password'):
        return jsonify({'error': 'Username and password required'}), 400
    user = query("SELECT * FROM users WHERE (username=%s OR email=%s) AND is_active=1",
                 (d['username'], d['username']), fetchone=True)
    if not user or not check_password_hash(user['password_hash'], d['password']):
        AuditLogger.log(
            'auth.login_failed',
            details={'username': d['username']},
            ip_address=request.remote_addr,
            success=False,
        )
        return jsonify({'error': 'Invalid username or password'}), 401
    token = create_token(user)
    AuditLogger.log(
        'auth.login_success',
        user_id=user['id'],
        organization_id=user.get('organization_id'),
        action='login',
        resource_type='user',
        resource_id=user['id'],
        details={'username': user['username'], 'role': user['role']},
        ip_address=request.remote_addr,
    )
    user.pop('password_hash', None)
    redirect_map = {'admin': '/admin/dashboard', 'staff': '/staff/dashboard', 'supplier': '/shipments', 'customer': '/purchases'}
    return jsonify({'token': token, 'user': user, 'redirect': redirect_map.get(user['role'], '/')})


@auth_bp.route('/me', methods=['GET'])
@token_required
def me(current_user):
    user = query(
        "SELECT id, organization_id, username, email, role, full_name, customer_type, company_name FROM users WHERE id=%s",
        (current_user['id'],), fetchone=True
    )
    return jsonify(user)


@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    d = request.get_json(silent=True)
    email = d.get('email') if isinstance(d, dict) else None
    if not email:
        return jsonify({'error': 'Email required'}), 400
    user = query("SELECT * FROM users WHERE email=%s AND is_active=1", (email,), fetchone=True)
    if not user:
        return jsonify({'message': 'If this email exists, you will receive reset instructions.'})
    reset_token  = secrets.token_urlsafe(32)
    token_expiry = datetime.utcnow() + timedelta(hours=1)
    otp          = str(random.randint(100000, 999999))
    otp_expiry   = datetime.utcnow() + timedelta(minutes=15)
    query(
        "UPDATE users SET reset_token=%s, reset_token_expiry=%s, reset_otp=%s, reset_otp_expiry=%s WHERE id=%s",
        (reset_token, token_expiry, otp, otp_expiry, user['id']), commit=True
    )
    send_reset_link_email(email, user['username'], reset_token)
    send_otp_email(email, user['username'], otp)
    return jsonify({'message': 'Password reset instructions sent!', 'email': email})


@auth_bp.route('/verify-otp', methods=['POST'])
def verify_otp():
    d = request.get_json(silent=True)
    if not isinstance(d, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400
    email = d.get('email')
    otp = d.get('otp')
    if not email or not otp:
        return jsonify({'error': 'Email and OTP required'}), 400
    user = query("SELECT * FROM users WHERE email=%s", (email,), fetchone=True)
    if not user:
        return jsonify({'error': 'Invalid OTP'}), 400
    if str(user.get('reset_otp')) != str(otp):
        return jsonify({'error': 'Invalid OTP code'}), 400
    if user.get('reset_otp_expiry') and datetime.utcnow() > user['reset_otp_expiry']:
        return jsonify({'error': 'OTP expired. Request a new one.'}), 400
    temp_token = secrets.token_urlsafe(32)
    query("UPDATE users SET reset_token=%s WHERE id=%s", (temp_token, user['id']), commit=True)
    return jsonify({'message': 'OTP verified!', 'reset_token': temp_token})


@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    d = request.get_json(silent=True)
    if not isinstance(d, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400
    token = d.get('token')
    new_password = d.get('new_password')
    if not token or not new_password:
        return jsonify({'error': 'Token and new password required'}), 400
    if len(new_password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters'}), 400
    user = query("SELECT * FROM users WHERE reset_token=%s", (token,), fetchone=True)
    if not user:
        return jsonify({'error': 'Invalid or expired reset link'}), 400
    if user.get('reset_token_expiry') and datetime.utcnow() > user['reset_token_expiry']:
        return jsonify({'error': 'Reset link expired. Request a new one.'}), 400
    query(
        "UPDATE users SET password_hash=%s, reset_token=NULL, reset_token_expiry=NULL, reset_otp=NULL, reset_otp_expiry=NULL WHERE id=%s",
        (generate_password_hash(new_password), user['id']), commit=True
    )
    return jsonify({'message': 'Password reset successfully! You can now login.'})