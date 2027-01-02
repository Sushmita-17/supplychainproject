# routes/purchases.py
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required
from tenant import organization_id, tenant_required

purchases_bp = Blueprint('purchases', __name__)


def send_purchase_order_notifications(purchase_id, customer_name, product_name, quantity, total_cost, supplier_id, product_id, org_id):
    """Send notifications to Admin, Staff, and Supplier when a purchase order is created"""
    
    # Notification for Admin and Staff
    admin_staff_title = f"New Purchase Order from {customer_name}"
    admin_staff_message = f"{customer_name} has placed a purchase order for {quantity} x {product_name} (Total: ${total_cost:.2f})"
    
    # Get all Admin and Staff users
    admin_staff_users = query("""
        SELECT id FROM users WHERE role IN ('admin', 'staff') AND organization_id=%s
    """, (org_id,), fetchall=True)
    
    for user in admin_staff_users:
        query("""
            INSERT INTO notifications (organization_id, user_id, title, message, type, purchase_id, product_id, is_read, created_at)
            VALUES (%s, %s, %s, %s, 'purchase_order', %s, %s, 0, NOW())
        """, (org_id, user['id'], admin_staff_title, admin_staff_message, purchase_id, product_id), commit=True)
    
    # Notification for Supplier
    if supplier_id:
        supplier_title = f"New Purchase Order for {product_name}"
        supplier_message = f"Customer {customer_name} has ordered {quantity} units of {product_name}. Total: ${total_cost:.2f}"
        query("""
            INSERT INTO notifications (organization_id, user_id, title, message, type, purchase_id, product_id, is_read, created_at)
            VALUES (%s, %s, %s, %s, 'purchase_order', %s, %s, 0, NOW())
        """, (org_id, supplier_id, supplier_title, supplier_message, purchase_id, product_id), commit=True)
    
    return len(admin_staff_users) + (1 if supplier_id else 0)


def send_status_update_notification(purchase_id, customer_id, product_name, new_status, org_id):
    """Send notification to customer when purchase order status is updated"""
    status_title = f"Purchase Order #{purchase_id} Status Updated"
    status_message = f"Your purchase order for {product_name} is now {new_status}"
    
    query("""
        INSERT INTO notifications (organization_id, user_id, title, message, type, purchase_id, is_read, created_at)
        VALUES (%s, %s, %s, %s, 'purchase_order', %s, 0, NOW())
    """, (org_id, customer_id, status_title, status_message, purchase_id), commit=True)


@purchases_bp.route('/', methods=['GET'])
@token_required
@tenant_required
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
    org_id = organization_id(current_user)
    sql += " WHERE p.organization_id = %s"
    params.append(org_id)
    
    # Filter based on role
    if user_role == 'customer':
        sql += " AND p.created_by = %s"
        params.append(user_id)
    elif user_role == 'supplier':
        sql += " AND p.supplier_id = %s"
        params.append(user_id)
    
    status = request.args.get('status')
    if status:
        sql += " AND p.status = %s"
        params.append(status)
    
    sql += " ORDER BY p.order_date DESC"
    items = query(sql, params)
    return jsonify({'items': items, 'total': len(items)})


@purchases_bp.route('/<int:id>', methods=['GET'])
@token_required
@tenant_required
def get_one(current_user, id):
    """Get a single purchase order by ID"""
    org_id = organization_id(current_user)
    item = query("""
        SELECT p.*, i.name AS product_name, s.name AS supplier_name, u.username AS customer_name
        FROM purchases p
        LEFT JOIN inventory i ON p.product_id = i.id
        LEFT JOIN suppliers s ON p.supplier_id = s.id
        LEFT JOIN users u ON p.created_by = u.id
        WHERE p.id = %s AND p.organization_id=%s
    """, (id, org_id), fetchone=True)
    if not item:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(item)


