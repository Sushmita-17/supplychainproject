# routes/notifications.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required, role_required

notifications_bp = Blueprint('notifications', __name__)


@notifications_bp.route('/', methods=['GET'])
@token_required
def get_all(current_user):
    """Get all notifications for the logged-in user"""
    user_id = current_user['id']
    is_read = request.args.get('is_read')
    ntype = request.args.get('type')
    
    sql = """
        SELECT n.*, i.name AS product_name 
        FROM notifications n 
        LEFT JOIN inventory i ON n.product_id = i.id
        WHERE n.user_id = %s
    """
    params = [user_id]
    
    if is_read is not None:
        sql += " AND n.is_read = %s"
        params.append(int(is_read))
    if ntype:
        sql += " AND n.type = %s"
        params.append(ntype)
    
    sql += " ORDER BY n.created_at DESC LIMIT 100"
    items = query(sql, params)
    
    return jsonify({'items': items, 'total': len(items)})


@notifications_bp.route('/<int:id>/read', methods=['PUT'])
@token_required
def mark_read(current_user, id):
    """Mark a single notification as read"""
    user_id = current_user['id']
    query("""
        UPDATE notifications SET is_read = 1 
        WHERE id = %s AND user_id = %s
    """, (id, user_id), commit=True)
    return jsonify({'message': 'Marked as read'})


@notifications_bp.route('/read-all', methods=['PUT'])
@token_required
def mark_all_read(current_user):
    """Mark all notifications as read for the logged-in user"""
    user_id = current_user['id']
    query("""
        UPDATE notifications SET is_read = 1 
        WHERE user_id = %s AND is_read = 0
    """, (user_id,), commit=True)
    return jsonify({'message': 'All marked as read'})


@notifications_bp.route('/unread-count', methods=['GET'])
@token_required
def unread_count(current_user):
    """Get unread count for the logged-in user"""
    user_id = current_user['id']
    result = query("""
        SELECT COUNT(*) AS cnt FROM notifications 
        WHERE user_id = %s AND is_read = 0
    """, (user_id,), fetchone=True)
    return jsonify({'count': result['cnt'] if result else 0})


@notifications_bp.route('/', methods=['POST'])
@token_required
def create(current_user):
    """Create a notification for a specific user"""
    d = request.json
    user_id = d.get('user_id', current_user['id'])
    
    notification_id = query("""
        INSERT INTO notifications (type, title, message, product_id, user_id, created_at)
        VALUES (%s, %s, %s, %s, %s, NOW())
    """, (
        d.get('type', 'system'), 
        d.get('title', ''), 
        d.get('message', ''),
        d.get('product_id'), 
        user_id
    ), commit=True)
    
    return jsonify({'message': 'Notification created', 'id': notification_id}), 201


@notifications_bp.route('/<int:id>', methods=['DELETE'])
@token_required
def delete(current_user, id):
    """Delete a single notification (user can only delete their own)"""
    user_id = current_user['id']
    query("""
        DELETE FROM notifications WHERE id = %s AND user_id = %s
    """, (id, user_id), commit=True)
    return jsonify({'message': 'Deleted'})


@notifications_bp.route('/all', methods=['DELETE'])
@role_required('admin')
def delete_all(current_user):
    """Delete ALL notifications from the system (Admin only)"""
    query("DELETE FROM notifications", commit=True)
    return jsonify({'message': 'All notifications deleted'})


@notifications_bp.route('/broadcast', methods=['POST'])
@role_required('admin', 'staff')
def broadcast(current_user):
    """Send broadcast notification to ALL users (Admin & Staff only)"""
    data = request.json
    title = data.get('title')
    message = data.get('message')
    notif_type = data.get('type', 'system')
    
    if not title or not message:
        return jsonify({'error': 'Title and message are required'}), 400
    
    # Get all users
    users = query("SELECT id FROM users", fetchall=True)
    
    if not users:
        return jsonify({'message': 'No users found'}), 200
    
    # Insert notification for each user
    for user in users:
        query("""
            INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
            VALUES (%s, %s, %s, %s, 0, NOW())
        """, (user['id'], title, message, notif_type), commit=True)
    
    return jsonify({
        'message': f'Broadcast sent successfully to {len(users)} users'
    }), 201


@notifications_bp.route('/check-stock', methods=['POST'])
@token_required
def check_stock(current_user):
    """Check low stock and create notifications for admin/staff"""
    user_role = current_user['role'].lower()
    
    # Only admin and staff should get low stock notifications
    if user_role not in ['admin', 'staff']:
        return jsonify({'message': 'Low stock checks are for admin/staff only'}), 403
    
    low_items = query("""
        SELECT id, name, stock_quantity, reorder_point
        FROM inventory
        WHERE stock_quantity <= reorder_point AND is_active = 1
    """)
    
    count = 0
    # Get admin and staff users to notify
    admin_staff_users = query("""
        SELECT id FROM users WHERE role IN ('admin', 'staff')
    """, fetchall=True)
    
    for item in low_items:
        for user in admin_staff_users:
            existing = query("""
                SELECT id FROM notifications
                WHERE product_id = %s AND type = 'low_stock' AND is_read = 0 AND user_id = %s
            """, (item['id'], user['id']), fetchone=True)
            
            if not existing:
                query("""
                    INSERT INTO notifications (type, title, message, product_id, user_id, created_at)
                    VALUES ('low_stock', %s, %s, %s, %s, NOW())
                """, (
                    f"Low Stock: {item['name']}",
                    f"{item['name']} has only {item['stock_quantity']} units left (reorder at {item['reorder_point']})",
                    item['id'],
                    user['id']
                ), commit=True)
                count += 1
    
    return jsonify({'message': f'{count} new low stock notifications created'})


@notifications_bp.route('/create-low-stock', methods=['POST'])
@role_required('admin', 'staff')
def create_low_stock_notification(current_user):
    """Manually create low stock notification for a product"""
    data = request.json
    product_id = data.get('product_id')
    
    if not product_id:
        return jsonify({'error': 'Product ID required'}), 400
    
    product = query("""
        SELECT id, name, stock_quantity, reorder_point FROM inventory WHERE id = %s
    """, (product_id,), fetchone=True)
    
    if not product:
        return jsonify({'error': 'Product not found'}), 404
    
    # Get admin and staff users
    admin_staff_users = query("""
        SELECT id FROM users WHERE role IN ('admin', 'staff')
    """, fetchall=True)
    
    count = 0
    for user in admin_staff_users:
        query("""
            INSERT INTO notifications (type, title, message, product_id, user_id, created_at)
            VALUES ('low_stock', %s, %s, %s, %s, NOW())
        """, (
            f"Low Stock: {product['name']}",
            f"{product['name']} has only {product['stock_quantity']} units left (reorder at {product['reorder_point']})",
            product['id'],
            user['id']
        ), commit=True)
        count += 1
    
    return jsonify({'message': f'Low stock notification sent to {count} admin/staff users'}), 201