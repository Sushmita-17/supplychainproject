import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required, role_required
from tenant import organization_id, tenant_required

inventory_bp = Blueprint('inventory', __name__)


def _next_transfer_number(org_id):
    row = query(
        "SELECT transfer_number FROM stock_transfers "
        "WHERE organization_id=%s ORDER BY id DESC LIMIT 1",
        (org_id,),
        fetchone=True,
    )
    if not row:
        return 'ST-000001'
    try:
        number = int(str(row['transfer_number']).split('-')[-1]) + 1
    except (TypeError, ValueError):
        number = 1
    return f"ST-{number:06d}"


def _next_adjustment_number(org_id):
    row = query(
        "SELECT adjustment_number FROM stock_adjustments "
        "WHERE organization_id=%s ORDER BY id DESC LIMIT 1",
        (org_id,),
        fetchone=True,
    )
    if not row:
        return 'ADJ-000001'
    try:
        number = int(str(row['adjustment_number']).split('-')[-1]) + 1
    except (TypeError, ValueError):
        number = 1
    return f"ADJ-{number:06d}"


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


@inventory_bp.route('/branches', methods=['GET'])
@token_required
@tenant_required
def get_branches(current_user):
    org_id = organization_id(current_user)
    branches = query(
        "SELECT id, name, code, branch_type, city, province, is_primary, is_active "
        "FROM organization_branches "
        "WHERE organization_id=%s AND is_active=1 ORDER BY is_primary DESC, name",
        (org_id,),
    )
    return jsonify({'items': branches or [], 'total': len(branches or [])})


@inventory_bp.route('/branch-stock', methods=['GET'])
@token_required
@tenant_required
def get_branch_stock(current_user):
    org_id = organization_id(current_user)
    inventory_id = request.args.get('inventory_id', type=int)
    branch_id = request.args.get('branch_id', type=int)
    sql = """
        SELECT bs.*, i.name AS product_name, i.sku,
               b.name AS branch_name, b.code AS branch_code
        FROM inventory_branch_stock bs
        JOIN inventory i ON i.id=bs.inventory_id
        JOIN organization_branches b ON b.id=bs.branch_id
        WHERE bs.organization_id=%s
    """
    params = [org_id]
    if inventory_id:
        sql += " AND bs.inventory_id=%s"
        params.append(inventory_id)
    if branch_id:
        sql += " AND bs.branch_id=%s"
        params.append(branch_id)
    sql += " ORDER BY b.is_primary DESC, b.name, i.name"
    items = query(sql, params)
    return jsonify({'items': items or [], 'total': len(items or [])})


@inventory_bp.route('/transfers', methods=['GET'])
@token_required
@tenant_required
def list_transfers(current_user):
    org_id = organization_id(current_user)
    status = request.args.get('status')
    sql = """
        SELECT t.*, i.name AS product_name, i.sku,
               fb.name AS from_branch_name, tb.name AS to_branch_name,
               u.username AS requested_by_name
        FROM stock_transfers t
        JOIN inventory i ON i.id=t.inventory_id
        JOIN organization_branches fb ON fb.id=t.from_branch_id
        JOIN organization_branches tb ON tb.id=t.to_branch_id
        LEFT JOIN users u ON u.id=t.requested_by
        WHERE t.organization_id=%s
    """
    params = [org_id]
    if status:
        sql += " AND t.status=%s"
        params.append(status)
    sql += " ORDER BY t.created_at DESC"
    items = query(sql, params)
    return jsonify({'items': items or [], 'total': len(items or [])})


