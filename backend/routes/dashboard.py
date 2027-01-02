# routes/dashboard.py
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from flask import Blueprint, jsonify, request
from db import query
from auth_helper import token_required, role_required
from tenant import organization_id, tenant_required
from datetime import datetime, timedelta

dashboard_bp = Blueprint('dashboard', __name__)


def get_dashboard_data(current_user):
    """
    Core dashboard data function (without decorator)
    Returns dashboard data for the logged-in user
    """
    user_id = current_user['id']
    org_id = organization_id(current_user)
    user_role = current_user['role'].lower() if current_user['role'] else 'staff'
    
    inventory_exists = query("SELECT COUNT(*) FROM inventory WHERE organization_id=%s", (org_id,), fetchone=True)
    
    total_products = 0
    low_stock = 0
    total_value = 0
    
    if inventory_exists:
        total_products_query = query(
            "SELECT COUNT(*) AS cnt FROM inventory WHERE is_active = 1 AND organization_id=%s",
            (org_id,), fetchone=True
        )
        total_products = total_products_query['cnt'] if total_products_query else 0
        
        low_stock_query = query(
            "SELECT COUNT(*) AS cnt FROM inventory WHERE stock_quantity <= reorder_point "
            "AND is_active = 1 AND organization_id=%s",
            (org_id,), fetchone=True
        )
        low_stock = low_stock_query['cnt'] if low_stock_query else 0
        
        total_value_query = query(
            "SELECT COALESCE(SUM(stock_quantity * price), 0) AS total FROM inventory "
            "WHERE is_active = 1 AND organization_id=%s",
            (org_id,), fetchone=True
        )
        total_value = total_value_query['total'] if total_value_query else 0
    
    today = datetime.now().date()
    first_day = today.replace(day=1)
    thirty_days_ago = today - timedelta(days=30)
    
    sales_today_query = query(
        """
        SELECT COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS orders 
        FROM sales WHERE organization_id=%s AND DATE(sale_date) = %s
        """, 
        (org_id, today),
        fetchone=True
    )
    
    if sales_today_query:
        sales_today = {'revenue': sales_today_query['revenue'], 'orders': sales_today_query['orders']}
    else:
        sales_today = {'revenue': 0, 'orders': 0}
    
    sales_month_query = query(
        """
        SELECT COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS orders 
        FROM sales WHERE organization_id=%s AND sale_date >= %s
        """, 
        (org_id, first_day),
        fetchone=True
    )
    
    if sales_month_query:
        sales_month = {'revenue': sales_month_query['revenue'], 'orders': sales_month_query['orders']}
    else:
        sales_month = {'revenue': 0, 'orders': 0}
    
    total_revenue_query = query(
        "SELECT COALESCE(SUM(total_amount), 0) AS total FROM sales WHERE organization_id=%s",
        (org_id,),
        fetchone=True
    )
    total_revenue = total_revenue_query['total'] if total_revenue_query else 0
    
    total_profit_query = query(
        "SELECT COALESCE(SUM(profit), 0) AS total FROM sales WHERE organization_id=%s",
        (org_id,),
        fetchone=True
    )
    total_profit = total_profit_query['total'] if total_profit_query else 0
    
    pending_orders_query = query(
        "SELECT COUNT(*) AS cnt FROM purchases WHERE organization_id=%s AND status = 'Pending'",
        (org_id,),
        fetchone=True
    )
    pending_orders = pending_orders_query['cnt'] if pending_orders_query else 0
    
    unread_notifs_query = query(
        "SELECT COUNT(*) AS cnt FROM notifications "
        "WHERE organization_id=%s AND user_id = %s AND is_read = 0",
        (org_id, user_id),
        fetchone=True
    )
    unread_notifs = unread_notifs_query['cnt'] if unread_notifs_query else 0
    
    recent_sales = query("""
        SELECT s.id, s.product_id, s.quantity, s.total_amount, s.sale_date,
               i.name AS product_name, i.category, i.brand
        FROM sales s
        LEFT JOIN inventory i ON s.product_id = i.id
        WHERE s.organization_id = %s
        ORDER BY s.sale_date DESC 
        LIMIT 8
    """, (org_id,)) or []
    
    low_stock_items = query("""
        SELECT id, name, category, brand, stock_quantity, reorder_point, price, sku
        FROM inventory 
        WHERE organization_id=%s AND stock_quantity <= reorder_point AND is_active = 1
        ORDER BY stock_quantity ASC 
        LIMIT 10
    """, (org_id,)) or []
    
    top_categories = query("""
        SELECT 
            i.category,
            COALESCE(SUM(s.total_amount), 0) AS revenue,
            COALESCE(SUM(s.quantity), 0) AS units
        FROM inventory i
        LEFT JOIN sales s ON i.id = s.product_id AND s.sale_date >= %s
        WHERE i.is_active = 1 AND i.organization_id=%s
        GROUP BY i.category
        ORDER BY revenue DESC 
        LIMIT 5
    """, (thirty_days_ago, org_id,)) or []
    
    response = {
        'inventory': {
            'total_products': int(total_products) if total_products else 0,
            'low_stock_count': int(low_stock) if low_stock else 0,
            'total_value': float(total_value) if total_value else 0
        },
        'sales_today': {
            'revenue': float(sales_today['revenue']) if sales_today['revenue'] else 0,
            'orders': int(sales_today['orders']) if sales_today['orders'] else 0
        },
        'sales_month': {
            'revenue': float(sales_month['revenue']) if sales_month['revenue'] else 0,
            'orders': int(sales_month['orders']) if sales_month['orders'] else 0
        },
        'total_revenue': float(total_revenue) if total_revenue else 0,
        'total_profit': float(total_profit) if total_profit else 0,
        'pending_orders': int(pending_orders) if pending_orders else 0,
        'unread_notifications': int(unread_notifs) if unread_notifs else 0,
        'recent_sales': recent_sales,
        'low_stock_items': low_stock_items,
        'top_categories': top_categories,
        'user_role': user_role
    }
    
    return response


