import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import datetime
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required
from tenant import organization_id, tenant_required

invoices_bp = Blueprint('invoices', __name__)

@invoices_bp.route('/', methods=['GET'])
@token_required
@tenant_required
def get_all(current_user):
    org_id = organization_id(current_user)
    role = current_user.get('role', '')
    if role in ('admin', 'staff', 'manager'):
        items = query("SELECT * FROM invoices WHERE organization_id=%s ORDER BY created_at DESC", (org_id,))
    else:
        items = query(
            "SELECT * FROM invoices WHERE organization_id=%s AND customer_name=%s ORDER BY created_at DESC",
            (org_id, current_user['username'],)
        )
    return jsonify({'items': items, 'total': len(items)})

@invoices_bp.route('/<int:id>', methods=['GET'])
@token_required
@tenant_required
def get_one(current_user, id):
    org_id = organization_id(current_user)
    role = current_user.get('role', '')
    if role in ('admin', 'staff', 'manager'):
        item = query("SELECT * FROM invoices WHERE id=%s AND organization_id=%s", (id, org_id), fetchone=True)
    else:
        item = query(
            "SELECT * FROM invoices WHERE id=%s AND organization_id=%s AND customer_name=%s",
            (id, org_id, current_user['username']), fetchone=True
        )
    if not item:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(item)

