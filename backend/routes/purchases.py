# routes/purchases.py
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

purchases_bp = Blueprint('purchases', __name__)


def send_purchase_order_notifications(purchase_id, customer_name, product_name, quantity, total_cost, supplier_id, product_id):
    """Send notifications to Admin, Staff, and Supplier when a purchase order is created"""
    
    # Notification for Admin and Staff
    admin_staff_title = f"📦 New Purchase Order from {customer_name}"
    admin_staff_message = f"{customer_name} has placed a purchase order for {quantity} x {product_name} (Total: ${total_cost:.2f})"
    
    # Get all Admin and Staff users
    admin_staff_users = query("""
        SELECT id FROM users WHERE role IN ('admin', 'staff')
    """, fetchall=True)
    
    for user in admin_staff_users:
        query("""
            INSERT INTO notifications (user_id, title, message, type, purchase_id, product_id, is_read, created_at)
            VALUES (%s, %s, %s, 'purchase_order', %s, %s, 0, NOW())
        """, (user['id'], admin_staff_title, admin_staff_message, purchase_id, product_id), commit=True)
    
    # Notification for Supplier
    if supplier_id:
        supplier_title = f"📦 New Purchase Order for {product_name}"
        supplier_message = f"Customer {customer_name} has ordered {quantity} units of {product_name}. Total: ${total_cost:.2f}"
        query("""
            INSERT INTO notifications (user_id, title, message, type, purchase_id, product_id, is_read, created_at)
            VALUES (%s, %s, %s, 'purchase_order', %s, %s, 0, NOW())
        """, (supplier_id, supplier_title, supplier_message, purchase_id, product_id), commit=True)
    
    return len(admin_staff_users) + (1 if supplier_id else 0)


def send_status_update_notification(purchase_id, customer_id, product_name, new_status):
    """Send notification to customer when purchase order status is updated"""
    status_title = f"📦 Purchase Order #{purchase_id} Status Updated"
    status_message = f"Your purchase order for {product_name} is now {new_status}"
    
    query("""
        INSERT INTO notifications (user_id, title, message, type, purchase_id, is_read, created_at)
        VALUES (%s, %s, %s, 'purchase_order', %s, 0, NOW())
    """, (customer_id, status_title, status_message, purchase_id), commit=True)


@purchases_bp.route('/', methods=['GET'])
@token_required
def get_all(current_user):
    """Get all purchase orders"""
    user_role = current_user['role'].lower()
    user_id = current_user['id']
    
    sql = """
        SELECT p.*, i.name AS product_name, i.category, s.name AS supplier_name
        FROM purchases p
        LEFT JOIN inventory i ON p.product_id = i.id
        LEFT JOIN suppliers s ON p.supplier_id = s.id
    """
    params = []
    
    # Filter based on role
    if user_role == 'customer':
        sql += " WHERE p.created_by = %s"
        params.append(user_id)
    elif user_role == 'supplier':
        sql += " WHERE p.supplier_id = %s"
        params.append(user_id)
    
    status = request.args.get('status')
    if status:
        sql += " AND p.status = %s" if params else " WHERE p.status = %s"
        params.append(status)
    
    sql += " ORDER BY p.order_date DESC"
    items = query(sql, params)
    return jsonify({'items': items, 'total': len(items)})


@purchases_bp.route('/<int:id>', methods=['GET'])
@token_required
def get_one(current_user, id):
    """Get a single purchase order by ID"""
    item = query("""
        SELECT p.*, i.name AS product_name, s.name AS supplier_name, u.username AS customer_name
        FROM purchases p
        LEFT JOIN inventory i ON p.product_id = i.id
        LEFT JOIN suppliers s ON p.supplier_id = s.id
        LEFT JOIN users u ON p.created_by = u.id
        WHERE p.id = %s
    """, (id,), fetchone=True)
    if not item:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(item)


@purchases_bp.route('/', methods=['POST'])
@token_required
def create(current_user):
    """Create a new purchase order"""
    d = request.json
    
    if not d.get('product_id') or not d.get('quantity'):
        return jsonify({'error': 'product_id and quantity required'}), 400
    
    # Get product details for notification
    product = query("""
        SELECT id, name, supplier_id, cost FROM inventory WHERE id = %s AND is_active = 1
    """, (d['product_id'],), fetchone=True)
    
    if not product:
        return jsonify({'error': 'Product not found'}), 404
    
    unit_cost = float(d.get('unit_cost', product['cost'] if product else 0))
    quantity = int(d['quantity'])
    total_cost = unit_cost * quantity
    customer_name = current_user['username']
    customer_id = current_user['id']
    
    # Create purchase order
    purchase_id = query("""
        INSERT INTO purchases
        (product_id, supplier_id, quantity, unit_cost, total_cost,
         status, expected_delivery, created_by, notes)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
    """, (
        d['product_id'], 
        d.get('supplier_id', product['supplier_id'] if product else None), 
        quantity, 
        unit_cost, 
        total_cost,
        d.get('status', 'Pending'), 
        d.get('expected_delivery'),
        customer_id, 
        d.get('notes', '')
    ), commit=True)
    
    # Send notifications to Admin, Staff, and Supplier
    send_purchase_order_notifications(
        purchase_id=purchase_id,
        customer_name=customer_name,
        product_name=product['name'],
        quantity=quantity,
        total_cost=total_cost,
        supplier_id=product['supplier_id'],
        product_id=product['id']
    )
    
    return jsonify({'message': 'Purchase order created', 'id': purchase_id}), 201