@dashboard_bp.route('/', methods=['GET'])
@token_required
@tenant_required
def get_dashboard(current_user):
    data = get_dashboard_data(current_user)
    return jsonify(data)


@dashboard_bp.route('/action-inbox', methods=['GET'])
@token_required
@tenant_required
def action_inbox(current_user):
    org_id = organization_id(current_user)
    actions = []

    low_stock = query("""
        SELECT id, name, sku, stock_quantity, reorder_point
        FROM inventory
        WHERE organization_id=%s AND is_active=1
          AND stock_quantity<=reorder_point
        ORDER BY stock_quantity ASC, name LIMIT 10
    """, (org_id,))
    for item in low_stock or []:
        quantity = float(item.get('stock_quantity') or 0)
        actions.append({
            'type': 'low_stock',
            'priority': 'critical' if quantity <= 0 else 'high',
            'title': f"{item['name']} needs restocking",
            'detail': f"{quantity:g} in stock; reorder point {item['reorder_point']}",
            'link': '/inventory?low_stock=true',
            'reference_id': item['id'],
        })

    pending_pos = query("""
        SELECT id, status, quantity, total_cost
        FROM purchases
        WHERE organization_id=%s AND status NOT IN ('Delivered','Cancelled')
        ORDER BY order_date DESC LIMIT 10
    """, (org_id,))
    for purchase in pending_pos or []:
        actions.append({
            'type': 'purchase',
            'priority': 'high',
            'title': f"Purchase order #{purchase['id']} needs action",
            'detail': f"{purchase['status']} · quantity {purchase['quantity']} · NPR {float(purchase['total_cost'] or 0):,.2f}",
            'link': '/purchases',
            'reference_id': purchase['id'],
        })

    rfqs = query("""
        SELECT id, rfq_number, title
        FROM rfqs
        WHERE organization_id=%s AND status='published'
        ORDER BY created_at DESC LIMIT 10
    """, (org_id,))
    for rfq in rfqs or []:
        actions.append({
            'type': 'rfq',
            'priority': 'medium',
            'title': f"{rfq['rfq_number']} is awaiting quotations",
            'detail': rfq['title'],
            'link': '/purchases',
            'reference_id': rfq['id'],
        })

    invoice_exceptions = query("""
        SELECT id, invoice_number, amount_variance
        FROM supplier_invoices
        WHERE organization_id=%s AND match_status='exception'
        ORDER BY created_at DESC LIMIT 10
    """, (org_id,))
    for invoice in invoice_exceptions or []:
        actions.append({
            'type': 'invoice_exception',
            'priority': 'high',
            'title': f"Invoice {invoice['invoice_number']} needs review",
            'detail': f"Amount variance NPR {float(invoice['amount_variance'] or 0):,.2f}",
            'link': '/invoices',
            'reference_id': invoice['id'],
        })

    rtos = query("""
        SELECT id, return_number, return_type, status
        FROM order_returns
        WHERE organization_id=%s AND status IN ('requested','approved')
        ORDER BY created_at DESC LIMIT 10
    """, (org_id,))
    for rto in rtos or []:
        actions.append({
            'type': 'return_rto',
            'priority': 'high',
            'title': f"{rto['return_type'].upper()} {rto['return_number']} awaiting action",
            'detail': f"Status: {rto['status']}",
            'link': '/sales',
            'reference_id': rto['id'],
        })

    over_limit = query("""
        SELECT c.id, c.name, c.credit_limit,
               COALESCE(SUM(CASE WHEN s.payment_status!='paid' THEN s.total_amount ELSE 0 END),0) AS outstanding
        FROM customers c
        LEFT JOIN sales s ON s.customer_id=c.id AND s.organization_id=c.organization_id
        WHERE c.organization_id=%s
        GROUP BY c.id, c.name, c.credit_limit
        HAVING c.credit_limit>0 AND outstanding>c.credit_limit
        ORDER BY outstanding DESC LIMIT 10
    """, (org_id,))
    for customer in over_limit or []:
        actions.append({
            'type': 'credit_limit',
            'priority': 'critical',
            'title': f"{customer['name']} exceeded credit limit",
            'detail': f"Outstanding NPR {float(customer['outstanding'] or 0):,.2f}; limit NPR {float(customer['credit_limit'] or 0):,.2f}",
            'link': '/customers',
            'reference_id': customer['id'],
        })

    priority_rank = {'critical':0, 'high':1, 'medium':2, 'low':3}
    actions.sort(key=lambda item: (priority_rank[item['priority']], item['title']))
    return jsonify({'items': actions, 'total': len(actions), 'priority_counts': {
        priority: sum(1 for action in actions if action['priority'] == priority)
        for priority in ('critical', 'high', 'medium', 'low')
    }})


