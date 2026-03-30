import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

suppliers_bp = Blueprint('suppliers', __name__)

@suppliers_bp.route('/', methods=['GET'])
@token_required
def get_all(current_user):                          # ← added
    items = query("SELECT * FROM suppliers WHERE is_active=1 ORDER BY name")
    return jsonify({'items': items, 'total': len(items)})

@suppliers_bp.route('/<int:id>', methods=['GET'])
@token_required
def get_one(current_user, id):                      # ← added
    item = query("SELECT * FROM suppliers WHERE id=%s", (id,), fetchone=True)
    if not item: return jsonify({'error': 'Not found'}), 404
    return jsonify(item)

@suppliers_bp.route('/', methods=['POST'])
@token_required
def create(current_user):                           # ← added
    d = request.json
    if not d.get('name'): return jsonify({'error': 'Name required'}), 400
    uid = query("""
        INSERT INTO suppliers
        (name, contact_person, email, phone, address,
         product_categories, payment_terms, lead_time_days, rating)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        d['name'], d.get('contact_person',''), d.get('email',''),
        d.get('phone',''), d.get('address',''), d.get('product_categories',''),
        d.get('payment_terms','Net 30'), d.get('lead_time_days',7), d.get('rating',0)
    ), commit=True)
    return jsonify({'message': 'Supplier created', 'id': uid}), 201

@suppliers_bp.route('/<int:id>', methods=['PUT'])
@token_required
def update(current_user, id):                       # ← added
    d = request.json
    query("""
        UPDATE suppliers SET name=%s, contact_person=%s, email=%s, phone=%s,
        address=%s, product_categories=%s, payment_terms=%s, lead_time_days=%s, rating=%s
        WHERE id=%s
    """, (
        d.get('name'), d.get('contact_person'), d.get('email'), d.get('phone'),
        d.get('address'), d.get('product_categories'), d.get('payment_terms'),
        d.get('lead_time_days',7), d.get('rating',0), id
    ), commit=True)
    return jsonify({'message': 'Updated'})

@suppliers_bp.route('/<int:id>', methods=['DELETE'])
@token_required
def delete(current_user, id):                       # ← added
    query("UPDATE suppliers SET is_active=0 WHERE id=%s", (id,), commit=True)
    return jsonify({'message': 'Deleted'})

@suppliers_bp.route('/performance', methods=['GET'])
@token_required
def performance(current_user):                      # ← added
    items = query("SELECT * FROM v_supplier_performance")
    return jsonify({'items': items})