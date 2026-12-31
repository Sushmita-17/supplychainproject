# routes/users.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash
from db import query
from auth_helper import token_required, role_required

users_bp = Blueprint('users', __name__)


def send_user_notification(user_id, username, action, role=None):
    """Send notification when a user is created or updated"""
    
    admin_users = query("SELECT id FROM users WHERE role = 'admin'", fetchall=True)
    
    if action == 'created':
        title = f"New User Registered: {username}"
        message = f"A new user '{username}' has registered on the system. Role: {role or 'Not specified'}"
    elif action == 'updated':
        title = f"User Updated: {username}"
        message = f"User '{username}' profile has been updated by an administrator."
    elif action == 'role_changed':
        title = f"User Role Changed: {username}"
        message = f"User '{username}' role has been changed to {role}."
    elif action == 'deactivated':
        title = f"User Deactivated: {username}"
        message = f"User '{username}' has been deactivated."
    elif action == 'activated':
        title = f"User Activated: {username}"
        message = f"User '{username}' has been activated."
    else:
        return
    
    for admin in admin_users:
        # Don't send notification to self if admin is updating their own profile
        if admin['id'] == user_id and action in ['updated', 'role_changed']:
            continue
        query("""
            INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
            VALUES (%s, %s, %s, 'system', 0, NOW())
        """, (admin['id'], title, message), commit=True)


@users_bp.route('/', methods=['GET'])
@role_required('admin')
def get_all(current_user):
    """Get all users (Admin only)"""
    items = query("""
        SELECT id, username, email, role, full_name, phone, department, position, is_active, created_at 
        FROM users ORDER BY id DESC
    """)
    
    # Get statistics
    total = len(items)
    active = len([u for u in items if u.get('is_active') == 1])
    admin_count = len([u for u in items if u.get('role') == 'admin'])
    staff_count = len([u for u in items if u.get('role') == 'staff'])
    supplier_count = len([u for u in items if u.get('role') == 'supplier'])
    customer_count = len([u for u in items if u.get('role') == 'customer'])
    
    return jsonify({
        'items': items, 
        'total': total,
        'stats': {
            'total': total,
            'active': active,
            'admin': admin_count,
            'staff': staff_count,
            'supplier': supplier_count,
            'customer': customer_count
        }
    })


@users_bp.route('/<int:id>', methods=['GET'])
@token_required
def get_one(current_user, id):
    """Get a single user by ID"""
    user_role = current_user['role'].lower()
    user_id = current_user['id']
    
    # Admin can see any user, others can only see themselves
    if user_role != 'admin' and user_id != id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    item = query("""
        SELECT id, username, email, role, full_name, phone, department, position, is_active, created_at 
        FROM users WHERE id=%s
    """, (id,), fetchone=True)
    
    if not item:
        return jsonify({'error': 'Not found'}), 404
    
    return jsonify(item)


@users_bp.route('/<int:id>', methods=['PUT'])
@role_required('admin')
def update(current_user, id):
    """Update user (Admin only)"""
    d = request.json
    user_id = id
    
    # Get old user data to check role change
    old_user = query("SELECT username, role FROM users WHERE id=%s", (id,), fetchone=True)
    
    query("""
        UPDATE users SET full_name=%s, email=%s, phone=%s,
        department=%s, position=%s, role=%s, is_active=%s WHERE id=%s
    """, (
        d.get('full_name'), d.get('email'), d.get('phone'),
        d.get('department'), d.get('position'), d.get('role'),
        d.get('is_active', 1), id
    ), commit=True)
    
    # Send notification for profile update
    send_user_notification(user_id, old_user['username'], 'updated')
    
    # Send notification if role changed
    if d.get('role') and old_user and d.get('role') != old_user['role']:
        send_user_notification(user_id, old_user['username'], 'role_changed', d.get('role'))
    
    # Send notification if deactivated
    if d.get('is_active') == 0 and old_user and old_user.get('is_active') != 0:
        send_user_notification(user_id, old_user['username'], 'deactivated')
    elif d.get('is_active') == 1 and old_user and old_user.get('is_active') != 1:
        send_user_notification(user_id, old_user['username'], 'activated')
    
    return jsonify({'message': 'Updated'})


