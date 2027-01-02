# routes/orders.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required
from tenant import organization_id, tenant_required

orders_bp = Blueprint('orders', __name__)


def send_order_notification(order_id, customer_name, product_name, quantity, total_amount, status, user_id, order_type, org_id):
    """Send notification when an order is created or updated"""
    
    if status == 'pending':
        title = f"New {order_type} #{order_id} from {customer_name}"
        message = f"New order for {quantity} x {product_name} (Total: ${total_amount:.2f})"
        # Send to Admin and Staff
        admin_staff_users = query("""
            SELECT id FROM users WHERE role IN ('admin', 'staff') AND organization_id=%s
        """, (org_id,), fetchall=True)
        
        for user in admin_staff_users:
            query("""
                INSERT INTO notifications (organization_id, user_id, title, message, type, order_id, is_read, created_at)
                VALUES (%s, %s, %s, %s, 'order', %s, 0, NOW())
            """, (org_id, user['id'], title, message, order_id), commit=True)
        
        # Send to customer
        query("""
            INSERT INTO notifications (organization_id, user_id, title, message, type, order_id, is_read, created_at)
            VALUES (%s, %s, %s, %s, 'order', %s, 0, NOW())
        """, (org_id, user_id, f"{order_type} #{order_id} Confirmed", f"Your order for {product_name} has been placed successfully. Total: ${total_amount:.2f}", order_id), commit=True)
    
    else:
        # Status update notification
        title = f"{order_type} #{order_id} Status Updated to {status.capitalize()}"
        message = f"Your order for {product_name} is now {status}"
        
        # Send to customer
        query("""
            INSERT INTO notifications (organization_id, user_id, title, message, type, order_id, is_read, created_at)
            VALUES (%s, %s, %s, %s, 'order', %s, 0, NOW())
        """, (org_id, user_id, title, message, order_id), commit=True)


@orders_bp.route('/', methods=['GET'])
@token_required
@tenant_required
def get_all(current_user):
    org_id = organization_id(current_user)
    status = request.args.get('status')
    user_role = current_user['role'].lower()
    user_id = current_user['id']
    
    sql = "SELECT * FROM v_order_summary WHERE organization_id=%s"
    params = [org_id]
    
    # Filter based on role
    if user_role == 'customer':
        sql = "SELECT * FROM v_order_summary WHERE created_by = %s"
        params.append(user_id)
    elif user_role == 'supplier':
        sql = "SELECT * FROM v_order_summary WHERE supplier_id = %s"
        params.append(user_id)
    
    if status:
        sql += " AND status=%s" if params else " WHERE status=%s"
        params.append(status)
    
    sql += " ORDER BY created_at DESC"
    items = query(sql, params)
    return jsonify({'items': items, 'total': len(items)})


@orders_bp.route('/<int:id>', methods=['GET'])
@token_required
@tenant_required
def get_one(current_user, id):
    org_id = organization_id(current_user)
    user_role = current_user['role'].lower()
    user_id = current_user['id']
    
    item = query("SELECT * FROM v_order_summary WHERE id=%s AND organization_id=%s",
                 (id, org_id), fetchone=True)
    if not item:
        return jsonify({'error': 'Not found'}), 404
    
    # Check permission
    if user_role == 'customer' and item.get('created_by') != user_id:
        return jsonify({'error': 'Unauthorized'}), 403
    if user_role == 'supplier' and item.get('supplier_id') != user_id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    return jsonify(item)