@dashboard_bp.route('/admin', methods=['GET'])
@role_required('admin')
@tenant_required
def get_admin_dashboard(current_user):
    basic_data = get_dashboard_data(current_user)
    org_id = organization_id(current_user)
    
    recent_users = query("""
        SELECT id, username, full_name, email, role, created_at
        FROM users
        WHERE organization_id=%s
        ORDER BY created_at DESC
        LIMIT 5
    """, (org_id,)) or []
    
    total_users = query("SELECT COUNT(*) as count FROM users WHERE organization_id=%s", (org_id,), fetchone=True)
    total_suppliers = query("SELECT COUNT(*) as count FROM users WHERE organization_id=%s AND role='supplier'", (org_id,), fetchone=True)
    total_customers = query("SELECT COUNT(*) as count FROM users WHERE organization_id=%s AND role='customer'", (org_id,), fetchone=True)
    total_staff = query("SELECT COUNT(*) as count FROM users WHERE organization_id=%s AND role='staff'", (org_id,), fetchone=True)
    
    response = {
        **basic_data,
        'recent_users': recent_users,
        'user_stats': {
            'total_users': total_users['count'] if total_users else 0,
            'total_suppliers': total_suppliers['count'] if total_suppliers else 0,
            'total_customers': total_customers['count'] if total_customers else 0,
            'total_staff': total_staff['count'] if total_staff else 0
        }
    }
    
    return jsonify(response)


