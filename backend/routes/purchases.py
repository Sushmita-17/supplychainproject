from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

purchases_bp = Blueprint('purchases', __name__)

@purchases_bp.route('/', methods=['GET'])
@token_required
def get_all(current_user):          # ← added
    status = request.args.get('status')
    sql = """
        SELECT p.*, i.name AS product_name, i.category, s.name AS supplier_name
        FROM purchases p
        LEFT JOIN inventory i ON p.product_id=i.id
        LEFT JOIN suppliers s ON p.supplier_id=s.id
    """
    params = []
    if status:
        sql += " WHERE p.status=%s"; params.append(status)
    sql += " ORDER BY p.order_date DESC"
    items = query(sql, params)
    return jsonify({'items': items, 'total': len(items)})

@purchases_bp.route('/<int:id>', methods=['GET'])
@token_required
def get_one(current_user, id):      # ← added
    item = query("""
        SELECT p.*, i.name AS product_name, s.name AS supplier_name
        FROM purchases p
        LEFT JOIN inventory i ON p.product_id=i.id
        LEFT JOIN suppliers s ON p.supplier_id=s.id
        WHERE p.id=%s
    """, (id,), fetchone=True)
    if not item: return jsonify({'error': 'Not found'}), 404
    return jsonify(item)

@purchases_bp.route('/', methods=['POST'])
@token_required
def create(current_user):           # ← added
    d = request.json
    if not d.get('product_id') or not d.get('quantity'):
        return jsonify({'error': 'product_id and quantity required'}), 400
    unit_cost  = float(d.get('unit_cost', 0))
    quantity   = int(d['quantity'])
    total_cost = unit_cost * quantity
    uid = query("""
        INSERT INTO purchases
        (product_id, supplier_id, quantity, unit_cost, total_cost,
         status, expected_delivery, created_by, notes)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        d['product_id'], d.get('supplier_id'), quantity, unit_cost, total_cost,
        d.get('status','Pending'), d.get('expected_delivery'),
        current_user['id'], d.get('notes','')   # ← also replaced request.user with current_user
    ), commit=True)
    return jsonify({'message': 'Purchase order created', 'id': uid}), 201

@purchases_bp.route('/<int:id>', methods=['PUT'])
@token_required
def update(current_user, id):       # ← added
    d = request.json
    query("""
        UPDATE purchases SET
        status=%s, expected_delivery=%s, actual_delivery=%s, notes=%s
        WHERE id=%s
    """, (
        d.get('status'), d.get('expected_delivery'),
        d.get('actual_delivery'), d.get('notes'), id
    ), commit=True)
    return jsonify({'message': 'Updated'})

@purchases_bp.route('/<int:id>', methods=['DELETE'])
@token_required
def delete(current_user, id):       # ← added
    query("DELETE FROM purchases WHERE id=%s", (id,), commit=True)
    return jsonify({'message': 'Deleted'})