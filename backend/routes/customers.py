import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from functools import wraps
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required
from tenant import organization_id, tenant_required

customers_bp = Blueprint('customers', __name__)


def admin_only(f):
    @wraps(f)
    def decorated(current_user, *args, **kwargs):
        role = (current_user.get('role') or '').lower()
        if role != 'admin':
            return jsonify({'error': 'Access denied. Admins only.'}), 403
        return f(current_user, *args, **kwargs)
    return decorated


def admin_or_staff(f):
    @wraps(f)
    def decorated(current_user, *args, **kwargs):
        role = (current_user.get('role') or '').lower()
        if role not in ('admin', 'staff'):
            return jsonify({'error': 'Access denied. Admin or Staff only.'}), 403
        return f(current_user, *args, **kwargs)
    return decorated
@customers_bp.route('/', methods=['GET'])
@token_required
@tenant_required
@admin_or_staff
def get_all(current_user):
    org_id = organization_id(current_user)
    items = query("SELECT * FROM customers WHERE organization_id=%s ORDER BY name", (org_id,))
    return jsonify({'items': items or [], 'total': len(items or [])})


#  GET ONE CUSTOMER — admin & staff only 
@customers_bp.route('/<int:id>', methods=['GET'])
@token_required
@tenant_required
@admin_or_staff
def get_one(current_user, id):
    org_id = organization_id(current_user)
    item = query(
        "SELECT * FROM v_customer_summary WHERE id=%s AND organization_id=%s",
        (id, org_id), fetchone=True
    )
    if not item:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(item)



@customers_bp.route('/', methods=['POST'])
@token_required
@tenant_required
@admin_or_staff
def create(current_user):
    d = request.json
    org_id = organization_id(current_user)
    if not d or not d.get('name'):
        return jsonify({'error': 'Name required'}), 400

    uid = query("""
        INSERT INTO customers
        (organization_id, name, email, phone, address, customer_type,
         credit_limit, credit_days, credit_blocked)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
    """, (
        org_id,
        d['name'],
        d.get('email', ''),
        d.get('phone', ''),
        d.get('address', ''),
        d.get('customer_type', 'retail'),
        float(d.get('credit_limit') or 0),
        int(d.get('credit_days') or 0),
        1 if d.get('credit_blocked') else 0
    ), commit=True)

    return jsonify({'message': 'Customer created', 'id': uid}), 201
@customers_bp.route('/<int:id>', methods=['PUT'])
@token_required
@tenant_required
@admin_only
def update(current_user, id):
    org_id = organization_id(current_user)
    existing = query(
        "SELECT * FROM customers WHERE id=%s AND organization_id=%s",
        (id, org_id), fetchone=True
    )
    if not existing:
        return jsonify({'error': 'Customer not found'}), 404

    d = request.json or {}
    query("""
        UPDATE customers SET
            name          = %s,
            email         = %s,
            phone         = %s,
            address       = %s,
            customer_type = %s,
            credit_limit  = %s,
            credit_days   = %s,
            credit_blocked = %s
        WHERE id = %s AND organization_id = %s
    """, (
        d.get('name',          existing['name']),
        d.get('email',         existing['email']),
        d.get('phone',         existing['phone']),
        d.get('address',       existing['address']),
        d.get('customer_type', existing['customer_type']),
        float(d.get('credit_limit', existing.get('credit_limit') or 0)),
        int(d.get('credit_days', existing.get('credit_days') or 0)),
        1 if d.get('credit_blocked', existing.get('credit_blocked')) else 0,
        id, org_id
    ), commit=True)

    return jsonify({'message': 'Customer updated'})

@customers_bp.route('/<int:id>', methods=['DELETE'])
@token_required
@tenant_required
@admin_only
def delete(current_user, id):
    org_id = organization_id(current_user)
    existing = query(
        "SELECT * FROM customers WHERE id=%s AND organization_id=%s",
        (id, org_id), fetchone=True
    )
    if not existing:
        return jsonify({'error': 'Customer not found'}), 404

    active_sales = query("""
        SELECT COUNT(*) AS cnt FROM sales
        WHERE customer_id = %s AND organization_id=%s AND payment_status != 'paid'
    """, (id, org_id), fetchone=True)

    if active_sales and active_sales['cnt'] > 0:
        return jsonify({
            'error': f"Cannot delete — customer has {active_sales['cnt']} unpaid sale(s). Resolve them first."
        }), 400

    query("DELETE FROM customers WHERE id=%s AND organization_id=%s",
          (id, org_id), commit=True)
    return jsonify({'message': 'Customer deleted'})

