# routes/dashboard.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, jsonify
from db import query
from auth_helper import token_required

dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/', methods=['GET'])
@token_required
def get_dashboard():
    total_products = query("SELECT COUNT(*) AS cnt FROM inventory WHERE is_active=1", fetchone=True)['cnt']
    low_stock      = query("SELECT COUNT(*) AS cnt FROM inventory WHERE stock_quantity <= reorder_point AND is_active=1", fetchone=True)['cnt']
    total_revenue  = query("SELECT COALESCE(SUM(total_amount),0) AS total FROM sales", fetchone=True)['total']
    total_profit   = query("SELECT COALESCE(SUM(profit),0) AS total FROM sales", fetchone=True)['total']
    pending_orders = query("SELECT COUNT(*) AS cnt FROM purchases WHERE status='Pending'", fetchone=True)['cnt']
    unread_notifs  = query("SELECT COUNT(*) AS cnt FROM notifications WHERE is_read=0", fetchone=True)['cnt']
    recent_sales   = query("""
        SELECT s.*, i.name AS product_name FROM sales s
        LEFT JOIN inventory i ON s.product_id=i.id
        ORDER BY s.sale_date DESC LIMIT 8
    """)
    low_stock_items = query("""
        SELECT * FROM inventory WHERE stock_quantity <= reorder_point
        AND is_active=1 ORDER BY stock_quantity ASC LIMIT 10
    """)
    return jsonify({
        'total_products':  total_products,
        'low_stock':       low_stock,
        'total_revenue':   float(total_revenue),
        'total_profit':    float(total_profit),
        'pending_orders':  pending_orders,
        'unread_notifs':   unread_notifs,
        'recent_sales':    recent_sales,
        'low_stock_items': low_stock_items,
    })

@dashboard_bp.route('/stats', methods=['GET'])
@token_required
def get_stats():
    return get_dashboard()