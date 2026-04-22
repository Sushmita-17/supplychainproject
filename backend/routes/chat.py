import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required
from datetime import datetime

chat_bp = Blueprint('chat', __name__)


def send_chat_notification(sender_id, receiver_id, message, sender_name):
    """Send notification to receiver when they get a new message"""
    
    title = f"💬 New Message from {sender_name}"
    # Truncate message for notification (first 100 chars)
    short_msg = message[:100] + "..." if len(message) > 100 else message
    notification_msg = f"You have a new message: \"{short_msg}\""
    
    # Check if an unread notification already exists for this sender
    existing = query("""
        SELECT id FROM notifications 
        WHERE user_id = %s AND type = 'chat' AND is_read = 0 AND title LIKE %s
        LIMIT 1
    """, (receiver_id, f"%{sender_name}%"), fetchone=True)
    
    if not existing:
        # Create new notification
        query("""
            INSERT INTO notifications (user_id, title, message, type, is_read, created_at)
            VALUES (%s, %s, %s, 'chat', 0, NOW())
        """, (receiver_id, title, notification_msg), commit=True)
    else:
        # Update existing notification to show multiple messages
        query("""
            UPDATE notifications 
            SET message = CONCAT(message, '\n• New message from ', %s),
                created_at = NOW()
            WHERE id = %s
        """, (sender_name, existing['id']), commit=True)


# ─── PRIVATE CHAT ────────────────────────────────────────────

@chat_bp.route('/users', methods=['GET'])
@token_required
def get_chat_users(current_user):
    users = query("""
        SELECT id, username, full_name, role,
        (SELECT COUNT(*) FROM chat_messages 
         WHERE sender_id=u.id AND receiver_id=%s AND is_read=0) as unread
        FROM users u
        WHERE id != %s
        ORDER BY role, username
    """, (current_user['id'], current_user['id']))
    return jsonify({'users': users or []})


@chat_bp.route('/history/<int:other_id>', methods=['GET'])
@token_required
def get_history(current_user, other_id):
    msgs = query("""
        SELECT m.*, 
               u.username as sender_name,
               u.full_name as sender_fullname,
               u.role as sender_role
        FROM chat_messages m
        JOIN users u ON m.sender_id = u.id
        WHERE (m.sender_id=%s AND m.receiver_id=%s)
           OR (m.sender_id=%s AND m.receiver_id=%s)
        ORDER BY m.created_at ASC
        LIMIT 100
    """, (current_user['id'], other_id, other_id, current_user['id']))
    
    # Mark messages as read
    query("""
        UPDATE chat_messages SET is_read=1
        WHERE sender_id=%s AND receiver_id=%s AND is_read=0
    """, (other_id, current_user['id']), commit=True)
    
    # Also mark notifications as read
    query("""
        UPDATE notifications SET is_read=1
        WHERE user_id=%s AND type='chat' AND is_read=0
    """, (current_user['id'],), commit=True)
    
    return jsonify({'messages': msgs or []})


@chat_bp.route('/send', methods=['POST'])
@token_required
def send_message(current_user):
    data = request.json
    receiver_id = data.get('receiver_id')
    message = data.get('message', '').strip()
    
    if not message:
        return jsonify({'error': 'Message required'}), 400
    
    if receiver_id:
        # Insert message
        query("""
            INSERT INTO chat_messages (sender_id, receiver_id, message, type)
            VALUES (%s, %s, %s, 'user')
        """, (current_user['id'], receiver_id, message), commit=True)
        
        # Send notification to receiver
        send_chat_notification(
            sender_id=current_user['id'],
            receiver_id=receiver_id,
            message=message,
            sender_name=current_user['username']
        )
        
        # If receiver is admin/staff, also send to all admins? (optional)
        receiver = query("SELECT role FROM users WHERE id=%s", (receiver_id,), fetchone=True)
        if receiver and receiver['role'].lower() in ['admin', 'staff']:
            # Additional notification for all admins (optional)
            pass
    
    return jsonify({'message': 'Sent!'})


@chat_bp.route('/unread', methods=['GET'])
@token_required
def get_unread(current_user):
    result = query("""
        SELECT COUNT(*) as count FROM chat_messages
        WHERE receiver_id=%s AND is_read=0 AND type='user'
    """, (current_user['id'],), fetchone=True)
    return jsonify({'count': result['count'] if result else 0})


@chat_bp.route('/read/<int:sender_id>', methods=['PUT'])
@token_required
def mark_read(current_user, sender_id):
    query("""
        UPDATE chat_messages SET is_read=1
        WHERE sender_id=%s AND receiver_id=%s
    """, (sender_id, current_user['id']), commit=True)
    return jsonify({'message': 'Marked as read'})