@customers_bp.route('/summary', methods=['GET'])
@token_required
@tenant_required
@admin_or_staff
def summary(current_user):
    org_id = organization_id(current_user)
    items = query(
        "SELECT * FROM v_customer_summary WHERE organization_id=%s ORDER BY total_spent DESC",
        (org_id,)
    )
    return jsonify({'items': items or []})


@customers_bp.route('/credit-ageing', methods=['GET'])
@token_required
@tenant_required
@admin_or_staff
def credit_ageing(current_user):
    org_id = organization_id(current_user)
    rows = query("""
        SELECT c.id, c.name, c.credit_limit, c.credit_days, c.credit_blocked,
               COALESCE(SUM(CASE WHEN s.payment_status!='paid' THEN s.total_amount ELSE 0 END),0) AS outstanding,
               COALESCE(SUM(CASE WHEN s.payment_status!='paid'
                                 AND DATEDIFF(CURDATE(), s.sale_date) BETWEEN 0 AND 30
                                 THEN s.total_amount ELSE 0 END),0) AS current,
               COALESCE(SUM(CASE WHEN s.payment_status!='paid'
                                 AND DATEDIFF(CURDATE(), s.sale_date) BETWEEN 31 AND 60
                                 THEN s.total_amount ELSE 0 END),0) AS days_31_60,
               COALESCE(SUM(CASE WHEN s.payment_status!='paid'
                                 AND DATEDIFF(CURDATE(), s.sale_date) BETWEEN 61 AND 90
                                 THEN s.total_amount ELSE 0 END),0) AS days_61_90,
               COALESCE(SUM(CASE WHEN s.payment_status!='paid'
                                 AND DATEDIFF(CURDATE(), s.sale_date) > 90
                                 THEN s.total_amount ELSE 0 END),0) AS days_over_90
        FROM customers c
        LEFT JOIN sales s ON s.customer_id=c.id AND s.organization_id=c.organization_id
        WHERE c.organization_id=%s
        GROUP BY c.id, c.name, c.credit_limit, c.credit_days, c.credit_blocked
        ORDER BY outstanding DESC, c.name
    """, (org_id,))

    for row in rows or []:
        outstanding = float(row['outstanding'] or 0)
        credit_limit = float(row['credit_limit'] or 0)
        row['available_credit'] = max(credit_limit - outstanding, 0)
        row['over_limit'] = credit_limit > 0 and outstanding > credit_limit

    return jsonify({'items': rows or [], 'total': len(rows or [])})
@customers_bp.route('/<int:id>/history', methods=['GET'])
@token_required
@tenant_required
@admin_or_staff
def purchase_history(current_user, id):
    org_id = organization_id(current_user)
    customer = query(
        "SELECT * FROM customers WHERE id=%s AND organization_id=%s",
        (id, org_id), fetchone=True
    )
    if not customer:
        return jsonify({'error': 'Customer not found'}), 404

    sales = query("""
        SELECT s.*, i.name AS product_name,
        p.txn_id, p.status AS payment_status_detail,
        p.method AS payment_method_detail
        FROM sales s
        LEFT JOIN inventory i ON s.product_id = i.id
        LEFT JOIN payments  p ON p.sale_id    = s.id
        WHERE s.customer_id = %s AND s.organization_id=%s
        ORDER BY s.sale_date DESC
    """, (id, org_id))

    totals = query("""
        SELECT
            COALESCE(SUM(total_amount), 0) AS total_spent,
            COUNT(*) AS total_orders,
            COALESCE(SUM(CASE WHEN payment_status = 'paid'
            THEN total_amount ELSE 0 END), 0) AS paid,
            COALESCE(SUM(CASE WHEN payment_status != 'paid'
            THEN total_amount ELSE 0 END), 0) AS unpaid
        FROM sales
        WHERE customer_id = %s AND organization_id=%s
    """, (id, org_id), fetchone=True)

    return jsonify({
        'customer':     customer,
        'sales':        sales or [],
        'total_spent':  float(totals['total_spent'])  if totals else 0.0,
        'total_orders': totals['total_orders']         if totals else 0,
        'paid':         float(totals['paid'])          if totals else 0.0,
        'unpaid':       float(totals['unpaid'])        if totals else 0.0,
    })