@dashboard_bp.route('/supplier', methods=['GET'])
@role_required('supplier')
@tenant_required
def get_supplier_dashboard(current_user):
    user_id = current_user['id']
    org_id = organization_id(current_user)
    
    my_products_query = query("""
        SELECT COUNT(*) as count FROM inventory 
        WHERE organization_id=%s AND supplier_id = %s AND is_active = 1
    """, (org_id, user_id), fetchone=True)
    my_products = my_products_query['count'] if my_products_query else 0
    
    purchase_orders_query = query("""
        SELECT COUNT(*) as count FROM purchases 
        WHERE organization_id=%s AND supplier_id = %s AND status != 'Delivered'
    """, (org_id, user_id), fetchone=True)
    purchase_orders = purchase_orders_query['count'] if purchase_orders_query else 0
    
    supplier_revenue_query = query("""
        SELECT COALESCE(SUM(s.total_amount), 0) as total 
        FROM sales s
        JOIN inventory i ON s.product_id = i.id
        WHERE s.organization_id=%s AND i.organization_id=%s AND i.supplier_id=%s
    """, (org_id, org_id, user_id), fetchone=True)
    supplier_revenue = float(supplier_revenue_query['total']) if supplier_revenue_query else 0
    
    shipments_query = query("""
        SELECT COUNT(*) as count FROM shipments 
        WHERE organization_id=%s AND supplier_id = %s AND status = 'In Transit'
    """, (org_id, user_id), fetchone=True)
    shipments = shipments_query['count'] if shipments_query else 0
    
    return jsonify({
        'my_products': my_products,
        'purchase_orders': purchase_orders,
        'supplier_revenue': supplier_revenue,
        'shipments': shipments
    })


@dashboard_bp.route('/customer', methods=['GET'])
@role_required('customer')
@tenant_required
def get_customer_dashboard(current_user):
    """Dashboard endpoint for customers only - FIXED (removed status column)"""
    user_id = current_user['id']
    org_id = organization_id(current_user)
    
    try:
        # Get customer's orders count
        my_orders_query = query("""
            SELECT COUNT(*) as count FROM sales WHERE organization_id=%s AND customer_id = %s
        """, (org_id, user_id), fetchone=True)
        my_orders = my_orders_query['count'] if my_orders_query else 0
        
        # Get wishlist count
        try:
            wishlist_count_query = query("""
                SELECT COUNT(*) as count FROM wishlist WHERE user_id = %s
            """, (user_id,), fetchone=True)
            wishlist_count = wishlist_count_query['count'] if wishlist_count_query else 0
        except:
            wishlist_count = 0
        
        # Get cart count
        try:
            cart_count_query = query("""
                SELECT COUNT(*) as count FROM cart WHERE user_id = %s
            """, (user_id,), fetchone=True)
            cart_count = cart_count_query['count'] if cart_count_query else 0
        except:
            cart_count = 0
        
        # Get pending delivery count (default to 0 since status column may not exist)
        pending_delivery = 0
        
        # Get total spent
        total_spent_query = query("""
            SELECT COALESCE(SUM(total_amount), 0) as total FROM sales
            WHERE organization_id=%s AND customer_id = %s
        """, (org_id, user_id), fetchone=True)
        total_spent = float(total_spent_query['total']) if total_spent_query else 0
        
        return jsonify({
            'my_orders': my_orders,
            'wishlist_count': wishlist_count,
            'cart_count': cart_count,
            'pending_delivery': pending_delivery,
            'total_spent': total_spent
        })
    except Exception as e:
        print(f"Customer dashboard error: {e}")
        return jsonify({
            'my_orders': 0,
            'wishlist_count': 0,
            'cart_count': 0,
            'pending_delivery': 0,
            'total_spent': 0
        })


@dashboard_bp.route('/wishlist', methods=['GET'])
@token_required
def get_wishlist(current_user):
    user_id = current_user['id']
    
    try:
        wishlist = query("""
            SELECT w.id, i.id as product_id, i.name, i.price, i.category
            FROM wishlist w
            JOIN inventory i ON w.product_id = i.id
            WHERE w.user_id = %s AND i.is_active = 1
            ORDER BY w.created_at DESC
        """, (user_id,)) or []
    except:
        wishlist = []
    
    return jsonify({'wishlist': wishlist})