@invoices_bp.route('/', methods=['POST'])
@token_required
@tenant_required
def create(current_user):
    d = request.json
    org_id = organization_id(current_user)
    inv_num  = f"INV-{datetime.datetime.now().strftime('%Y%m%d%H%M%S')}"
    subtotal = float(d.get('subtotal', 0))
    discount = float(d.get('discount', 0))
    vat      = round((subtotal - discount) * 0.13, 2)
    total    = round(subtotal - discount + vat, 2)
    uid = query("""
        INSERT INTO invoices
        (organization_id, invoice_number, sale_id, order_id, customer_name,
         subtotal, discount, vat, total, status, issued_date, due_date, notes)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        org_id, inv_num, d.get('sale_id'), d.get('order_id'), d.get('customer_name', ''),
        subtotal, discount, vat, total, d.get('status', 'draft'),
        d.get('issued_date', datetime.date.today().isoformat()),
        d.get('due_date'), d.get('notes', '')
    ), commit=True)
    return jsonify({'message': 'Invoice created', 'id': uid, 'invoice_number': inv_num}), 201

@invoices_bp.route('/<int:id>', methods=['PUT'])
@token_required
@tenant_required
def update(current_user, id):
    org_id = organization_id(current_user)
    role = current_user.get('role', '')
    if role not in ('admin', 'staff', 'manager'):
        return jsonify({'error': 'Access denied'}), 403
    d = request.json
    query("UPDATE invoices SET status=%s WHERE id=%s AND organization_id=%s",
          (d.get('status'), id, org_id), commit=True)
    return jsonify({'message': 'Updated'})


@invoices_bp.route('/supplier', methods=['GET'])
@token_required
@tenant_required
def list_supplier_invoices(current_user):
    org_id = organization_id(current_user)
    status = request.args.get('status')
    sql = """
        SELECT si.*, p.quantity AS po_quantity, p.unit_cost AS po_unit_cost,
               p.total_cost AS po_total, i.name AS product_name, s.name AS supplier_name
        FROM supplier_invoices si
        JOIN purchases p ON p.id=si.purchase_id
        LEFT JOIN inventory i ON i.id=p.product_id
        LEFT JOIN suppliers s ON s.id=si.supplier_id
        WHERE si.organization_id=%s
    """
    params = [org_id]
    if status:
        sql += " AND si.match_status=%s"
        params.append(status)
    sql += " ORDER BY si.created_at DESC"
    items = query(sql, params)
    return jsonify({'items': items or [], 'total': len(items or [])})


@invoices_bp.route('/supplier', methods=['POST'])
@token_required
@tenant_required
def create_supplier_invoice(current_user):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    org_id = organization_id(current_user)
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can add supplier invoices'}), 403

    purchase_id = data.get('purchase_id')
    invoice_number = str(data.get('invoice_number') or '').strip()
    if not purchase_id or not invoice_number:
        return jsonify({'error': 'Purchase order and invoice number are required'}), 400

    purchase = query(
        "SELECT p.*, s.name AS supplier_name "
        "FROM purchases p LEFT JOIN suppliers s ON s.id=p.supplier_id "
        "WHERE p.id=%s AND p.organization_id=%s",
        (purchase_id, org_id),
        fetchone=True,
    )
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404

    existing = query(
        "SELECT id FROM supplier_invoices "
        "WHERE organization_id=%s AND invoice_number=%s",
        (org_id, invoice_number),
        fetchone=True,
    )
    if existing:
        return jsonify({'error': 'Supplier invoice number already exists'}), 409

    receipt = query(
        "SELECT COALESCE(SUM(received_quantity),0) AS received "
        "FROM purchase_receipts "
        "WHERE organization_id=%s AND purchase_id=%s AND status!='cancelled'",
        (org_id, purchase_id),
        fetchone=True,
    )
    received_quantity = float(receipt['received'] or 0) if receipt else 0
    po_quantity = float(purchase['quantity'] or 0)
    quantity_variance = received_quantity - po_quantity

    subtotal = float(data.get('subtotal') or 0)
    tax_amount = float(data.get('tax_amount') or 0)
    invoice_total = round(subtotal + tax_amount, 2)
    po_total = float(purchase['total_cost'] or 0)
    amount_variance = round(invoice_total - po_total, 2)

    tolerance_amount = float(data.get('amount_tolerance') or 1)
    tolerance_quantity = float(data.get('quantity_tolerance') or 0)
    matched = (
        abs(quantity_variance) <= tolerance_quantity
        and abs(amount_variance) <= tolerance_amount
    )

    invoice_id = query(
        "INSERT INTO supplier_invoices "
        "(organization_id, purchase_id, supplier_id, invoice_number, invoice_date, due_date, "
        "subtotal, tax_amount, total_amount, match_status, quantity_variance, amount_variance, "
        "exception_notes, created_by) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)",
        (
            org_id,
            purchase_id,
            purchase.get('supplier_id'),
            invoice_number,
            data.get('invoice_date'),
            data.get('due_date'),
            subtotal,
            tax_amount,
            invoice_total,
            'matched' if matched else 'exception',
            quantity_variance,
            amount_variance,
            data.get('exception_notes'),
            current_user['id'],
        ),
        commit=True,
    )
    return jsonify({
        'message': 'Supplier invoice recorded',
        'id': invoice_id,
        'match_status': 'matched' if matched else 'exception',
        'quantity_variance': quantity_variance,
        'amount_variance': amount_variance,
    }), 201


@invoices_bp.route('/supplier/<int:invoice_id>/approve', methods=['POST'])
@token_required
@tenant_required
def approve_supplier_invoice(current_user, invoice_id):
    org_id = organization_id(current_user)
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can approve supplier invoices'}), 403

    invoice = query(
        "SELECT id, match_status FROM supplier_invoices "
        "WHERE id=%s AND organization_id=%s",
        (invoice_id, org_id),
        fetchone=True,
    )
    if not invoice:
        return jsonify({'error': 'Supplier invoice not found'}), 404
    if invoice['match_status'] == 'rejected':
        return jsonify({'error': 'Rejected invoice cannot be approved'}), 400

    query(
        "UPDATE supplier_invoices SET match_status='approved', approved_by=%s "
        "WHERE id=%s AND organization_id=%s",
        (current_user['id'], invoice_id, org_id),
        commit=True,
    )
    return jsonify({'message': 'Supplier invoice approved'})


@invoices_bp.route('/supplier/<int:invoice_id>/reject', methods=['POST'])
@token_required
@tenant_required
def reject_supplier_invoice(current_user, invoice_id):
    org_id = organization_id(current_user)
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can reject supplier invoices'}), 403

    data = request.get_json(silent=True) or {}
    invoice = query(
        "SELECT id FROM supplier_invoices "
        "WHERE id=%s AND organization_id=%s",
        (invoice_id, org_id),
        fetchone=True,
    )
    if not invoice:
        return jsonify({'error': 'Supplier invoice not found'}), 404

    query(
        "UPDATE supplier_invoices SET match_status='rejected', exception_notes=%s "
        "WHERE id=%s AND organization_id=%s",
        (data.get('reason'), invoice_id, org_id),
        commit=True,
    )
    return jsonify({'message': 'Supplier invoice rejected'})