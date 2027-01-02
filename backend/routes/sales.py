import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import uuid
from functools import wraps
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required
from tenant import organization_id, tenant_required

sales_bp = Blueprint('sales', __name__)


# ─── ROLE GUARD — admin & staff only ───────────────────────────
def admin_or_staff(f):
    @wraps(f)
    def decorated(current_user, *args, **kwargs):
        if current_user.get('role') not in ('admin', 'staff'):
            return jsonify({'error': 'Access denied. Admin or Staff only.'}), 403
        return f(current_user, *args, **kwargs)
    return decorated


# ─── GET ALL SALES ─────────────────────────────────────────────
@sales_bp.route('/', methods=['GET'])
@token_required
@tenant_required
@admin_or_staff
def get_all(current_user):
    org_id = organization_id(current_user)
    limit  = int(request.args.get('limit', 100))
    offset = int(request.args.get('offset', 0))
    items  = query("""
        SELECT s.*, i.name AS product_name, i.category
        FROM sales s
        LEFT JOIN inventory i ON s.product_id = i.id
        WHERE s.organization_id = %s
        ORDER BY s.sale_date DESC
        LIMIT %s OFFSET %s
    """, (org_id, limit, offset))
    total = query("SELECT COUNT(*) AS cnt FROM sales WHERE organization_id=%s",
                  (org_id,), fetchone=True)['cnt']
    return jsonify({'items': items or [], 'total': total})


# ─── GET ONE SALE ──────────────────────────────────────────────
@sales_bp.route('/<int:id>', methods=['GET'])
@token_required
@tenant_required
@admin_or_staff
def get_one(current_user, id):
    org_id = organization_id(current_user)
    item = query("""
        SELECT s.*, i.name AS product_name
        FROM sales s
        LEFT JOIN inventory i ON s.product_id = i.id
        WHERE s.id = %s AND s.organization_id=%s
    """, (id, org_id), fetchone=True)
    if not item:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(item)


