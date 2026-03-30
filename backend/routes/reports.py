# routes/reports.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

reports_bp = Blueprint('reports', __name__)

@reports_bp.route('/inventory', methods=['GET'])
@token_required
def inventory_report():
    data = query("SELECT * FROM v_inventory_summary WHERE is_active=1 ORDER BY total_sold DESC")
    return jsonify({'items': data})

@reports_bp.route('/sales', methods=['GET'])
@token_required
def sales_report():
    data = query("""
        SELECT
            DATE_FORMAT(sale_date, '%Y-%m') AS month,
            SUM(total_amount)               AS revenue,
            SUM(profit)                     AS profit,
            SUM(quantity)                   AS units_sold,
            COUNT(*)                        AS transactions,
            AVG(total_amount)               AS avg_order_value
        FROM sales
        GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
        ORDER BY month DESC
        LIMIT 24
    """)
    return jsonify({'items': data})

@reports_bp.route('/suppliers', methods=['GET'])
@token_required
def supplier_report():
    data = query("SELECT * FROM v_supplier_performance ORDER BY total_orders DESC")
    return jsonify({'items': data})

@reports_bp.route('/customers', methods=['GET'])
@token_required
def customer_report():
    data = query("SELECT * FROM v_customer_summary ORDER BY total_spent DESC")
    return jsonify({'items': data})

@reports_bp.route('/shipments', methods=['GET'])
@token_required
def shipment_report():
    data = query("""
        SELECT
            sh.id, sh.tracking_number, sh.carrier,
            sh.from_city, sh.to_city, sh.status,
            sh.shipped_date, sh.estimated_delivery, sh.actual_delivery,
            sh.created_at,
            i.name     AS product_name,
            i.category,
            su.name    AS supplier_name,
            p.quantity
        FROM shipments sh
        JOIN  purchases p  ON sh.purchase_id = p.id
        JOIN  inventory i  ON p.product_id   = i.id
        LEFT JOIN suppliers su ON p.supplier_id = su.id
        ORDER BY sh.created_at DESC
    """)
    return jsonify({'items': data})

@reports_bp.route('/summary', methods=['GET'])
@token_required
def summary():
    total_revenue  = query("SELECT COALESCE(SUM(total_amount),0) AS total FROM sales", fetchone=True)['total']
    total_profit   = query("SELECT COALESCE(SUM(profit),0) AS total FROM sales",       fetchone=True)['total']
    total_products = query("SELECT COUNT(*) AS cnt FROM inventory WHERE is_active=1",  fetchone=True)['cnt']
    low_stock      = query("SELECT COUNT(*) AS cnt FROM inventory WHERE stock_quantity <= reorder_point AND is_active=1", fetchone=True)['cnt']
    total_orders   = query("SELECT COUNT(*) AS cnt FROM purchases",                    fetchone=True)['cnt']
    total_customers= query("SELECT COUNT(*) AS cnt FROM customers",                    fetchone=True)['cnt']
    total_suppliers= query("SELECT COUNT(*) AS cnt FROM suppliers WHERE is_active=1",  fetchone=True)['cnt']
    total_shipments= query("SELECT COUNT(*) AS cnt FROM shipments",                    fetchone=True)['cnt']
    delivered      = query("SELECT COUNT(*) AS cnt FROM shipments WHERE status='Delivered'", fetchone=True)['cnt']

    return jsonify({
        'total_revenue':   float(total_revenue),
        'total_profit':    float(total_profit),
        'total_products':  total_products,
        'low_stock':       low_stock,
        'total_orders':    total_orders,
        'total_customers': total_customers,
        'total_suppliers': total_suppliers,
        'total_shipments': total_shipments,
        'delivered':       delivered,
    })