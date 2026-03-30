# routes/notifications.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

notifications_bp = Blueprint('notifications', __name__)

@notifications_bp.route('/', methods=['GET'])
@token_required
def get_all(current_user):
    is_read = request.args.get('is_read')
    ntype   = request.args.get('type')
    sql = "SELECT n.*, i.name AS product_name FROM notifications n LEFT JOIN inventory i ON n.product_id=i.id"
    params = []
    conditions = []
    if is_read is not None:
        conditions.append("n.is_read=%s"); params.append(int(is_read))
    if ntype:
        conditions.append("n.type=%s"); params.append(ntype)
    if conditions:
        sql += " WHERE " + " AND ".join(conditions)
    sql += " ORDER BY n.created_at DESC LIMIT 100"
    items = query(sql, params)
    return jsonify({'items': items, 'total': len(items)})

@notifications_bp.route('/<int:id>/read', methods=['PUT'])
@token_required
def mark_read(current_user, id):
    query("UPDATE notifications SET is_read=1 WHERE id=%s", (id,), commit=True)
    return jsonify({'message': 'Marked as read'})

@notifications_bp.route('/read-all', methods=['PUT'])
@token_required
def mark_all_read(current_user):
    query("UPDATE notifications SET is_read=1", commit=True)
    return jsonify({'message': 'All marked as read'})

@notifications_bp.route('/unread-count', methods=['GET'])
@token_required
def unread_count(current_user):
    result = query("SELECT COUNT(*) AS cnt FROM notifications WHERE is_read=0", fetchone=True)
    return jsonify({'count': result['cnt']})

@notifications_bp.route('/', methods=['POST'])
@token_required
def create(current_user):
    d = request.json
    uid = query("""
        INSERT INTO notifications (type, title, message, product_id, user_id)
        VALUES (%s,%s,%s,%s,%s)
    """, (
        d.get('type','system'), d.get('title',''), d.get('message',''),
        d.get('product_id'), d.get('user_id')
    ), commit=True)
    return jsonify({'message': 'Notification created', 'id': uid}), 201

@notifications_bp.route('/<int:id>', methods=['DELETE'])
@token_required
def delete(current_user, id):
    query("DELETE FROM notifications WHERE id=%s", (id,), commit=True)
    return jsonify({'message': 'Deleted'})

@notifications_bp.route('/check-stock', methods=['POST'])
@token_required
def check_stock(current_user):
    low_items = query("""
        SELECT id, name, stock_quantity, reorder_point
        FROM inventory
        WHERE stock_quantity <= reorder_point AND is_active=1
    """)
    count = 0
    for item in low_items:
        existing = query("""
            SELECT id FROM notifications
            WHERE product_id=%s AND type='low_stock' AND is_read=0
        """, (item['id'],), fetchone=True)
        if not existing:
            query("""
                INSERT INTO notifications (type, title, message, product_id)
                VALUES ('low_stock', %s, %s, %s)
            """, (
                f"Low Stock: {item['name']}",
                f"{item['name']} has only {item['stock_quantity']} units left (reorder at {item['reorder_point']})",
                item['id']
            ), commit=True)
            count += 1
    return jsonify({'message': f'{count} new low stock notifications created'})