@users_bp.route('/<int:id>/password', methods=['PUT'])
@token_required
def change_password(current_user, id):
    """Change user password"""
    user_role = current_user['role'].lower()
    user_id = current_user['id']
    
    # Admin can change any user's password, others can only change their own
    if user_role != 'admin' and user_id != id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    d = request.get_json(silent=True)
    if not isinstance(d, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400
    if not d.get('password'):
        return jsonify({'error': 'Password required'}), 400
    if len(d['password']) < 8:
        return jsonify({'error': 'Password must be at least 8 characters'}), 400
    
    hashed = generate_password_hash(d['password'])
    query("UPDATE users SET password_hash=%s WHERE id=%s", (hashed, id), commit=True)
    
    # Send notification (only if admin changes someone else's password)
    if user_role == 'admin' and user_id != id:
        user = query("SELECT username FROM users WHERE id=%s", (id,), fetchone=True)
        send_user_notification(id, user['username'], 'updated')
    
    return jsonify({'message': 'Password updated'})


@users_bp.route('/<int:id>', methods=['DELETE'])
@role_required('admin')
def delete(current_user, id):
    """Deactivate user (soft delete) - Admin only"""
    user = query("SELECT username FROM users WHERE id=%s", (id,), fetchone=True)
    
    query("UPDATE users SET is_active=0 WHERE id=%s", (id,), commit=True)
    
    # Send notification
    send_user_notification(id, user['username'], 'deactivated')
    
    return jsonify({'message': 'User deactivated'})


@users_bp.route('/<int:id>/activate', methods=['PUT'])
@role_required('admin')
def activate(current_user, id):
    """Activate a deactivated user - Admin only"""
    user = query("SELECT username FROM users WHERE id=%s", (id,), fetchone=True)
    
    query("UPDATE users SET is_active=1 WHERE id=%s", (id,), commit=True)
    
    # Send notification
    send_user_notification(id, user['username'], 'activated')
    
    return jsonify({'message': 'User activated'})


@users_bp.route('/profile', methods=['GET'])
@token_required
def get_profile(current_user):
    """Get current user's own profile"""
    user_id = current_user['id']
    
    profile = query("""
        SELECT id, username, email, role, full_name, phone, department, position, is_active, created_at 
        FROM users WHERE id=%s
    """, (user_id,), fetchone=True)
    
    return jsonify(profile)


@users_bp.route('/profile', methods=['PUT'])
@token_required
def update_profile(current_user):
    """Update current user's own profile"""
    d = request.json
    user_id = current_user['id']
    old_username = current_user['username']
    
    query("""
        UPDATE users SET full_name=%s, email=%s, phone=%s,
        department=%s, position=%s WHERE id=%s
    """, (
        d.get('full_name'), d.get('email'), d.get('phone'),
        d.get('department'), d.get('position'), user_id
    ), commit=True)
    
    # Send notification to admins about profile update
    send_user_notification(user_id, old_username, 'updated')
    
    return jsonify({'message': 'Profile updated'})


@users_bp.route('/stats', methods=['GET'])
@role_required('admin')
def get_user_stats(current_user):
    """Get user statistics - Admin only"""
    stats = query("""
        SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admin_count,
            SUM(CASE WHEN role = 'staff' THEN 1 ELSE 0 END) as staff_count,
            SUM(CASE WHEN role = 'supplier' THEN 1 ELSE 0 END) as supplier_count,
            SUM(CASE WHEN role = 'customer' THEN 1 ELSE 0 END) as customer_count,
            SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_count,
            SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_count,
            SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as registered_today
        FROM users
    """, fetchone=True)
    
    return jsonify(stats), 200