@purchases_bp.route('/', methods=['POST'])
@token_required
@tenant_required
def create(current_user):
    """Create a new purchase order"""
    d = request.json
    org_id = organization_id(current_user)
    
    if not d.get('product_id') or not d.get('quantity'):
        return jsonify({'error': 'product_id and quantity required'}), 400
    
    # Get product details for notification
    product = query("""
        SELECT id, name, supplier_id, cost FROM inventory
        WHERE id = %s AND organization_id=%s AND is_active = 1
    """, (d['product_id'], org_id), fetchone=True)
    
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
        (organization_id, product_id, supplier_id, quantity, unit_cost, total_cost,
         status, expected_delivery, created_by, notes)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """, (
        org_id,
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
        product_id=product['id'],
        org_id=org_id
    )
    
    return jsonify({'message': 'Purchase order created', 'id': purchase_id}), 201


@purchases_bp.route('/<int:id>', methods=['PUT'])
@token_required
@tenant_required
def update(current_user, id):
    """Update a purchase order (status, delivery dates, notes)"""
    d = request.json
    org_id = organization_id(current_user)
    user_role = current_user['role'].lower()
    
    # Get current purchase details
    purchase = query("""
        SELECT p.*, i.name AS product_name, u.username AS customer_name, p.created_by
        FROM purchases p
        LEFT JOIN inventory i ON p.product_id = i.id
        LEFT JOIN users u ON p.created_by = u.id
        WHERE p.id = %s AND p.organization_id=%s
    """, (id, org_id), fetchone=True)
    
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404
    
    # Role-based update restrictions
    if user_role == 'supplier':
        # Supplier can only update status
        if not d.get('status'):
            return jsonify({'error': 'Supplier can only update status'}), 403
        query("""
            UPDATE purchases SET status = %s WHERE id = %s AND organization_id=%s
        """, (d.get('status'), id, org_id), commit=True)
        
        # Notify customer about status change
        if purchase.get('created_by') and d.get('status') != purchase.get('status'):
            send_status_update_notification(
                purchase_id=id,
                customer_id=purchase['created_by'],
                product_name=purchase['product_name'],
                new_status=d.get('status'),
                org_id=org_id
            )
    
    elif user_role == 'admin' or user_role == 'staff':
        # Admin/Staff can update all fields
        query("""
            UPDATE purchases SET
            status = %s, expected_delivery = %s, actual_delivery = %s, notes = %s
            WHERE id = %s AND organization_id=%s
        """, (
            d.get('status', purchase.get('status')), 
            d.get('expected_delivery', purchase.get('expected_delivery')),
            d.get('actual_delivery', purchase.get('actual_delivery')), 
            d.get('notes', purchase.get('notes')), 
            id, org_id
        ), commit=True)
        
        # Notify customer if status changed
        if d.get('status') and d.get('status') != purchase.get('status'):
            send_status_update_notification(
                purchase_id=id,
                customer_id=purchase['created_by'],
                product_name=purchase['product_name'],
                new_status=d.get('status'),
                org_id=org_id
            )
    
    else:
        return jsonify({'error': 'Unauthorized to update purchase orders'}), 403
    
    return jsonify({'message': 'Purchase order updated'})


@purchases_bp.route('/<int:id>/status', methods=['PUT'])
@token_required
@tenant_required
def update_status(current_user, id):
    """Update only the status of a purchase order (for suppliers)"""
    d = request.json
    org_id = organization_id(current_user)
    new_status = d.get('status')
    
    if not new_status:
        return jsonify({'error': 'Status required'}), 400
    
    # Get purchase details
    purchase = query("""
        SELECT p.*, i.name AS product_name, u.username AS customer_name, p.created_by
        FROM purchases p
        LEFT JOIN inventory i ON p.product_id = i.id
        LEFT JOIN users u ON p.created_by = u.id
        WHERE p.id = %s AND p.organization_id=%s
    """, (id, org_id), fetchone=True)
    
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404
    
    # Update status
    query("UPDATE purchases SET status = %s WHERE id = %s AND organization_id=%s",
          (new_status, id, org_id), commit=True)
    
    # Notify customer
    if purchase.get('created_by'):
        send_status_update_notification(
            purchase_id=id,
            customer_id=purchase['created_by'],
            product_name=purchase['product_name'],
            new_status=new_status,
            org_id=org_id
        )
    
    return jsonify({'message': f'Status updated to {new_status}'}), 200


def _next_receipt_number(org_id):
    row = query(
        "SELECT receipt_number FROM purchase_receipts "
        "WHERE organization_id=%s ORDER BY id DESC LIMIT 1",
        (org_id,),
        fetchone=True,
    )
    if not row:
        return 'GRN-000001'
    try:
        number = int(str(row['receipt_number']).split('-')[-1]) + 1
    except (TypeError, ValueError):
        number = 1
    return f"GRN-{number:06d}"


@purchases_bp.route('/<int:id>/receipts', methods=['GET'])
@token_required
@tenant_required
def get_receipts(current_user, id):
    org_id = organization_id(current_user)
    purchase = query(
        "SELECT id FROM purchases WHERE id=%s AND organization_id=%s",
        (id, org_id),
        fetchone=True,
    )
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404

    receipts = query(
        "SELECT r.*, u.username AS received_by_name, b.name AS branch_name "
        "FROM purchase_receipts r "
        "LEFT JOIN users u ON u.id=r.received_by "
        "LEFT JOIN organization_branches b ON b.id=r.branch_id "
        "WHERE r.organization_id=%s AND r.purchase_id=%s "
        "AND r.status!='cancelled' ORDER BY r.received_at DESC",
        (org_id, id),
    )
    received_quantity = sum(
        float(row.get('received_quantity') or 0)
        for row in (receipts or [])
    )
    return jsonify({
        'items': receipts or [],
        'received_quantity': received_quantity,
    })


@purchases_bp.route('/<int:id>/receive', methods=['POST'])
@token_required
@tenant_required
def receive_purchase(current_user, id):
    org_id = organization_id(current_user)
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can receive goods'}), 403

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    quantity = float(data.get('quantity') or 0)
    if quantity <= 0:
        return jsonify({'error': 'Received quantity must be greater than zero'}), 400

    purchase = query(
        "SELECT p.*, i.name AS product_name "
        "FROM purchases p LEFT JOIN inventory i ON i.id=p.product_id "
        "WHERE p.id=%s AND p.organization_id=%s",
        (id, org_id),
        fetchone=True,
    )
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404
    if not purchase.get('product_id'):
        return jsonify({'error': 'Purchase order has no received product'}), 400

    receipts = query(
        "SELECT COALESCE(SUM(received_quantity),0) AS received "
        "FROM purchase_receipts "
        "WHERE organization_id=%s AND purchase_id=%s AND status!='cancelled'",
        (org_id, id),
        fetchone=True,
    )
    already_received = float(receipts['received']) if receipts else 0
    ordered_quantity = float(purchase['quantity'] or 0)
    remaining = ordered_quantity - already_received
    if quantity > remaining:
        return jsonify({
            'error': f'Received quantity exceeds remaining quantity ({remaining:.2f})',
        }), 400

    receipt_id = query(
        "INSERT INTO purchase_receipts "
        "(organization_id, purchase_id, receipt_number, branch_id, "
        "received_quantity, received_by, notes, status) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,'received')",
        (
            org_id,
            id,
            _next_receipt_number(org_id),
            data.get('branch_id'),
            quantity,
            current_user['id'],
            data.get('notes'),
        ),
        commit=True,
    )

    query(
        "UPDATE inventory SET stock_quantity=stock_quantity+%s "
        "WHERE id=%s AND organization_id=%s",
        (quantity, purchase['product_id'], org_id),
        commit=True,
    )

    total_received = already_received + quantity
    new_status = 'Delivered' if total_received >= ordered_quantity else 'Partially Received'
    query(
        "UPDATE purchases SET status=%s WHERE id=%s AND organization_id=%s",
        (new_status, id, org_id),
        commit=True,
    )

    return jsonify({
        'message': 'Goods received',
        'receipt_id': receipt_id,
        'received_quantity': quantity,
        'remaining_quantity': ordered_quantity - total_received,
        'purchase_status': new_status,
    }), 201


def _next_purchase_return_number(org_id):
    row = query(
        "SELECT return_number FROM purchase_returns "
        "WHERE organization_id=%s ORDER BY id DESC LIMIT 1",
        (org_id,),
        fetchone=True,
    )
    if not row:
        return 'PR-000001'
    try:
        number = int(str(row['return_number']).split('-')[-1]) + 1
    except (TypeError, ValueError):
        number = 1
    return f"PR-{number:06d}"


@purchases_bp.route('/<int:id>/returns', methods=['GET'])
@token_required
@tenant_required
def get_purchase_returns(current_user, id):
    org_id = organization_id(current_user)
    purchase = query(
        "SELECT id FROM purchases WHERE id=%s AND organization_id=%s",
        (id, org_id),
        fetchone=True,
    )
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404
    items = query(
        "SELECT pr.*, s.name AS supplier_name, i.name AS product_name, "
        "b.name AS branch_name, u.username AS created_by_name "
        "FROM purchase_returns pr "
        "LEFT JOIN suppliers s ON s.id=pr.supplier_id "
        "LEFT JOIN inventory i ON i.id=pr.product_id "
        "LEFT JOIN organization_branches b ON b.id=pr.branch_id "
        "LEFT JOIN users u ON u.id=pr.created_by "
        "WHERE pr.organization_id=%s AND pr.purchase_id=%s "
        "AND pr.status!='cancelled' ORDER BY pr.created_at DESC",
        (org_id, id),
    )
    return jsonify({'items': items or [], 'total': len(items or [])})


@purchases_bp.route('/<int:id>/returns', methods=['POST'])
@token_required
@tenant_required
def create_purchase_return(current_user, id):
    org_id = organization_id(current_user)
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can create purchase returns'}), 403

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    quantity = float(data.get('quantity') or 0)
    reason = str(data.get('reason') or '').strip()
    if quantity <= 0:
        return jsonify({'error': 'Return quantity must be greater than zero'}), 400
    if not reason:
        return jsonify({'error': 'Return reason is required'}), 400

    purchase = query(
        "SELECT p.*, i.name AS product_name "
        "FROM purchases p LEFT JOIN inventory i ON i.id=p.product_id "
        "WHERE p.id=%s AND p.organization_id=%s",
        (id, org_id),
        fetchone=True,
    )
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404
    if not purchase.get('product_id'):
        return jsonify({'error': 'Purchase order has no product'}), 400

    received = query(
        "SELECT COALESCE(SUM(received_quantity),0) AS received "
        "FROM purchase_receipts "
        "WHERE organization_id=%s AND purchase_id=%s AND status!='cancelled'",
        (org_id, id),
        fetchone=True,
    )
    already_received = float(received['received'] or 0) if received else 0

    returned = query(
        "SELECT COALESCE(SUM(quantity),0) AS returned "
        "FROM purchase_returns "
        "WHERE organization_id=%s AND purchase_id=%s AND status!='cancelled'",
        (org_id, id),
        fetchone=True,
    )
    already_returned = float(returned['returned'] or 0) if returned else 0
    remaining_returnable = already_received - already_returned
    if quantity > remaining_returnable:
        return jsonify({
            'error': f'Return quantity exceeds available quantity ({remaining_returnable:.2f})',
        }), 400

    unit_cost = float(purchase.get('unit_cost') or 0)
    return_amount = round(quantity * unit_cost, 2)
    return_id = query(
        "INSERT INTO purchase_returns "
        "(organization_id, purchase_id, product_id, supplier_id, branch_id, "
        "return_number, quantity, unit_cost, return_amount, reason, status, "
        "supplier_credit_status, created_by) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,'draft','pending',%s)",
        (
            org_id,
            id,
            purchase['product_id'],
            purchase.get('supplier_id'),
            data.get('branch_id'),
            _next_purchase_return_number(org_id),
            quantity,
            unit_cost,
            return_amount,
            reason,
            current_user['id'],
        ),
        commit=True,
    )
    return jsonify({
        'message': 'Purchase return created',
        'id': return_id,
        'return_amount': return_amount,
    }), 201


@purchases_bp.route('/returns/<int:return_id>/approve', methods=['POST'])
@token_required
@tenant_required
def approve_purchase_return(current_user, return_id):
    org_id = organization_id(current_user)
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can approve purchase returns'}), 403

    return_row = query(
        "SELECT * FROM purchase_returns "
        "WHERE id=%s AND organization_id=%s",
        (return_id, org_id),
        fetchone=True,
    )
    if not return_row:
        return jsonify({'error': 'Purchase return not found'}), 404
    if return_row['status'] != 'draft':
        return jsonify({'error': 'Purchase return is not in draft status'}), 400

    branch_id = return_row.get('branch_id')
    quantity = float(return_row['quantity'] or 0)
    if branch_id:
        balance = query(
            "SELECT stock_quantity FROM inventory_branch_stock "
            "WHERE organization_id=%s AND inventory_id=%s AND branch_id=%s",
            (org_id, return_row['product_id'], branch_id),
            fetchone=True,
        )
        available = float(balance['stock_quantity'] or 0) if balance else 0
        if available < quantity:
            return jsonify({
                'error': f'Insufficient branch stock to return ({available:.2f} available)',
            }), 400
        query(
            "UPDATE inventory_branch_stock SET stock_quantity=stock_quantity-%s "
            "WHERE organization_id=%s AND inventory_id=%s AND branch_id=%s",
            (quantity, org_id, return_row['product_id'], branch_id),
            commit=True,
        )
    else:
        product = query(
            "SELECT stock_quantity FROM inventory "
            "WHERE id=%s AND organization_id=%s",
            (return_row['product_id'], org_id),
            fetchone=True,
        )
        available = float(product['stock_quantity'] or 0) if product else 0
        if available < quantity:
            return jsonify({
                'error': f'Insufficient stock to return ({available:.2f} available)',
            }), 400
        query(
            "UPDATE inventory SET stock_quantity=stock_quantity-%s "
            "WHERE id=%s AND organization_id=%s",
            (quantity, return_row['product_id'], org_id),
            commit=True,
        )

    if branch_id:
        total_stock = query(
            "SELECT COALESCE(SUM(stock_quantity),0) AS total "
            "FROM inventory_branch_stock "
            "WHERE organization_id=%s AND inventory_id=%s",
            (org_id, return_row['product_id']),
            fetchone=True,
        )
        query(
            "UPDATE inventory SET stock_quantity=%s "
            "WHERE id=%s AND organization_id=%s",
            (float(total_stock['total'] or 0), return_row['product_id'], org_id),
            commit=True,
        )

    query(
        "UPDATE purchase_returns SET status='approved', supplier_credit_status='pending', "
        "approved_by=%s WHERE id=%s AND organization_id=%s",
        (current_user['id'], return_id, org_id),
        commit=True,
    )
    return jsonify({'message': 'Purchase return approved and stock reversed'})


@purchases_bp.route('/<int:id>/landed-cost', methods=['GET'])
@token_required
@tenant_required
def get_landed_costs(current_user, id):
    org_id = organization_id(current_user)
    purchase = query(
        "SELECT id, quantity, unit_cost, total_cost "
        "FROM purchases WHERE id=%s AND organization_id=%s",
        (id, org_id),
        fetchone=True,
    )
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404

    charges = query(
        "SELECT * FROM purchase_landed_costs "
        "WHERE organization_id=%s AND purchase_id=%s "
        "AND status!='cancelled' ORDER BY created_at DESC",
        (org_id, id),
    )
    total_charges = sum(float(row['amount'] or 0) for row in (charges or []))
    quantity = float(purchase['quantity'] or 0)
    allocated_per_unit = round(total_charges / quantity, 2) if quantity > 0 else 0
    return jsonify({
        'purchase': purchase,
        'charges': charges or [],
        'total_charges': total_charges,
        'allocated_per_unit': allocated_per_unit,
    })


@purchases_bp.route('/<int:id>/landed-cost', methods=['POST'])
@token_required
@tenant_required
def add_landed_cost(current_user, id):
    org_id = organization_id(current_user)
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can add landed costs'}), 403

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    purchase = query(
        "SELECT id, product_id, quantity, unit_cost "
        "FROM purchases WHERE id=%s AND organization_id=%s",
        (id, org_id),
        fetchone=True,
    )
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404

    charge_type = str(data.get('charge_type') or '').strip().lower()
    allowed_types = {'freight', 'customs', 'duty', 'insurance', 'transport', 'other'}
    if charge_type not in allowed_types:
        return jsonify({'error': 'Invalid landed-cost charge type'}), 400

    amount = float(data.get('amount') or 0)
    if amount <= 0:
        return jsonify({'error': 'Landed-cost amount must be greater than zero'}), 400

    charge_id = query(
        "INSERT INTO purchase_landed_costs "
        "(organization_id, purchase_id, charge_type, description, currency, amount, "
        "allocation_method, status, created_by) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,'draft',%s)",
        (
            org_id,
            id,
            charge_type,
            data.get('description'),
            data.get('currency', 'NPR'),
            amount,
            data.get('allocation_method', 'quantity'),
            current_user['id'],
        ),
        commit=True,
    )
    return jsonify({'message': 'Landed cost added', 'id': charge_id}), 201


@purchases_bp.route('/<int:id>/landed-cost/allocate', methods=['POST'])
@token_required
@tenant_required
def allocate_landed_cost(current_user, id):
    org_id = organization_id(current_user)
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can allocate landed costs'}), 403

    purchase = query(
        "SELECT id, product_id, quantity, unit_cost "
        "FROM purchases WHERE id=%s AND organization_id=%s",
        (id, org_id),
        fetchone=True,
    )
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404

    quantity = float(purchase['quantity'] or 0)
    if quantity <= 0:
        return jsonify({'error': 'Purchase quantity must be greater than zero'}), 400

    charges = query(
        "SELECT id, amount FROM purchase_landed_costs "
        "WHERE organization_id=%s AND purchase_id=%s "
        "AND status!='cancelled'",
        (org_id, id),
    )
    total_charges = sum(float(charge['amount'] or 0) for charge in (charges or []))
    allocated_per_unit = round(total_charges / quantity, 2)
    base_unit_cost = float(purchase['unit_cost'] or 0)
    landed_unit_cost = round(base_unit_cost + allocated_per_unit, 2)

    for charge in (charges or []):
        charge_amount = float(charge['amount'] or 0)
        query(
            "UPDATE purchase_landed_costs SET allocated_amount=%s, status='allocated' "
            "WHERE id=%s AND organization_id=%s",
            (charge_amount, charge['id'], org_id),
            commit=True,
        )

    if purchase.get('product_id'):
        query(
            "UPDATE inventory SET cost=%s "
            "WHERE id=%s AND organization_id=%s",
            (landed_unit_cost, purchase['product_id'], org_id),
            commit=True,
        )

    return jsonify({
        'message': 'Landed cost allocated',
        'total_charges': total_charges,
        'allocated_per_unit': allocated_per_unit,
        'base_unit_cost': base_unit_cost,
        'landed_unit_cost': landed_unit_cost,
    })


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
