import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required, role_required

feedback_bp = Blueprint('feedback', __name__)


def send_feedback_notification(feedback_id, username, category, message):
    """Send notification to Admin when new feedback is submitted"""
    title = f"📝 New Feedback from {username}"
    short_message = message[:100] + "..." if len(message) > 100 else message
    notification_message = f"Category: {category}\nMessage: {short_message}"
    
    # Get all Admin users
    admin_users = query("""
        SELECT id FROM users WHERE role = 'admin'
    """, fetchall=True)
    
    for admin in admin_users:
        query("""
            INSERT INTO notifications (user_id, title, message, type, feedback_id, is_read, created_at)
            VALUES (%s, %s, %s, 'feedback', %s, 0, NOW())
        """, (admin['id'], title, notification_message, feedback_id), commit=True)


def send_feedback_status_notification(feedback_id, user_id, status, username):
    """Send notification to user when their feedback status is updated"""
    title = f"📝 Feedback Status Updated"
    
    if status == 'reviewed':
        message = f"Thank you for your feedback! It has been reviewed by our team."
    elif status == 'resolved':
        message = f"Great news! Your feedback has been resolved. Thank you for helping us improve."
    elif status == 'rejected':
        message = f"Your feedback has been reviewed. While we couldn't implement it at this time, we appreciate your input."
    else:
        message = f"Your feedback status has been updated to: {status}"
    
    query("""
        INSERT INTO notifications (user_id, title, message, type, feedback_id, is_read, created_at)
        VALUES (%s, %s, %s, 'feedback', %s, 0, NOW())
    """, (user_id, title, message, feedback_id), commit=True)


@feedback_bp.route('/', methods=['GET'])
@role_required('admin')
def get_feedbacks(current_user):
    """Get all feedbacks (Admin only)"""
    feedbacks = query("""
        SELECT f.*, u.username, u.full_name, u.email as user_email
        FROM feedback f
        LEFT JOIN users u ON f.user_id = u.id
        ORDER BY f.created_at DESC
    """, fetchall=True)
    
    # Get statistics
    total = len(feedbacks)
    pending = len([f for f in feedbacks if f.get('status') == 'pending'])
    reviewed = len([f for f in feedbacks if f.get('status') == 'reviewed'])
    resolved = len([f for f in feedbacks if f.get('status') == 'resolved'])
    
    return jsonify({
        'feedbacks': feedbacks or [],
        'stats': {
            'total': total,
            'pending': pending,
            'reviewed': reviewed,
            'resolved': resolved
        }
    })


@feedback_bp.route('/submit', methods=['POST'])
@token_required
def submit_feedback(current_user):
    data = request.json
    message = data.get('message', '').strip()
    category = data.get('category', 'other')
    
    if not message:
        return jsonify({'error': 'Message is required'}), 400
    
    # Insert feedback
    feedback_id = query("""
        INSERT INTO feedback (user_id, name, email, category, message, status, created_at)
        VALUES (%s, %s, %s, %s, %s, 'pending', NOW())
    """, (
        current_user['id'],
        current_user.get('full_name') or current_user['username'],
        current_user.get('email', ''),
        category,
        message
    ), commit=True)
    
    # Send notification to Admin
    send_feedback_notification(
        feedback_id=feedback_id,
        username=current_user['username'],
        category=category,
        message=message
    )
    
    return jsonify({
        'message': 'Feedback submitted successfully! Thank you for your input.',
        'feedback_id': feedback_id
    }), 201


@feedback_bp.route('/update/<int:fid>', methods=['PUT'])
@role_required('admin')
def update_feedback(current_user, fid):
    data = request.json
    status = data.get('status', 'reviewed')
    admin_response = data.get('admin_response', '')
    
    # Get feedback details before update
    feedback = query("""
        SELECT f.*, u.username FROM feedback f
        LEFT JOIN users u ON f.user_id = u.id
        WHERE f.id = %s
    """, (fid,), fetchone=True)
    
    if not feedback:
        return jsonify({'error': 'Feedback not found'}), 404
    
    # Update feedback
    query("""
        UPDATE feedback SET 
        status = %s, 
        admin_response = %s,
        updated_at = NOW()
        WHERE id = %s
    """, (status, admin_response, fid), commit=True)
    
    # Send notification to user who submitted feedback
    if feedback.get('user_id'):
        send_feedback_status_notification(
            feedback_id=fid,
            user_id=feedback['user_id'],
            status=status,
            username=feedback.get('username', 'User')
        )
    
    return jsonify({'message': f'Feedback status updated to {status}'})


@feedback_bp.route('/delete/<int:fid>', methods=['DELETE'])
@role_required('admin')
def delete_feedback(current_user, fid):
    # Get feedback details before deletion
    feedback = query("SELECT user_id FROM feedback WHERE id = %s", (fid,), fetchone=True)
    
    if not feedback:
        return jsonify({'error': 'Feedback not found'}), 404
    
    # Delete feedback
    query("DELETE FROM feedback WHERE id = %s", (fid,), commit=True)
    
    # Optional: Send notification to user that their feedback was deleted
    if feedback.get('user_id'):
        admin_users = query("SELECT id FROM users WHERE role = 'admin'", fetchall=True)
        title = "📝 Feedback Removed"
        message = "A feedback submission has been reviewed and removed by an administrator."
        
        for admin in admin_users:
            query("""
                INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
                VALUES (%s, %s, %s, 'feedback', 0, NOW())
            """, (admin['id'], title, message), commit=True)
    
    return jsonify({'message': 'Feedback deleted'})


@feedback_bp.route('/my', methods=['GET'])
@token_required
def my_feedbacks(current_user):
    """Get current user's own feedbacks"""
    feedbacks = query("""
        SELECT * FROM feedback 
        WHERE user_id = %s 
        ORDER BY created_at DESC
    """, (current_user['id'],), fetchall=True)
    
    return jsonify({'feedbacks': feedbacks or []})


@feedback_bp.route('/stats', methods=['GET'])
@role_required('admin')
def feedback_stats(current_user):
    """Get feedback statistics (Admin only)"""
    stats = query("""
        SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
            SUM(CASE WHEN status = 'reviewed' THEN 1 ELSE 0 END) as reviewed,
            SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved,
            SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected,
            SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as today
        FROM feedback
    """, fetchone=True)
    
    # Category breakdown
    category_stats = query("""
        SELECT 
            category,
            COUNT(*) as count,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending
        FROM feedback
        GROUP BY category
        ORDER BY count DESC
    """)
    
    return jsonify({
        'stats': stats,
        'by_category': category_stats
    })


@feedback_bp.route('/<int:fid>', methods=['GET'])
@token_required
def get_feedback(current_user, fid):
    """Get a single feedback by ID"""
    user_role = current_user['role'].lower()
    user_id = current_user['id']
    
    if user_role == 'admin':
        feedback = query("""
            SELECT f.*, u.username, u.full_name, u.email as user_email
            FROM feedback f
            LEFT JOIN users u ON f.user_id = u.id
            WHERE f.id = %s
        """, (fid,), fetchone=True)
    else:
        feedback = query("""
            SELECT * FROM feedback 
            WHERE id = %s AND user_id = %s
        """, (fid, user_id), fetchone=True)
    
    if not feedback:
        return jsonify({'error': 'Feedback not found'}), 404
    
    return jsonify(feedback)