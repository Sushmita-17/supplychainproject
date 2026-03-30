# routes/inventory.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

inventory_bp = Blueprint('inventory', __name__)

@inventory_bp.route('/', methods=['GET'])
@token_required
def get_all(current_user):
    category = request.args.get('category')
    search   = request.args.get('search')
    sql = "SELECT * FROM inventory WHERE is_active=1"
    params = []
    if category:
        sql += " AND category=%s"; params.append(category)
    if search:
        sql += " AND (name LIKE %s OR sku LIKE %s)"
        params += [f'%{search}%', f'%{search}%']
    sql += " ORDER BY id DESC"
    items = query(sql, params)
    return jsonify({'items': items, 'total': len(items)})

@inventory_bp.route('/stats', methods=['GET'])
@token_required
def stats(current_user):
    total  = query("SELECT COUNT(*) AS cnt FROM inventory WHERE is_active=1", fetchone=True)['cnt']
    low    = query("SELECT COUNT(*) AS cnt FROM inventory WHERE stock_quantity <= reorder_point AND is_active=1", fetchone=True)['cnt']
    out    = query("SELECT COUNT(*) AS cnt FROM inventory WHERE stock_quantity=0 AND is_active=1", fetchone=True)['cnt']
    by_cat = query("SELECT category, COUNT(*) AS cnt, SUM(stock_quantity) AS total_stock FROM inventory WHERE is_active=1 GROUP BY category")
    return jsonify({'total': total, 'low_stock': low, 'out_of_stock': out, 'by_category': by_cat})

@inventory_bp.route('/categories', methods=['GET'])
@token_required
def categories(current_user):
    cats = query("SELECT category, COUNT(*) AS cnt, AVG(price) AS avg_price, SUM(stock_quantity) AS total_stock FROM inventory WHERE is_active=1 GROUP BY category")
    return jsonify({'categories': cats})

@inventory_bp.route('/low-stock', methods=['GET'])
@token_required
def low_stock(current_user):
    items = query("SELECT * FROM inventory WHERE stock_quantity <= reorder_point AND is_active=1 ORDER BY stock_quantity ASC")
    return jsonify({'items': items, 'total': len(items)})

@inventory_bp.route('/summary', methods=['GET'])
@token_required
def summary(current_user):
    items = query("SELECT * FROM inventory WHERE is_active=1 ORDER BY id DESC")
    return jsonify({'items': items, 'total': len(items)})

@inventory_bp.route('/<int:id>', methods=['GET'])
@token_required
def get_one(current_user, id):
    item = query("SELECT * FROM inventory WHERE id=%s", (id,), fetchone=True)
    if not item: return jsonify({'error': 'Not found'}), 404
    return jsonify(item)

@inventory_bp.route('/', methods=['POST'])
@token_required
def create(current_user):
    d = request.json
    if not d.get('name'): return jsonify({'error': 'Name required'}), 400
    uid = query("""
        INSERT INTO inventory
        (sku,name,category,material,color,location,season,store_type,brand,
         price,cost,stock_quantity,reorder_point,discount_percentage,delivery_days)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        d.get('sku',''), d['name'], d.get('category',''), d.get('material',''),
        d.get('color',''), d.get('location','Urban'), d.get('season',''),
        d.get('store_type','Retail'), d.get('brand',''),
        d.get('price',0), d.get('cost',0), d.get('stock_quantity',0),
        d.get('reorder_point',10), d.get('discount_percentage',0),
        d.get('delivery_days',7)
    ), commit=True)
    return jsonify({'message': 'Product created', 'id': uid}), 201

@inventory_bp.route('/<int:id>', methods=['PUT'])
@token_required
def update(current_user, id):
    d = request.json
    query("""
        UPDATE inventory SET
        name=%s, category=%s, material=%s, color=%s, location=%s,
        season=%s, store_type=%s, brand=%s, price=%s, cost=%s,
        stock_quantity=%s, reorder_point=%s, discount_percentage=%s, delivery_days=%s
        WHERE id=%s
    """, (
        d.get('name'), d.get('category'), d.get('material'), d.get('color'),
        d.get('location'), d.get('season'), d.get('store_type'), d.get('brand'),
        d.get('price',0), d.get('cost',0), d.get('stock_quantity',0),
        d.get('reorder_point',10), d.get('discount_percentage',0),
        d.get('delivery_days',7), id
    ), commit=True)
    return jsonify({'message': 'Updated'})

@inventory_bp.route('/<int:id>', methods=['DELETE'])
@token_required
def delete(current_user, id):
    query("UPDATE inventory SET is_active=0 WHERE id=%s", (id,), commit=True)
    return jsonify({'message': 'Deleted'})