@purchases_bp.route('/<int:id>', methods=['PUT'])
@token_required
def update(current_user, id):
    """Update a purchase order (status, delivery dates, notes)"""
    d = request.json
    user_role = current_user['role'].lower()
    
    # Get current purchase details
    purchase = query("""
        SELECT p.*, i.name AS product_name, u.username AS customer_name, p.created_by
        FROM purchases p
        LEFT JOIN inventory i ON p.product_id = i.id
        LEFT JOIN users u ON p.created_by = u.id
        WHERE p.id = %s
    """, (id,), fetchone=True)
    
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404
    
    # Role-based update restrictions
    if user_role == 'supplier':
        # Supplier can only update status
        if not d.get('status'):
            return jsonify({'error': 'Supplier can only update status'}), 403
        query("""
            UPDATE purchases SET status = %s WHERE id = %s
        """, (d.get('status'), id), commit=True)
        
        # Notify customer about status change
        if purchase.get('created_by') and d.get('status') != purchase.get('status'):
            send_status_update_notification(
                purchase_id=id,
                customer_id=purchase['created_by'],
                product_name=purchase['product_name'],
                new_status=d.get('status')
            )
    
    elif user_role == 'admin' or user_role == 'staff':
        # Admin/Staff can update all fields
        query("""
            UPDATE purchases SET
            status = %s, expected_delivery = %s, actual_delivery = %s, notes = %s
            WHERE id = %s
        """, (
            d.get('status', purchase.get('status')), 
            d.get('expected_delivery', purchase.get('expected_delivery')),
            d.get('actual_delivery', purchase.get('actual_delivery')), 
            d.get('notes', purchase.get('notes')), 
            id
        ), commit=True)
        
        # Notify customer if status changed
        if d.get('status') and d.get('status') != purchase.get('status'):
            send_status_update_notification(
                purchase_id=id,
                customer_id=purchase['created_by'],
                product_name=purchase['product_name'],
                new_status=d.get('status')
            )
    
    else:
        return jsonify({'error': 'Unauthorized to update purchase orders'}), 403
    
    return jsonify({'message': 'Purchase order updated'})


@purchases_bp.route('/<int:id>/status', methods=['PUT'])
@token_required
def update_status(current_user, id):
    """Update only the status of a purchase order (for suppliers)"""
    d = request.json
    new_status = d.get('status')
    
    if not new_status:
        return jsonify({'error': 'Status required'}), 400
    
    # Get purchase details
    purchase = query("""
        SELECT p.*, i.name AS product_name, u.username AS customer_name, p.created_by
        FROM purchases p
        LEFT JOIN inventory i ON p.product_id = i.id
        LEFT JOIN users u ON p.created_by = u.id
        WHERE p.id = %s
    """, (id,), fetchone=True)
    
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404
    
    # Update status
    query("UPDATE purchases SET status = %s WHERE id = %s", (new_status, id), commit=True)
    
    # Notify customer
    if purchase.get('created_by'):
        send_status_update_notification(
            purchase_id=id,
            customer_id=purchase['created_by'],
            product_name=purchase['product_name'],
            new_status=new_status
        )
    
    return jsonify({'message': f'Status updated to {new_status}'}), 200


@purchases_bp.route('/<int:id>', methods=['DELETE'])
@token_required
def delete(current_user, id):
    """Delete a purchase order (Admin only)"""
    user_role = current_user['role'].lower()
    
    if user_role != 'admin':
        return jsonify({'error': 'Only admin can delete purchase orders'}), 403
    
    query("DELETE FROM purchases WHERE id = %s", (id,), commit=True)
    return jsonify({'message': 'Purchase order deleted'}), 200


@purchases_bp.route('/stats', methods=['GET'])
@token_required
def get_stats(current_user):
    """Get purchase order statistics"""
    user_role = current_user['role'].lower()
    user_id = current_user['id']
    
    if user_role == 'customer':
        stats = query("""
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) as confirmed,
                SUM(CASE WHEN status = 'Shipped' THEN 1 ELSE 0 END) as shipped,
                SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) as delivered,
                SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled,
                COALESCE(SUM(total_cost), 0) as total_spent
            FROM purchases
            WHERE created_by = %s
        """, (user_id,), fetchone=True)
    elif user_role == 'supplier':
        stats = query("""
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) as confirmed,
                SUM(CASE WHEN status = 'Shipped' THEN 1 ELSE 0 END) as shipped,
                SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) as delivered,
                SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled,
                COALESCE(SUM(total_cost), 0) as total_revenue
            FROM purchases
            WHERE supplier_id = %s
        """, (user_id,), fetchone=True)
    else:
        stats = query("""
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) as confirmed,
                SUM(CASE WHEN status = 'Shipped' THEN 1 ELSE 0 END) as shipped,
                SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) as delivered,
                SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled,
                COALESCE(SUM(total_cost), 0) as total_value
            FROM purchases
        """, fetchone=True)
    
    return jsonify(stats), 200