@inventory_bp.route('/transfers', methods=['POST'])
@role_required('admin', 'staff')
@tenant_required
def create_transfer(current_user):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    org_id = organization_id(current_user)
    inventory_id = data.get('inventory_id')
    from_branch_id = data.get('from_branch_id')
    to_branch_id = data.get('to_branch_id')
    quantity = float(data.get('quantity') or 0)

    if not inventory_id or not from_branch_id or not to_branch_id:
        return jsonify({'error': 'Product and both branches are required'}), 400
    if from_branch_id == to_branch_id:
        return jsonify({'error': 'Source and destination branches must differ'}), 400
    if quantity <= 0:
        return jsonify({'error': 'Transfer quantity must be greater than zero'}), 400

    product = query(
        "SELECT id FROM inventory WHERE id=%s AND organization_id=%s",
        (inventory_id, org_id),
        fetchone=True,
    )
    if not product:
        return jsonify({'error': 'Product not found'}), 404

    branches = query(
        "SELECT id FROM organization_branches "
        "WHERE organization_id=%s AND is_active=1 AND id IN (%s,%s)",
        (org_id, from_branch_id, to_branch_id),
    )
    if len(branches or []) != 2:
        return jsonify({'error': 'Invalid source or destination branch'}), 400

    source = query(
        "SELECT stock_quantity FROM inventory_branch_stock "
        "WHERE organization_id=%s AND inventory_id=%s AND branch_id=%s",
        (org_id, inventory_id, from_branch_id),
        fetchone=True,
    )
    if not source or float(source['stock_quantity'] or 0) < quantity:
        available = float(source['stock_quantity'] or 0) if source else 0
        return jsonify({
            'error': f'Insufficient stock in source branch ({available:.2f} available)',
        }), 400

    transfer_id = query(
        "INSERT INTO stock_transfers "
        "(organization_id, transfer_number, inventory_id, from_branch_id, "
        "to_branch_id, quantity, status, notes, requested_by) "
        "VALUES (%s,%s,%s,%s,%s,%s,'in_transit',%s,%s)",
        (
            org_id,
            _next_transfer_number(org_id),
            inventory_id,
            from_branch_id,
            to_branch_id,
            quantity,
            data.get('notes'),
            current_user['id'],
        ),
        commit=True,
    )

    query(
        "UPDATE inventory_branch_stock SET stock_quantity=stock_quantity-%s "
        "WHERE organization_id=%s AND inventory_id=%s AND branch_id=%s",
        (quantity, org_id, inventory_id, from_branch_id),
        commit=True,
    )
    query(
        "INSERT INTO inventory_branch_stock "
        "(organization_id, inventory_id, branch_id, stock_quantity, reorder_point) "
        "VALUES (%s,%s,%s,%s,0) "
        "ON DUPLICATE KEY UPDATE stock_quantity=stock_quantity+VALUES(stock_quantity)",
        (org_id, inventory_id, to_branch_id, quantity),
        commit=True,
    )
    query(
        "UPDATE stock_transfers SET status='completed', completed_by=%s, completed_at=NOW() "
        "WHERE id=%s AND organization_id=%s",
        (current_user['id'], transfer_id, org_id),
        commit=True,
    )

    total_stock = query(
        "SELECT COALESCE(SUM(stock_quantity),0) AS total "
        "FROM inventory_branch_stock "
        "WHERE organization_id=%s AND inventory_id=%s",
        (org_id, inventory_id),
        fetchone=True,
    )
    query(
        "UPDATE inventory SET stock_quantity=%s "
        "WHERE id=%s AND organization_id=%s",
        (float(total_stock['total'] or 0), inventory_id, org_id),
        commit=True,
    )

    return jsonify({'message': 'Stock transfer completed', 'id': transfer_id}), 201


@inventory_bp.route('/adjustments', methods=['GET'])
@token_required
@tenant_required
def list_adjustments(current_user):
    org_id = organization_id(current_user)
    inventory_id = request.args.get('inventory_id', type=int)
    sql = """
        SELECT sa.*, i.name AS product_name, i.sku,
               b.name AS branch_name, u.username AS adjusted_by_name
        FROM stock_adjustments sa
        JOIN inventory i ON i.id=sa.inventory_id
        LEFT JOIN organization_branches b ON b.id=sa.branch_id
        LEFT JOIN users u ON u.id=sa.adjusted_by
        WHERE sa.organization_id=%s
    """
    params = [org_id]
    if inventory_id:
        sql += " AND sa.inventory_id=%s"
        params.append(inventory_id)
    sql += " ORDER BY sa.created_at DESC LIMIT 100"
    items = query(sql, params)
    return jsonify({'items': items or [], 'total': len(items or [])})


