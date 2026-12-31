import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required, role_required
from tenant import organization_id, tenant_required

inventory_bp = Blueprint('inventory', __name__)


def send_low_stock_notification(product_id, product_name, current_stock, reorder_point, org_id):
    """Send low stock notification to Admin and Staff"""
    admin_staff_users = query("""
        SELECT id FROM users WHERE role IN ('admin', 'staff') AND organization_id=%s
    """, (org_id,), fetchall=True) or []
    
    title = f"Low Stock Alert: {product_name}"
    message = f"{product_name} has only {current_stock} units left (reorder at {reorder_point})"
    
    for user in admin_staff_users:
        # Check if notification already exists for this product (unread)
        existing = query("""
            SELECT id FROM notifications 
            WHERE organization_id=%s AND product_id = %s AND type = 'low_stock' AND is_read = 0 AND user_id = %s
        """, (org_id, product_id, user['id']), fetchone=True)
        
        if not existing:
            query("""
                INSERT INTO notifications (organization_id, user_id, title, message, type, product_id, is_read, created_at)
                VALUES (%s, %s, %s, %s, 'low_stock', %s, 0, NOW())
            """, (org_id, user['id'], title, message, product_id), commit=True)


def send_new_product_notification(product_id, product_name, product_price, org_id):
    """Send notification when a new product is added"""
    admin_staff_users = query("""
        SELECT id FROM users WHERE role IN ('admin', 'staff') AND organization_id=%s
    """, (org_id,), fetchall=True) or []
    
    title = f"New Product Added: {product_name}"
    message = f"A new product '{product_name}' has been added to inventory at ${product_price:.2f}"
    
    for user in admin_staff_users:
        query("""
            INSERT INTO notifications (organization_id, user_id, title, message, type, product_id, is_read, created_at)
            VALUES (%s, %s, %s, %s, 'new_product', %s, 0, NOW())
        """, (org_id, user['id'], title, message, product_id), commit=True)


def send_product_out_of_stock_notification(product_id, product_name, org_id):
    """Send notification when product goes out of stock"""
    admin_staff_users = query("""
        SELECT id FROM users WHERE role IN ('admin', 'staff') AND organization_id=%s
    """, (org_id,), fetchall=True) or []
    
    title = f"Out of Stock: {product_name}"
    message = f"{product_name} is now out of stock. Please restock soon."
    
    for user in admin_staff_users:
        existing = query("""
            SELECT id FROM notifications 
            WHERE organization_id=%s AND product_id = %s AND type = 'low_stock' AND is_read = 0 AND user_id = %s
        """, (org_id, product_id, user['id']), fetchone=True)
        
        if not existing:
            query("""
                INSERT INTO notifications (organization_id, user_id, title, message, type, product_id, is_read, created_at)
                VALUES (%s, %s, %s, %s, 'low_stock', %s, 0, NOW())
            """, (org_id, user['id'], title, message, product_id), commit=True)


@inventory_bp.route('/', methods=['GET'])
@token_required
@tenant_required
def get_all(current_user):
    org_id = organization_id(current_user)
    category = request.args.get('category')
    search   = request.args.get('search')
    sql = "SELECT * FROM inventory WHERE is_active=1 AND organization_id=%s"
    params = [org_id]
    if category:
        sql += " AND category=%s"
        params.append(category)
    if search:
        sql += " AND (name LIKE %s OR sku LIKE %s)"
        params += [f'%{search}%', f'%{search}%']
    sql += " ORDER BY id DESC"
    items = query(sql, params)
    return jsonify({'items': items, 'total': len(items)})


