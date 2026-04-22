import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import datetime
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

invoices_bp = Blueprint('invoices', __name__)

@invoices_bp.route('/', methods=['GET'])
@token_required
def get_all(current_user):
    role = current_user.get('role', '')
    if role in ('admin', 'staff', 'manager'):
        items = query("SELECT * FROM invoices ORDER BY created_at DESC")
    else:
        items = query(
            "SELECT * FROM invoices WHERE customer_name=%s ORDER BY created_at DESC",
            (current_user['username'],)
        )
    return jsonify({'items': items, 'total': len(items)})

@invoices_bp.route('/<int:id>', methods=['GET'])
@token_required
def get_one(current_user, id):
    role = current_user.get('role', '')
    if role in ('admin', 'staff', 'manager'):
        item = query("SELECT * FROM invoices WHERE id=%s", (id,), fetchone=True)
    else:
        item = query(
            "SELECT * FROM invoices WHERE id=%s AND customer_name=%s",
            (id, current_user['username']), fetchone=True
        )
    if not item:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(item)

@invoices_bp.route('/', methods=['POST'])
@token_required
def create(current_user):
    d = request.json
    inv_num  = f"INV-{datetime.datetime.now().strftime('%Y%m%d%H%M%S')}"
    subtotal = float(d.get('subtotal', 0))
    discount = float(d.get('discount', 0))
    vat      = round((subtotal - discount) * 0.13, 2)
    total    = round(subtotal - discount + vat, 2)
    uid = query("""
        INSERT INTO invoices
        (invoice_number, sale_id, order_id, customer_name,
         subtotal, discount, vat, total, status, issued_date, due_date, notes)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        inv_num, d.get('sale_id'), d.get('order_id'), d.get('customer_name', ''),
        subtotal, discount, vat, total, d.get('status', 'draft'),
        d.get('issued_date', datetime.date.today().isoformat()),
        d.get('due_date'), d.get('notes', '')
    ), commit=True)
    return jsonify({'message': 'Invoice created', 'id': uid, 'invoice_number': inv_num}), 201

@invoices_bp.route('/<int:id>', methods=['PUT'])
@token_required
def update(current_user, id):
    role = current_user.get('role', '')
    if role not in ('admin', 'staff', 'manager'):
        return jsonify({'error': 'Access denied'}), 403
    d = request.json
    query("UPDATE invoices SET status=%s WHERE id=%s", (d.get('status'), id), commit=True)
    return jsonify({'message': 'Updated'})