# ─── CREATE SALE + AUTO PAYMENT ────────────────────────────────
@sales_bp.route('/', methods=['POST'])
@token_required
@tenant_required
@admin_or_staff
def create(current_user):
    d = request.json
    org_id = organization_id(current_user)

    # ── Validate required fields
    if not d.get('product_id') or not d.get('quantity'):
        return jsonify({'error': 'product_id and quantity required'}), 400

    # ── Check product exists
    product = query(
        "SELECT * FROM inventory WHERE id=%s AND organization_id=%s",
        (d['product_id'], org_id), fetchone=True
    )
    if not product:
        return jsonify({'error': 'Product not found'}), 404

    # ── Check sufficient stock
    quantity = int(d['quantity'])
    if product['stock_quantity'] < quantity:
        return jsonify({
            'error': f"Insufficient stock. Available: {product['stock_quantity']}"
        }), 400

    # ── Calculate amounts
    unit_price   = float(d.get('unit_price', product['price']))
    discount     = float(d.get('discount', 0))
    total_amount = round(unit_price * quantity * (1 - discount / 100), 2)
    profit       = round((unit_price - float(product['cost'])) * quantity * (1 - discount / 100), 2)

    customer_id = d.get('customer_id')
    if customer_id:
        customer = query(
            "SELECT id, credit_limit, credit_blocked FROM customers "
            "WHERE id=%s AND organization_id=%s",
            (customer_id, org_id),
            fetchone=True,
        )
        if not customer:
            return jsonify({'error': 'Customer not found'}), 404
        if customer.get('credit_blocked'):
            return jsonify({'error': 'Customer account is blocked from credit sales'}), 403

        outstanding = query(
            "SELECT COALESCE(SUM(total_amount),0) AS outstanding "
            "FROM sales "
            "WHERE organization_id=%s AND customer_id=%s "
            "AND payment_status!='paid'",
            (org_id, customer_id),
            fetchone=True,
        )
        outstanding_amount = float(outstanding['outstanding'] or 0)
        credit_limit = float(customer.get('credit_limit') or 0)
        if payment_method != 'cash' and credit_limit > 0 and outstanding_amount + total_amount > credit_limit:
            return jsonify({
                'error': 'Credit limit exceeded',
                'available_credit': max(credit_limit - outstanding_amount, 0),
            }), 400

    payment_method = d.get('payment_method', 'cash')

    # ── For digital payments (khalti/esewa) must be pending until verified
    # ── Cash is immediately marked success
    payment_status = 'paid' if payment_method == 'cash' else 'pending'

    # ── Insert sale record
    sale_id = query("""
        INSERT INTO sales
        (organization_id, product_id, customer_id, customer_name, quantity, unit_price,
         discount, total_amount, profit, payment_method, payment_status, created_by, notes)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        org_id,
        d['product_id'],
        d.get('customer_id'),
        d.get('customer_name', 'Walk-in'),
        quantity,
        unit_price,
        discount,
        total_amount,
        profit,
        payment_method,
        payment_status,
        current_user['id'],
        d.get('notes', '')
    ), commit=True)

    # ── Deduct stock immediately after sale
    query("""
        UPDATE inventory
        SET stock_quantity = stock_quantity - %s
        WHERE id = %s AND organization_id=%s
    """, (quantity, d['product_id'], org_id), commit=True)

    # ── Auto-record payment based on method ──────────────────
    txn_id = f"SALE-{uuid.uuid4().hex[:10].upper()}"

    if payment_method == 'cash':
        # Cash payment — record immediately as success
        query("""
            INSERT INTO payments
            (organization_id, txn_id, amount, method, description, status, sale_id, created_by)
            VALUES (%s, %s, %s, 'cash', %s, 'success', %s, %s)
        """, (
            org_id,
            txn_id,
            total_amount,
            f"Cash sale - {d.get('customer_name', 'Walk-in')} | Product: {product['name']}",
            sale_id,
            current_user['id']
        ), commit=True)

    elif payment_method in ('khalti', 'esewa'):
        # Digital payment — record as pending, frontend must call initiate + verify
        query("""
            INSERT INTO payments
            (organization_id, txn_id, amount, method, description, status, sale_id, created_by)
            VALUES (%s, %s, %s, %s, %s, 'pending', %s, %s)
        """, (
            org_id,
            txn_id,
            total_amount,
            payment_method,
            f"{payment_method.capitalize()} sale - {d.get('customer_name', 'Walk-in')} | Product: {product['name']}",
            sale_id,
            current_user['id']
        ), commit=True)

    return jsonify({
        'message':        'Sale recorded',
        'id':             sale_id,
        'txn_id':         txn_id,
        'payment_method': payment_method,
        'payment_status': payment_status,
        'total_amount':   total_amount,
    }), 201


# ─── DELETE SALE ───────────────────────────────────────────────
@sales_bp.route('/<int:id>', methods=['DELETE'])
@token_required
@tenant_required
@admin_or_staff
def delete(current_user, id):
    org_id = organization_id(current_user)
    # Restore stock before deleting
    sale = query("SELECT * FROM sales WHERE id=%s AND organization_id=%s",
                 (id, org_id), fetchone=True)
    if not sale:
        return jsonify({'error': 'Not found'}), 404
    if sale:
        query("""
            UPDATE inventory
            SET stock_quantity = stock_quantity + %s
            WHERE id = %s AND organization_id=%s
        """, (sale['quantity'], sale['product_id'], org_id), commit=True)

    query("DELETE FROM payments WHERE sale_id=%s AND organization_id=%s",
          (id, org_id), commit=True)
    query("DELETE FROM sales WHERE id=%s AND organization_id=%s",
          (id, org_id), commit=True)
    return jsonify({'message': 'Sale and related payment deleted'})


# ─── MONTHLY SUMMARY ───────────────────────────────────────────
@sales_bp.route('/summary', methods=['GET'])
@token_required
@admin_or_staff
def summary(current_user):
    data = query("SELECT * FROM v_monthly_revenue LIMIT 12")
    return jsonify({'items': data or []})

@sales_bp.route('/customer/<int:customer_id>', methods=['GET'])
@token_required
@admin_or_staff
def by_customer(current_user, customer_id):
    """Get all sales for a specific customer — useful for customer payment history."""
    items = query("""
        SELECT s.*, i.name AS product_name,
        p.txn_id, p.status AS payment_status_detail, p.method AS payment_method_detail
        FROM sales s
        LEFT JOIN inventory i ON s.product_id = i.id
        LEFT JOIN payments p ON p.sale_id = s.id
        WHERE s.customer_id = %s
        ORDER BY s.sale_date DESC
    """, (customer_id,))
    total = query("""
        SELECT COALESCE(SUM(total_amount), 0) AS total,
        COUNT(*) AS count
        FROM sales WHERE customer_id = %s
    """, (customer_id,), fetchone=True)
    return jsonify({
        'items':       items or [],
        'total_spent': float(total['total']),
        'total_sales': total['count']
    })
sales_bp.route('/<int:id>/payment-status', methods=['GET'])
@token_required
@admin_or_staff
def payment_status(current_user, id):
    """Check the payment status of a specific sale."""
    payment = query("""
        SELECT p.*, s.customer_name, s.total_amount AS sale_amount
        FROM payments p
        JOIN sales s ON p.sale_id = s.id
        WHERE p.sale_id = %s
    """, (id,), fetchone=True)
    if not payment:
        return jsonify({'error': 'No payment found for this sale'}), 404
    return jsonify(payment)