@inventory_bp.route('/stats', methods=['GET'])
@token_required
@tenant_required
def stats(current_user):
    org_id = organization_id(current_user)
    total  = query("SELECT COUNT(*) AS cnt FROM inventory WHERE is_active=1 AND organization_id=%s", (org_id,), fetchone=True)['cnt']
    low    = query("SELECT COUNT(*) AS cnt FROM inventory WHERE stock_quantity <= reorder_point AND is_active=1 AND organization_id=%s", (org_id,), fetchone=True)['cnt']
    out    = query("SELECT COUNT(*) AS cnt FROM inventory WHERE stock_quantity=0 AND is_active=1 AND organization_id=%s", (org_id,), fetchone=True)['cnt']
    by_cat = query("""
        SELECT category, COUNT(*) AS cnt, SUM(stock_quantity) AS total_stock 
        FROM inventory WHERE is_active=1 AND organization_id=%s GROUP BY category
    """, (org_id,))
    return jsonify({'total': total, 'low_stock': low, 'out_of_stock': out, 'by_category': by_cat})


@inventory_bp.route('/categories', methods=['GET'])
@token_required
@tenant_required
def categories(current_user):
    org_id = organization_id(current_user)
    cats = query("""
        SELECT category, COUNT(*) AS cnt, AVG(price) AS avg_price, SUM(stock_quantity) AS total_stock 
        FROM inventory WHERE is_active=1 AND organization_id=%s GROUP BY category
    """, (org_id,))
    return jsonify({'categories': cats})


@inventory_bp.route('/low-stock', methods=['GET'])
@token_required
@tenant_required
def low_stock(current_user):
    org_id = organization_id(current_user)
    items = query("""
        SELECT * FROM inventory WHERE stock_quantity <= reorder_point AND is_active=1 AND organization_id=%s
        ORDER BY stock_quantity ASC
    """, (org_id,))
    return jsonify({'items': items, 'total': len(items)})


@inventory_bp.route('/summary', methods=['GET'])
@token_required
@tenant_required
def summary(current_user):
    org_id = organization_id(current_user)
    items = query("SELECT * FROM inventory WHERE is_active=1 AND organization_id=%s ORDER BY id DESC", (org_id,))
    return jsonify({'items': items, 'total': len(items)})


@inventory_bp.route('/<int:id>', methods=['GET'])
@token_required
@tenant_required
def get_one(current_user, id):
    org_id = organization_id(current_user)
    item = query("SELECT * FROM inventory WHERE id=%s AND organization_id=%s",
                 (id, org_id), fetchone=True)
    if not item:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(item)


@inventory_bp.route('/', methods=['POST'])
@token_required
@tenant_required
def create(current_user):
    d = request.json
    org_id = organization_id(current_user)
    user_role = current_user['role'].lower()
    
    if not d.get('name'):
        return jsonify({'error': 'Name required'}), 400
    
    # Only Admin and Staff can create products
    if user_role not in ['admin', 'staff']:
        return jsonify({'error': 'Only admin and staff can create products'}), 403
    
    # Generate SKU if not provided
    sku = d.get('sku', '')
    if not sku:
        sku = f"PROD-{int(d.get('price', 0))}-{d['name'][:3].upper()}"
    
    product_id = query("""
        INSERT INTO inventory
        (organization_id, sku, name, category, material, color, location, season, store_type, brand,
         price, cost, stock_quantity, reorder_point, discount_percentage, delivery_days)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """, (
        org_id, sku, d['name'], d.get('category', ''), d.get('material', ''),
        d.get('color', ''), d.get('location', 'Urban'), d.get('season', ''),
        d.get('store_type', 'Retail'), d.get('brand', ''),
        d.get('price', 0), d.get('cost', 0), d.get('stock_quantity', 0),
        d.get('reorder_point', 10), d.get('discount_percentage', 0),
        d.get('delivery_days', 7)
    ), commit=True)
    
    # Send notification for new product
    send_new_product_notification(product_id, d['name'], d.get('price', 0), org_id)
    
    # Check if product is low stock from the start
    if d.get('stock_quantity', 0) <= d.get('reorder_point', 10):
        send_low_stock_notification(product_id, d['name'], d.get('stock_quantity', 0), d.get('reorder_point', 10), org_id)
    
    return jsonify({'message': 'Product created', 'id': product_id}), 201


