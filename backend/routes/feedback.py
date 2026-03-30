import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

feedback_bp = Blueprint('feedback', __name__)

@feedback_bp.route('/', methods=['GET'])
@token_required
def get_feedbacks(current_user):
    if current_user['role'] != 'admin':
        return jsonify({'error': 'Admin only'}), 403
    feedbacks = query("""
        SELECT f.*, u.username, u.full_name 
        FROM feedback f
        LEFT JOIN users u ON f.user_id = u.id
        ORDER BY f.created_at DESC
    """, fetchall=True)
    return jsonify({'feedbacks': feedbacks or []})

@feedback_bp.route('/submit', methods=['POST'])
@token_required
def submit_feedback(current_user):
    data = request.json
    message = data.get('message', '').strip()
    category = data.get('category', 'other')
    if not message:
        return jsonify({'error': 'Message is required'}), 400
    query("""
        INSERT INTO feedback (user_id, name, email, category, message)
        VALUES (%s, %s, %s, %s, %s)
    """, (
        current_user['id'],
        current_user.get('full_name') or current_user['username'],
        current_user.get('email', ''),
        category,
        message
    ), commit=True)
    return jsonify({'message': 'Feedback submitted successfully!'})

@feedback_bp.route('/update/<int:fid>', methods=['PUT'])
@token_required
def update_feedback(current_user, fid):
    if current_user['role'] != 'admin':
        return jsonify({'error': 'Admin only'}), 403
    data = request.json
    status = data.get('status', 'reviewed')
    query("UPDATE feedback SET status=%s WHERE id=%s", (status, fid), commit=True)
    return jsonify({'message': 'Feedback updated'})

@feedback_bp.route('/delete/<int:fid>', methods=['DELETE'])
@token_required
def delete_feedback(current_user, fid):
    if current_user['role'] != 'admin':
        return jsonify({'error': 'Admin only'}), 403
    query("DELETE FROM feedback WHERE id=%s", (fid,), commit=True)
    return jsonify({'message': 'Feedback deleted'})

@feedback_bp.route('/my', methods=['GET'])
@token_required
def my_feedbacks(current_user):
    feedbacks = query("""
        SELECT * FROM feedback 
        WHERE user_id=%s 
        ORDER BY created_at DESC
    """, (current_user['id'],), fetchall=True)
    return jsonify({'feedbacks': feedbacks or []})