# ─── AI BOT ──────────────────────────────────────────────────

@chat_bp.route('/bot', methods=['POST'])
@token_required
def bot_reply(current_user):
    data = request.json
    msg = data.get('message', '').lower().strip()
    reply = get_bot_response(msg)
    return jsonify({'reply': reply})


def get_bot_response(msg):
    # ── Inventory ──
    if any(w in msg for w in ['inventory', 'stock', 'product', 'item']):
        if any(w in msg for w in ['low', 'reorder', 'alert', 'running out']):
            rows = query("""
                SELECT name, stock_quantity, reorder_point, category
                FROM inventory
                WHERE stock_quantity <= reorder_point AND is_active=1
                ORDER BY stock_quantity ASC LIMIT 5
            """)
            if rows:
                items = ', '.join([f"{r['name']} ({r['stock_quantity']} left)" for r in rows])
                return f"⚠️ Low stock alert! These items need reordering: {items}. Please contact your suppliers soon."
            return "✅ Great news! All inventory items are well-stocked. No reorder needed right now."

        if any(w in msg for w in ['total', 'count', 'how many', 'summary']):
            row = query("SELECT COUNT(*) as total, SUM(stock_quantity) as units FROM inventory WHERE is_active=1", fetchone=True)
            cats = query("SELECT category, COUNT(*) as cnt FROM inventory WHERE is_active=1 GROUP BY category")
            cat_str = ', '.join([f"{c['category']}: {c['cnt']}" for c in (cats or [])])
            return f"📦 Inventory Summary: {row['total']} products with {row['units']} total units. Categories — {cat_str}."

        if 'bed' in msg:
            r = query("SELECT COUNT(*) as c, AVG(price) as ap FROM inventory WHERE category='Bed' AND is_active=1", fetchone=True)
            return f"🛏️ Beds: {r['c']} products, average price NPR {round(r['ap'] or 0, 2)}."

        if 'chair' in msg:
            r = query("SELECT COUNT(*) as c, AVG(price) as ap FROM inventory WHERE category='Chair' AND is_active=1", fetchone=True)
            return f"🪑 Chairs: {r['c']} products, average price NPR {round(r['ap'] or 0, 2)}."

        if 'sofa' in msg:
            r = query("SELECT COUNT(*) as c, AVG(price) as ap FROM inventory WHERE category='Sofa' AND is_active=1", fetchone=True)
            return f"🛋️ Sofas: {r['c']} products, average price NPR {round(r['ap'] or 0, 2)}."

        if 'table' in msg:
            r = query("SELECT COUNT(*) as c, AVG(price) as ap FROM inventory WHERE category='Table' AND is_active=1", fetchone=True)
            return f"🪵 Tables: {r['c']} products, average price NPR {round(r['ap'] or 0, 2)}."

        if 'desk' in msg:
            r = query("SELECT COUNT(*) as c, AVG(price) as ap FROM inventory WHERE category='Desk' AND is_active=1", fetchone=True)
            return f"🖥️ Desks: {r['c']} products, average price NPR {round(r['ap'] or 0, 2)}."

        row = query("SELECT COUNT(*) as total FROM inventory WHERE is_active=1", fetchone=True)
        return f"📦 You have {row['total']} active products in inventory. Ask me about low stock, categories, or specific items!"

    # ── Sales ──
    if any(w in msg for w in ['sale', 'sales', 'revenue', 'sold', 'selling']):
        if any(w in msg for w in ['today', 'daily']):
            row = query("SELECT COUNT(*) as cnt, SUM(total_amount) as total FROM sales WHERE DATE(created_at)=CURDATE()", fetchone=True)
            return f"📈 Today's Sales: {row['cnt']} transactions, NPR {round(row['total'] or 0, 2)} total revenue."

        if any(w in msg for w in ['month', 'monthly']):
            row = query("SELECT COUNT(*) as cnt, SUM(total_amount) as total FROM sales WHERE MONTH(created_at)=MONTH(CURDATE())", fetchone=True)
            return f"📊 This Month's Sales: {row['cnt']} transactions, NPR {round(row['total'] or 0, 2)} total revenue."

        row = query("SELECT COUNT(*) as cnt, SUM(total_amount) as total FROM sales", fetchone=True)
        return f"💰 Total Sales: {row['cnt']} transactions worth NPR {round(row['total'] or 0, 2)}. Ask for today's or monthly sales!"

    # ── Purchases ──
    if any(w in msg for w in ['purchase', 'buying', 'procurement', 'bought']):
        row = query("SELECT COUNT(*) as cnt, SUM(total_amount) as total FROM purchases", fetchone=True)
        return f"🛒 Total Purchases: {row['cnt']} orders worth NPR {round(row['total'] or 0, 2)}."

    # ── Suppliers ──
    if any(w in msg for w in ['supplier', 'vendor', 'supply']):
        row = query("SELECT COUNT(*) as cnt FROM suppliers WHERE is_active=1", fetchone=True)
        top = query("SELECT name FROM suppliers WHERE is_active=1 ORDER BY id DESC LIMIT 3")
        names = ', '.join([s['name'] for s in (top or [])])
        return f"🏭 You have {row['cnt']} active suppliers. Recent: {names}. Go to Suppliers page to manage them."

    # ── Customers ──
    if any(w in msg for w in ['customer', 'client', 'buyer']):
        row = query("SELECT COUNT(*) as cnt FROM customers WHERE is_active=1", fetchone=True)
        return f"👥 You have {row['cnt']} active customers. Visit the Customers page to view details."

    # ── Orders ──
    if any(w in msg for w in ['order', 'orders', 'pending order']):
        row = query("SELECT COUNT(*) as cnt FROM orders WHERE status='pending'", fetchone=True)
        total = query("SELECT COUNT(*) as cnt FROM orders", fetchone=True)
        return f"📋 Orders: {total['cnt']} total, {row['cnt']} pending. Check the Orders page for details."

    # ── Shipments ──
    if any(w in msg for w in ['shipment', 'delivery', 'shipping', 'tracking']):
        row = query("SELECT COUNT(*) as cnt FROM shipments WHERE status='in_transit'", fetchone=True)
        return f"🚚 Shipments: {row['cnt']} currently in transit. Visit Shipments page to track deliveries."

    # ── Finance ──
    if any(w in msg for w in ['finance', 'profit', 'loss', 'financial', 'earning']):
        sales = query("SELECT SUM(total_amount) as total FROM sales", fetchone=True)
        purchases = query("SELECT SUM(total_amount) as total FROM purchases", fetchone=True)
        s = sales['total'] or 0
        p = purchases['total'] or 0
        profit = s - p
        status = "profitable 📈" if profit > 0 else "at a loss 📉"
        return f"💹 Financial Summary: Revenue NPR {round(s,2)}, Expenses NPR {round(p,2)}, Net Profit NPR {round(profit,2)}. Currently {status}."

    # ── Payments ──
    if any(w in msg for w in ['payment', 'paid', 'invoice', 'billing']):
        row = query("SELECT COUNT(*) as cnt, SUM(amount) as total FROM payments WHERE status='completed'", fetchone=True)
        return f"💳 Payments: {row['cnt']} completed payments totaling NPR {round(row['total'] or 0, 2)}."

    # ── Dashboard ──
    if any(w in msg for w in ['dashboard', 'overview', 'summary', 'report']):
        inv = query("SELECT COUNT(*) as c FROM inventory WHERE is_active=1", fetchone=True)
        sales = query("SELECT SUM(total_amount) as t FROM sales", fetchone=True)
        suppliers = query("SELECT COUNT(*) as c FROM suppliers WHERE is_active=1", fetchone=True)
        customers = query("SELECT COUNT(*) as c FROM customers WHERE is_active=1", fetchone=True)
        return (f"📊 System Overview:\n"
                f"• Products: {inv['c']}\n"
                f"• Total Revenue: NPR {round(sales['t'] or 0, 2)}\n"
                f"• Suppliers: {suppliers['c']}\n"
                f"• Customers: {customers['c']}")

    # ── Greetings ──
    if any(w in msg for w in ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'namaste']):
        return "👋 Hello! I'm your SCM Assistant. I can help you with inventory, sales, purchases, suppliers, finance and more. What would you like to know?"

    if any(w in msg for w in ['thank', 'thanks', 'धन्यवाद']):
        return "You're welcome! Let me know if you need anything else."

    if any(w in msg for w in ['help', 'what can you do', 'commands']):
        return ("🤖 I can help you with:\n"
                "• 📦 Inventory — stock levels, low stock, categories\n"
                "• 💰 Sales — today, monthly, total revenue\n"
                "• 🛒 Purchases — procurement summary\n"
                "• 🏭 Suppliers — active suppliers list\n"
                "• 👥 Customers — customer count\n"
                "• 📋 Orders — pending orders\n"
                "• 🚚 Shipments — delivery tracking\n"
                "• 💹 Finance — profit/loss summary\n"
                "• 💳 Payments — payment records\n\n"
                "Just ask me anything!")

    if any(w in msg for w in ['bye', 'goodbye', 'exit']):
        return "👋 Goodbye! Come back if you need help managing your supply chain."

    return ("🤔 I'm not sure about that. Try asking me about:\n"
            "inventory, sales, purchases, suppliers, customers, orders, shipments, finance, or payments.")