@inventory_bp.route('/<int:id>', methods=['PUT'])
@token_required
@tenant_required
def update(current_user, id):
    d = request.json
    org_id = organization_id(current_user)
    user_role = current_user['role'].lower()
    
    # Only Admin and Staff can update products
    if user_role not in ['admin', 'staff']:
        return jsonify({'error': 'Only admin and staff can update products'}), 403
    
    # Get old stock quantity before update
    old_product = query("SELECT stock_quantity, name, reorder_point FROM inventory WHERE id=%s AND organization_id=%s",
                        (id, org_id), fetchone=True)
    if not old_product:
        return jsonify({'error': 'Not found'}), 404
    
    query("""
        UPDATE inventory SET
        name=%s, category=%s, material=%s, color=%s, location=%s,
        season=%s, store_type=%s, brand=%s, price=%s, cost=%s,
        stock_quantity=%s, reorder_point=%s, discount_percentage=%s, delivery_days=%s
        WHERE id=%s AND organization_id=%s
    """, (
        d.get('name'), d.get('category'), d.get('material'), d.get('color'),
        d.get('location'), d.get('season'), d.get('store_type'), d.get('brand'),
        d.get('price', 0), d.get('cost', 0), d.get('stock_quantity', 0),
        d.get('reorder_point', 10), d.get('discount_percentage', 0),
        d.get('delivery_days', 7), id, org_id
    ), commit=True)
    
    # Check if stock went below reorder point
    new_stock = d.get('stock_quantity', 0)
    reorder_point = d.get('reorder_point', 10)
    product_name = d.get('name', old_product['name'] if old_product else 'Product')
    
    if new_stock <= reorder_point:
        send_low_stock_notification(id, product_name, new_stock, reorder_point, org_id)
    
    # Check if product went out of stock
    if new_stock == 0 and old_product and old_product['stock_quantity'] > 0:
        send_product_out_of_stock_notification(id, product_name, org_id)
    
    return jsonify({'message': 'Updated'})


@inventory_bp.route('/<int:id>', methods=['DELETE'])
@role_required('admin', 'manager')
@tenant_required
def delete(current_user, id):
    org_id = organization_id(current_user)
    # Soft delete - just mark as inactive
    query("UPDATE inventory SET is_active=0 WHERE id=%s AND organization_id=%s",
          (id, org_id), commit=True)
    
    # Optional: Send notification about product deletion
    product = query("SELECT name FROM inventory WHERE id=%s AND organization_id=%s",
                    (id, org_id), fetchone=True)
    if product:
        admin_staff_users = query("""
            SELECT id FROM users WHERE role IN ('admin', 'staff') AND organization_id=%s
        """, (org_id,), fetchall=True) or []
        
        title = f"🗑️ Product Removed: {product['name']}"
        message = f"Product '{product['name']}' has been removed from inventory"
        
        for user in admin_staff_users:
            query("""
                INSERT INTO notifications (organization_id, user_id, title, message, type, product_id, is_read, created_at)
                VALUES (%s, %s, %s, %s, 'system', %s, 0, NOW())
            """, (org_id, user['id'], title, message, id), commit=True)
    
    return jsonify({'message': 'Product deleted'})


@inventory_bp.route('/check-low-stock', methods=['POST'])
@token_required
@tenant_required
def check_all_low_stock(current_user):
    """Manual trigger to check all products for low stock and send notifications"""
    user_role = current_user['role'].lower()
    
    if user_role not in ['admin', 'staff']:
        return jsonify({'error': 'Only admin and staff can check low stock'}), 403
    
    low_stock_items = query("""
        SELECT id, name, stock_quantity, reorder_point
        FROM inventory
        WHERE stock_quantity <= reorder_point AND is_active = 1 AND organization_id=%s
    """, (organization_id(current_user),))
    
    count = 0
    for item in low_stock_items:
        send_low_stock_notification(item['id'], item['name'], item['stock_quantity'], item['reorder_point'],
                                    organization_id(current_user))
        count += 1
    
    return jsonify({'message': f'Low stock check completed', 'notifications_sent': count}), 200