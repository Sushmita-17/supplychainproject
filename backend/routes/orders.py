# routes/orders.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

orders_bp = Blueprint('orders', __name__)

@orders_bp.route('/', methods=['GET'])
@token_required
def get_all():
    status = request.args.get('status')
    sql = "SELECT * FROM v_order_summary"
    params = []
    if status:
        sql += " WHERE status=%s"; params.append(status)
    sql += " ORDER BY created_at DESC"
    items = query(sql, params)
    return jsonify({'items': items, 'total': len(items)})

@orders_bp.route('/<int:id>', methods=['GET'])
@token_required
def get_one(id):
    item = query("SELECT * FROM v_order_summary WHERE id=%s", (id,), fetchone=True)
    if not item: return jsonify({'error': 'Not found'}), 404
    return jsonify(item)

@orders_bp.route('/', methods=['POST'])
@token_required
def create():
    d = request.json
    if not d.get('customer_name'): return jsonify({'error': 'customer_name required'}), 400
    uid = query("""
        INSERT INTO orders
        (order_type, customer_name, customer_email, customer_phone,
         customer_address, product_id, quantity, unit_price, discount,
         payment_method, payment_status, status, notes, delivery_date, created_by)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        d.get('order_type','Sales Order'), d['customer_name'],
        d.get('customer_email',''), d.get('customer_phone',''),
        d.get('customer_address',''), d.get('product_id'),
        d.get('quantity',1), d.get('unit_price',0), d.get('discount',0),
        d.get('payment_method','Cash'), d.get('payment_status','Pending'),
        d.get('status','Pending'), d.get('notes',''),
        d.get('delivery_date'), request.user['id']
    ), commit=True)
    return jsonify({'message': 'Order created', 'id': uid}), 201

@orders_bp.route('/<int:id>', methods=['PUT'])
@token_required
def update(id):
    d = request.json
    query("""
        UPDATE orders SET status=%s, payment_status=%s, notes=%s, delivery_date=%s WHERE id=%s
    """, (d.get('status'), d.get('payment_status'), d.get('notes'), d.get('delivery_date'), id), commit=True)
    return jsonify({'message': 'Updated'})

@orders_bp.route('/<int:id>', methods=['DELETE'])
@token_required
def delete(id):
    query("DELETE FROM orders WHERE id=%s", (id,), commit=True)
    return jsonify({'message': 'Deleted'})