@orders_bp.route('/', methods=['POST'])
@token_required
@tenant_required
def create(current_user):
    d = request.json
    org_id = organization_id(current_user)
    user_id = current_user['id']
    customer_name = current_user['username']
    
    if not d.get('customer_name'):
        return jsonify({'error': 'customer_name required'}), 400
    
    # Get product details for notification
    product_id = d.get('product_id')
    quantity = d.get('quantity', 1)
    unit_price = d.get('unit_price', 0)
    total_amount = quantity * unit_price
    
    if product_id:
        product = query("SELECT name FROM inventory WHERE id=%s AND organization_id=%s",
                        (product_id, org_id), fetchone=True)
        product_name = product['name'] if product else 'Product'
    else:
        product_name = 'Product'
    
    order_type = d.get('order_type', 'Sales Order')
    
    order_id = query("""
        INSERT INTO orders
        (organization_id, order_type, customer_name, customer_email, customer_phone,
         customer_address, product_id, quantity, unit_price, discount,
         payment_method, payment_status, status, notes, delivery_date, created_by)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        org_id, order_type, d['customer_name'],
        d.get('customer_email', ''), d.get('customer_phone', ''),
        d.get('customer_address', ''), product_id,
        quantity, unit_price, d.get('discount', 0),
        d.get('payment_method', 'Cash'), d.get('payment_status', 'Pending'),
        d.get('status', 'Pending'), d.get('notes', ''),
        d.get('delivery_date'), user_id
    ), commit=True)
    
    # Send notification
    send_order_notification(
        order_id=order_id,
        customer_name=customer_name,
        product_name=product_name,
        quantity=quantity,
        total_amount=total_amount,
        status='pending',
        user_id=user_id,
        order_type=order_type,
        org_id=org_id
    )
    
    return jsonify({'message': 'Order created', 'id': order_id}), 201


@orders_bp.route('/<int:id>', methods=['PUT'])
@token_required
@tenant_required
def update(current_user, id):
    d = request.json
    org_id = organization_id(current_user)
    user_role = current_user['role'].lower()
    user_id = current_user['id']
    
    # Get order details before update
    order = query("SELECT * FROM v_order_summary WHERE id=%s AND organization_id=%s",
                  (id, org_id), fetchone=True)
    if not order:
        return jsonify({'error': 'Order not found'}), 404
    
    old_status = order.get('status')
    new_status = d.get('status')
    
    query("""
        UPDATE orders SET status=%s, payment_status=%s, notes=%s, delivery_date=%s
        WHERE id=%s AND organization_id=%s
    """, (d.get('status'), d.get('payment_status'), d.get('notes'), d.get('delivery_date'), id, org_id), commit=True)
    
    # Send notification if status changed
    if new_status and new_status != old_status:
        send_order_notification(
            order_id=id,
            customer_name=order.get('customer_name', 'Customer'),
            product_name=order.get('product_name', 'Product'),
            quantity=order.get('quantity', 1),
            total_amount=order.get('total_amount', 0),
            status=new_status,
            user_id=order.get('created_by'),
            order_type=order.get('order_type', 'Order'),
            org_id=org_id
        )
    
    return jsonify({'message': 'Updated'})


@orders_bp.route('/<int:id>/status', methods=['PUT'])
@token_required
@tenant_required
def update_status(current_user, id):
    """Update only order status (for suppliers and staff)"""
    d = request.json
    org_id = organization_id(current_user)
    new_status = d.get('status')
    user_role = current_user['role'].lower()
    
    if not new_status:
        return jsonify({'error': 'Status required'}), 400
    
    # Get order details
    order = query("SELECT * FROM v_order_summary WHERE id=%s AND organization_id=%s",
                  (id, org_id), fetchone=True)
    if not order:
        return jsonify({'error': 'Order not found'}), 404
    
    old_status = order.get('status')
    
    # Check permission
    if user_role == 'supplier' and order.get('supplier_id') != current_user['id']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    query("UPDATE orders SET status=%s WHERE id=%s AND organization_id=%s",
          (new_status, id, org_id), commit=True)
    
    # Send notification if status changed
    if new_status != old_status:
        send_order_notification(
            order_id=id,
            customer_name=order.get('customer_name', 'Customer'),
            product_name=order.get('product_name', 'Product'),
            quantity=order.get('quantity', 1),
            total_amount=order.get('total_amount', 0),
            status=new_status,
            user_id=order.get('created_by'),
            order_type=order.get('order_type', 'Order'),
            org_id=org_id
        )
    
    return jsonify({'message': f'Status updated to {new_status}'}), 200


def _next_order_return_number(org_id):
    row = query(
        "SELECT return_number FROM order_returns "
        "WHERE organization_id=%s ORDER BY id DESC LIMIT 1",
        (org_id,),
        fetchone=True,
    )
    if not row:
        return 'RET-000001'
    try:
        number = int(str(row['return_number']).split('-')[-1]) + 1
    except (TypeError, ValueError):
        number = 1
    return f"RET-{number:06d}"


@orders_bp.route('/returns', methods=['GET'])
@token_required
@tenant_required
def list_order_returns(current_user):
    org_id = organization_id(current_user)
    status = request.args.get('status')
    sql = """
        SELECT r.*, i.name AS product_name, b.name AS branch_name,
               u.username AS created_by_name
        FROM order_returns r
        LEFT JOIN inventory i ON i.id=r.product_id
        LEFT JOIN organization_branches b ON b.id=r.branch_id
        LEFT JOIN users u ON u.id=r.created_by
        WHERE r.organization_id=%s
    """
    params = [org_id]
    if status:
        sql += " AND r.status=%s"
        params.append(status)
    sql += " ORDER BY r.created_at DESC"
    items = query(sql, params)
    return jsonify({'items': items or [], 'total': len(items or [])})


@orders_bp.route('/<int:id>/returns', methods=['POST'])
@token_required
@tenant_required
def create_order_return(current_user, id):
    org_id = organization_id(current_user)
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff', 'customer'):
        return jsonify({'error': 'Insufficient permissions'}), 403

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    order = query(
        "SELECT * FROM orders WHERE id=%s AND organization_id=%s",
        (id, org_id),
        fetchone=True,
    )
    if not order:
        return jsonify({'error': 'Order not found'}), 404
    if role == 'customer' and order.get('created_by') != current_user['id']:
        return jsonify({'error': 'Unauthorized'}), 403

    quantity = float(data.get('quantity') or order.get('quantity') or 0)
    reason = str(data.get('reason') or '').strip()
    return_type = str(data.get('return_type') or 'return').lower()
    if quantity <= 0:
        return jsonify({'error': 'Return quantity must be greater than zero'}), 400
    if quantity > float(order.get('quantity') or 0):
        return jsonify({'error': 'Return quantity exceeds ordered quantity'}), 400
    if not reason:
        return jsonify({'error': 'Return reason is required'}), 400
    if return_type not in ('return', 'rto'):
        return jsonify({'error': 'Invalid return type'}), 400

    unit_price = float(order.get('unit_price') or 0)
    refund_amount = round(quantity * unit_price, 2)
    return_id = query(
        "INSERT INTO order_returns "
        "(organization_id, order_id, sale_id, product_id, branch_id, "
        "return_number, return_type, quantity, refund_amount, reason, status, "
        "inspection_status, restock_quantity, created_by) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'requested','pending',0,%s)",
        (
            org_id,
            id,
            data.get('sale_id'),
            order.get('product_id'),
            data.get('branch_id'),
            _next_order_return_number(org_id),
            return_type,
            quantity,
            refund_amount,
            reason,
            current_user['id'],
        ),
        commit=True,
    )
    query(
        "UPDATE orders SET status=%s WHERE id=%s AND organization_id=%s",
        ('Return Requested' if return_type == 'return' else 'RTO', id, org_id),
        commit=True,
    )
    return jsonify({
        'message': 'Order return/RTO requested',
        'id': return_id,
        'refund_amount': refund_amount,
    }), 201


@orders_bp.route('/returns/<int:return_id>/receive', methods=['POST'])
@token_required
@tenant_required
def receive_order_return(current_user, return_id):
    org_id = organization_id(current_user)
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can receive returns'}), 403

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    return_row = query(
        "SELECT * FROM order_returns "
        "WHERE id=%s AND organization_id=%s",
        (return_id, org_id),
        fetchone=True,
    )
    if not return_row:
        return jsonify({'error': 'Order return not found'}), 404
    if return_row['status'] not in ('requested', 'approved'):
        return jsonify({'error': 'Return cannot be received in its current status'}), 400

    inspection_status = str(data.get('inspection_status') or 'accepted').lower()
    if inspection_status not in ('accepted', 'damaged', 'missing'):
        return jsonify({'error': 'Invalid inspection status'}), 400

    quantity = float(return_row['quantity'] or 0)
    restock_quantity = quantity if inspection_status == 'accepted' else 0
    branch_id = return_row.get('branch_id')
    product_id = return_row.get('product_id')

    if restock_quantity > 0 and product_id:
        if branch_id:
            query(
                "INSERT INTO inventory_branch_stock "
                "(organization_id, inventory_id, branch_id, stock_quantity, reorder_point) "
                "VALUES (%s,%s,%s,%s,0) "
                "ON DUPLICATE KEY UPDATE stock_quantity=stock_quantity+VALUES(stock_quantity)",
                (org_id, product_id, branch_id, restock_quantity),
                commit=True,
            )
            total_stock = query(
                "SELECT COALESCE(SUM(stock_quantity),0) AS total "
                "FROM inventory_branch_stock "
                "WHERE organization_id=%s AND inventory_id=%s",
                (org_id, product_id),
                fetchone=True,
            )
            query(
                "UPDATE inventory SET stock_quantity=%s "
                "WHERE id=%s AND organization_id=%s",
                (float(total_stock['total'] or 0), product_id, org_id),
                commit=True,
            )
        else:
            query(
                "UPDATE inventory SET stock_quantity=stock_quantity+%s "
                "WHERE id=%s AND organization_id=%s",
                (restock_quantity, product_id, org_id),
                commit=True,
            )

    query(
        "UPDATE order_returns SET status='received', inspection_status=%s, "
        "restock_quantity=%s, received_by=%s "
        "WHERE id=%s AND organization_id=%s",
        (
            inspection_status,
            restock_quantity,
            current_user['id'],
            return_id,
            org_id,
        ),
        commit=True,
    )
    if return_row.get('order_id'):
        query(
            "UPDATE orders SET status=%s "
            "WHERE id=%s AND organization_id=%s",
            (
                'Returned' if restock_quantity > 0 else 'RTO Inspection',
                return_row['order_id'],
                org_id,
            ),
            commit=True,
        )
    return jsonify({
        'message': 'Order return received',
        'inspection_status': inspection_status,
        'restock_quantity': restock_quantity,
    })


@orders_bp.route('/<int:id>', methods=['DELETE'])
@token_required
def delete(current_user, id):
    user_role = current_user['role'].lower()
    
    if user_role != 'admin':
        return jsonify({'error': 'Only admin can delete orders'}), 403
    
    query("DELETE FROM orders WHERE id=%s", (id,), commit=True)
    return jsonify({'message': 'Deleted'})


@orders_bp.route('/stats', methods=['GET'])
@token_required
def get_stats(current_user):
    """Get order statistics"""
    user_role = current_user['role'].lower()
    user_id = current_user['id']
    
    if user_role == 'admin':
        stats = query("""
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) as confirmed,
                SUM(CASE WHEN status = 'Shipped' THEN 1 ELSE 0 END) as shipped,
                SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) as delivered,
                SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled,
                COALESCE(SUM(total_amount), 0) as total_revenue
            FROM orders
        """, fetchone=True)
    elif user_role == 'supplier':
        stats = query("""
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) as confirmed,
                SUM(CASE WHEN status = 'Shipped' THEN 1 ELSE 0 END) as shipped,
                SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) as delivered,
                SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled,
                COALESCE(SUM(total_amount), 0) as total_revenue
            FROM orders o
            JOIN inventory i ON o.product_id = i.id
            WHERE i.supplier_id = %s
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
                COALESCE(SUM(total_amount), 0) as total_spent
            FROM orders
            WHERE created_by = %s
        """, (user_id,), fetchone=True)
    
    return jsonify(stats), 200


@orders_bp.route('/my', methods=['GET'])
@token_required
def my_orders(current_user):
    """Get current user's own orders"""
    user_id = current_user['id']
    
    orders = query("""
        SELECT o.*, i.name as product_name
        FROM orders o
        LEFT JOIN inventory i ON o.product_id = i.id
        WHERE o.created_by = %s
        ORDER BY o.created_at DESC
    """, (user_id,))
    
    return jsonify({'orders': orders or []}), 200