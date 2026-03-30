import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required
from werkzeug.security import generate_password_hash, check_password_hash

settings_bp = Blueprint('settings', __name__)

@settings_bp.route('/', methods=['GET'])
@token_required
def get_settings(current_user):
    s = query("SELECT * FROM settings WHERE user_id=%s",
              (current_user['id'],), fetchone=True)
    if not s:
        query("INSERT INTO settings (user_id) VALUES (%s)",
              (current_user['id'],), commit=True)
        s = query("SELECT * FROM settings WHERE user_id=%s",
                  (current_user['id'],), fetchone=True)
    user = query("SELECT id, username, full_name, email, role, phone FROM users WHERE id=%s",
                 (current_user['id'],), fetchone=True)
    return jsonify({'settings': s, 'profile': user})

@settings_bp.route('/update', methods=['PUT'])
@token_required
def update_settings(current_user):
    data = request.json
    existing = query("SELECT id FROM settings WHERE user_id=%s",
                     (current_user['id'],), fetchone=True)
    if not existing:
        query("INSERT INTO settings (user_id) VALUES (%s)",
              (current_user['id'],), commit=True)
    query("""
        UPDATE settings SET
            theme=%s, language=%s,
            notifications_enabled=%s, email_alerts=%s,
            low_stock_alerts=%s, currency=%s, timezone=%s
        WHERE user_id=%s
    """, (
        data.get('theme', 'light'),
        data.get('language', 'english'),
        data.get('notifications_enabled', True),
        data.get('email_alerts', True),
        data.get('low_stock_alerts', True),
        data.get('currency', 'NPR'),
        data.get('timezone', 'Asia/Kathmandu'),
        current_user['id']
    ), commit=True)
    return jsonify({'message': 'Settings updated successfully!'})

@settings_bp.route('/profile', methods=['PUT'])
@token_required
def update_profile(current_user):
    data = request.json
    full_name = data.get('full_name', '')
    email = data.get('email', '')
    phone = data.get('phone', '')
    query("""
        UPDATE users SET full_name=%s, email=%s, phone=%s WHERE id=%s
    """, (full_name, email, phone, current_user['id']), commit=True)
    return jsonify({'message': 'Profile updated successfully!'})

@settings_bp.route('/change-password', methods=['PUT'])
@token_required
def change_password(current_user):
    data = request.json
    current_password = data.get('current_password', '')
    new_password = data.get('new_password', '')
    if not current_password or not new_password:
        return jsonify({'error': 'Both passwords required'}), 400
    if len(new_password) < 6:
        return jsonify({'error': 'New password must be at least 6 characters'}), 400
    user = query("SELECT * FROM users WHERE id=%s",
                 (current_user['id'],), fetchone=True)
    if not check_password_hash(user['password_hash'], current_password):
        return jsonify({'error': 'Current password is incorrect'}), 400
    query("UPDATE users SET password_hash=%s WHERE id=%s",
          (generate_password_hash(new_password), current_user['id']), commit=True)
    return jsonify({'message': 'Password changed successfully!'})