@inventory_bp.route('/adjustments', methods=['POST'])
@role_required('admin', 'staff')
@tenant_required
def create_adjustment(current_user):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    org_id = organization_id(current_user)
    inventory_id = data.get('inventory_id')
    branch_id = data.get('branch_id')
    adjustment_type = str(data.get('adjustment_type') or 'count_correction').strip().lower()
    quantity_change = float(data.get('quantity_change') or 0)
    reason = str(data.get('reason') or '').strip()

    allowed_types = {
        'count_correction',
        'damage',
        'loss',
        'found',
        'expired',
        'opening_balance',
    }
    if adjustment_type not in allowed_types:
        return jsonify({'error': 'Invalid adjustment type'}), 400
    if not inventory_id:
        return jsonify({'error': 'Product is required'}), 400
    if quantity_change == 0:
        return jsonify({'error': 'Quantity change cannot be zero'}), 400
    if not reason:
        return jsonify({'error': 'Adjustment reason is required'}), 400

    product = query(
        "SELECT id, stock_quantity FROM inventory "
        "WHERE id=%s AND organization_id=%s",
        (inventory_id, org_id),
        fetchone=True,
    )
    if not product:
        return jsonify({'error': 'Product not found'}), 404

    if branch_id:
        branch = query(
            "SELECT id FROM organization_branches "
            "WHERE id=%s AND organization_id=%s AND is_active=1",
            (branch_id, org_id),
            fetchone=True,
        )
        if not branch:
            return jsonify({'error': 'Invalid branch'}), 400

        balance = query(
            "SELECT stock_quantity FROM inventory_branch_stock "
            "WHERE organization_id=%s AND inventory_id=%s AND branch_id=%s",
            (org_id, inventory_id, branch_id),
            fetchone=True,
        )
        previous_quantity = float(balance['stock_quantity'] or 0) if balance else 0
        resulting_quantity = previous_quantity + quantity_change
        if resulting_quantity < 0:
            return jsonify({'error': 'Adjustment would create negative branch stock'}), 400

        query(
            "INSERT INTO inventory_branch_stock "
            "(organization_id, inventory_id, branch_id, stock_quantity, reorder_point) "
            "VALUES (%s,%s,%s,%s,0) "
            "ON DUPLICATE KEY UPDATE stock_quantity=%s",
            (org_id, inventory_id, branch_id, resulting_quantity, resulting_quantity),
            commit=True,
        )
    else:
        previous_quantity = float(product['stock_quantity'] or 0)
        resulting_quantity = previous_quantity + quantity_change
        if resulting_quantity < 0:
            return jsonify({'error': 'Adjustment would create negative stock'}), 400

    adjustment_id = query(
        "INSERT INTO stock_adjustments "
        "(organization_id, adjustment_number, inventory_id, branch_id, "
        "adjustment_type, quantity_change, previous_quantity, resulting_quantity, "
        "reason, reference, adjusted_by) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)",
        (
            org_id,
            _next_adjustment_number(org_id),
            inventory_id,
            branch_id,
            adjustment_type,
            quantity_change,
            previous_quantity,
            resulting_quantity,
            reason,
            data.get('reference'),
            current_user['id'],
        ),
        commit=True,
    )

    if branch_id:
        total_stock = query(
            "SELECT COALESCE(SUM(stock_quantity),0) AS total "
            "FROM inventory_branch_stock "
            "WHERE organization_id=%s AND inventory_id=%s",
            (org_id, inventory_id),
            fetchone=True,
        )
        query(
            "UPDATE inventory SET stock_quantity=%s "
            "WHERE id=%s AND organization_id=%s",
            (float(total_stock['total'] or 0), inventory_id, org_id),
            commit=True,
        )
    else:
        query(
            "UPDATE inventory SET stock_quantity=%s "
            "WHERE id=%s AND organization_id=%s",
            (resulting_quantity, inventory_id, org_id),
            commit=True,
        )

    return jsonify({
        'message': 'Stock adjustment recorded',
        'id': adjustment_id,
        'previous_quantity': previous_quantity,
        'resulting_quantity': resulting_quantity,
    }), 201