@dashboard_bp.route('/wishlist/add', methods=['POST'])
@token_required
def add_to_wishlist(current_user):
    user_id = current_user['id']
    data = request.json
    product_id = data.get('product_id')
    
    if not product_id:
        return jsonify({'error': 'Product ID required'}), 400
    
    try:
        existing = query("""
            SELECT id FROM wishlist WHERE user_id = %s AND product_id = %s
        """, (user_id, product_id), fetchone=True)
        
        if existing:
            return jsonify({'message': 'Product already in wishlist'}), 200
        
        query("""
            INSERT INTO wishlist (user_id, product_id, created_at)
            VALUES (%s, %s, NOW())
        """, (user_id, product_id), commit=True)
        
        return jsonify({'message': 'Product added to wishlist successfully'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@dashboard_bp.route('/wishlist/remove', methods=['DELETE'])
@token_required
def remove_from_wishlist(current_user):
    user_id = current_user['id']
    data = request.json
    product_id = data.get('product_id')
    
    if not product_id:
        return jsonify({'error': 'Product ID required'}), 400
    
    query("""
        DELETE FROM wishlist WHERE user_id = %s AND product_id = %s
    """, (user_id, product_id), commit=True)
    
    return jsonify({'message': 'Product removed from wishlist successfully'}), 200


@dashboard_bp.route('/cart', methods=['GET'])
@token_required
def get_cart(current_user):
    user_id = current_user['id']
    
    try:
        cart = query("""
            SELECT c.id, i.id as product_id, i.name, i.price, i.category, 
                   c.quantity, (c.quantity * i.price) as subtotal
            FROM cart c
            JOIN inventory i ON c.product_id = i.id
            WHERE c.user_id = %s AND i.is_active = 1
            ORDER BY c.created_at DESC
        """, (user_id,)) or []
        
        total = sum(item['subtotal'] for item in cart)
        
        return jsonify({
            'cart': cart,
            'total': float(total),
            'item_count': len(cart)
        })
    except:
        return jsonify({
            'cart': [],
            'total': 0,
            'item_count': 0
        })


@dashboard_bp.route('/cart/add', methods=['POST'])
@token_required
def add_to_cart(current_user):
    user_id = current_user['id']
    data = request.json
    product_id = data.get('product_id')
    quantity = data.get('quantity', 1)
    
    if not product_id:
        return jsonify({'error': 'Product ID required'}), 400
    
    if quantity <= 0:
        return jsonify({'error': 'Quantity must be greater than 0'}), 400
    
    existing = query("""
        SELECT id, quantity FROM cart WHERE user_id = %s AND product_id = %s
    """, (user_id, product_id), fetchone=True)
    
    if existing:
        new_quantity = existing['quantity'] + quantity
        query("""
            UPDATE cart SET quantity = %s WHERE id = %s
        """, (new_quantity, existing['id']), commit=True)
    else:
        query("""
            INSERT INTO cart (user_id, product_id, quantity, created_at)
            VALUES (%s, %s, %s, NOW())
        """, (user_id, product_id, quantity), commit=True)
    
    return jsonify({'message': 'Product added to cart successfully'}), 201


@dashboard_bp.route('/cart/update', methods=['PUT'])
@token_required
def update_cart(current_user):
    user_id = current_user['id']
    data = request.json
    product_id = data.get('product_id')
    quantity = data.get('quantity')
    
    if not product_id or quantity is None:
        return jsonify({'error': 'Product ID and quantity required'}), 400
    
    if quantity <= 0:
        query("""
            DELETE FROM cart WHERE user_id = %s AND product_id = %s
        """, (user_id, product_id), commit=True)
    else:
        query("""
            UPDATE cart SET quantity = %s WHERE user_id = %s AND product_id = %s
        """, (quantity, user_id, product_id), commit=True)
    
    return jsonify({'message': 'Cart updated successfully'}), 200


@dashboard_bp.route('/cart/remove', methods=['DELETE'])
@token_required
def remove_from_cart(current_user):
    user_id = current_user['id']
    data = request.json
    product_id = data.get('product_id')
    
    if not product_id:
        return jsonify({'error': 'Product ID required'}), 400
    
    query("""
        DELETE FROM cart WHERE user_id = %s AND product_id = %s
    """, (user_id, product_id), commit=True)
    
    return jsonify({'message': 'Product removed from cart successfully'}), 200


@dashboard_bp.route('/cart/clear', methods=['DELETE'])
@token_required
def clear_cart(current_user):
    user_id = current_user['id']
    
    query("DELETE FROM cart WHERE user_id = %s", (user_id,), commit=True)
    
    return jsonify({'message': 'Cart cleared successfully'}), 200