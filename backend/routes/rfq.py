from flask import Blueprint, jsonify, request

from auth_helper import role_required, token_required
from db import query
from tenant import organization_id, tenant_required


rfq_bp = Blueprint('rfq', __name__)


def _next_rfq_number(org_id):
    row = query(
        "SELECT rfq_number FROM rfqs "
        "WHERE organization_id=%s ORDER BY id DESC LIMIT 1",
        (org_id,),
        fetchone=True,
    )
    if not row:
        return 'RFQ-000001'
    try:
        number = int(str(row['rfq_number']).split('-')[-1]) + 1
    except (TypeError, ValueError):
        number = 1
    return f"RFQ-{number:06d}"


@rfq_bp.route('/', methods=['GET'])
@token_required
@tenant_required
def list_rfqs(current_user):
    org_id = organization_id(current_user)
    status = request.args.get('status')
    sql = """
        SELECT r.*, u.username AS requested_by_name,
               COUNT(DISTINCT q.id) AS quotation_count
        FROM rfqs r
        LEFT JOIN users u ON u.id=r.requested_by
        LEFT JOIN rfq_quotations q ON q.rfq_id=r.id
        WHERE r.organization_id=%s
    """
    params = [org_id]
    if status:
        sql += " AND r.status=%s"
        params.append(status)
    sql += " GROUP BY r.id ORDER BY r.created_at DESC"
    items = query(sql, params)
    return jsonify({'items': items or [], 'total': len(items or [])})


@rfq_bp.route('/<int:rfq_id>', methods=['GET'])
@token_required
@tenant_required
def get_rfq(current_user, rfq_id):
    org_id = organization_id(current_user)
    rfq = query(
        "SELECT r.*, u.username AS requested_by_name "
        "FROM rfqs r LEFT JOIN users u ON u.id=r.requested_by "
        "WHERE r.id=%s AND r.organization_id=%s",
        (rfq_id, org_id),
        fetchone=True,
    )
    if not rfq:
        return jsonify({'error': 'RFQ not found'}), 404

    items = query(
        "SELECT * FROM rfq_items "
        "WHERE organization_id=%s AND rfq_id=%s ORDER BY id",
        (org_id, rfq_id),
    )
    quotations = query(
        "SELECT q.*, v.company_name AS vendor_name, v.vendor_number "
        "FROM rfq_quotations q "
        "JOIN vendors v ON v.id=q.vendor_id "
        "WHERE q.organization_id=%s AND q.rfq_id=%s "
        "ORDER BY q.total_amount ASC, q.created_at DESC",
        (org_id, rfq_id),
    )
    return jsonify({'rfq': rfq, 'items': items or [], 'quotations': quotations or []})


@rfq_bp.route('/', methods=['POST'])
@role_required('admin', 'staff')
@tenant_required
def create_rfq(current_user):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    title = str(data.get('title') or '').strip()
    line_items = data.get('items') or []
    if not title:
        return jsonify({'error': 'RFQ title is required'}), 400
    if not isinstance(line_items, list) or not line_items:
        return jsonify({'error': 'At least one RFQ item is required'}), 400

    org_id = organization_id(current_user)
    rfq_id = query(
        "INSERT INTO rfqs "
        "(organization_id, rfq_number, title, description, status, closing_date, "
        "expected_delivery, requested_by) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,%s)",
        (
            org_id,
            _next_rfq_number(org_id),
            title,
            data.get('description'),
            data.get('status', 'draft'),
            data.get('closing_date'),
            data.get('expected_delivery'),
            current_user['id'],
        ),
        commit=True,
    )

    for item in line_items:
        description = str(item.get('description') or '').strip()
        quantity = float(item.get('quantity') or 0)
        if not description or quantity <= 0:
            query("DELETE FROM rfqs WHERE id=%s AND organization_id=%s",
                  (rfq_id, org_id), commit=True)
            return jsonify({'error': 'Each RFQ item needs a description and positive quantity'}), 400
        query(
            "INSERT INTO rfq_items "
            "(organization_id, rfq_id, inventory_id, description, quantity, unit, target_price) "
            "VALUES (%s,%s,%s,%s,%s,%s,%s)",
            (
                org_id,
                rfq_id,
                item.get('inventory_id'),
                description,
                quantity,
                item.get('unit', 'piece'),
                item.get('target_price'),
            ),
            commit=True,
        )

    return jsonify({'message': 'RFQ created', 'id': rfq_id}), 201


@rfq_bp.route('/<int:rfq_id>/publish', methods=['POST'])
@role_required('admin', 'staff')
@tenant_required
def publish_rfq(current_user, rfq_id):
    org_id = organization_id(current_user)
    existing = query(
        "SELECT id FROM rfqs WHERE id=%s AND organization_id=%s",
        (rfq_id, org_id),
        fetchone=True,
    )
    if not existing:
        return jsonify({'error': 'RFQ not found'}), 404
    query(
        "UPDATE rfqs SET status='published' "
        "WHERE id=%s AND organization_id=%s",
        (rfq_id, org_id),
        commit=True,
    )
    return jsonify({'message': 'RFQ published'})


@rfq_bp.route('/<int:rfq_id>/quotations', methods=['POST'])
@role_required('admin', 'staff')
@tenant_required
def submit_quotation(current_user, rfq_id):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400
    org_id = organization_id(current_user)
    rfq = query(
        "SELECT id FROM rfqs "
        "WHERE id=%s AND organization_id=%s",
        (rfq_id, org_id),
        fetchone=True,
    )
    if not rfq:
        return jsonify({'error': 'RFQ not found'}), 404

    vendor_id = data.get('vendor_id')
    vendor = query(
        "SELECT id FROM vendors "
        "WHERE id=%s AND organization_id=%s AND is_active=TRUE",
        (vendor_id, org_id),
        fetchone=True,
    )
    if not vendor:
        return jsonify({'error': 'Vendor not found'}), 404

    subtotal = float(data.get('subtotal') or 0)
    freight = float(data.get('freight_amount') or 0)
    tax = float(data.get('tax_amount') or 0)
    total = round(subtotal + freight + tax, 2)

    quotation_id = query(
        "INSERT INTO rfq_quotations "
        "(organization_id, rfq_id, vendor_id, subtotal, freight_amount, tax_amount, "
        "total_amount, lead_time_days, payment_terms, valid_until, notes, submitted_by) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)",
        (
            org_id,
            rfq_id,
            vendor_id,
            subtotal,
            freight,
            tax,
            total,
            data.get('lead_time_days'),
            data.get('payment_terms'),
            data.get('valid_until'),
            data.get('notes'),
            current_user['id'],
        ),
        commit=True,
    )
    return jsonify({'message': 'Quotation added', 'id': quotation_id, 'total_amount': total}), 201


@rfq_bp.route('/<int:rfq_id>/award/<int:quotation_id>', methods=['POST'])
@role_required('admin', 'staff')
@tenant_required
def award_rfq(current_user, rfq_id, quotation_id):
    org_id = organization_id(current_user)
    quotation = query(
        "SELECT id, vendor_id FROM rfq_quotations "
        "WHERE id=%s AND rfq_id=%s AND organization_id=%s",
        (quotation_id, rfq_id, org_id),
        fetchone=True,
    )
    if not quotation:
        return jsonify({'error': 'Quotation not found'}), 404

    query(
        "UPDATE rfq_quotations SET status='rejected' "
        "WHERE rfq_id=%s AND organization_id=%s",
        (rfq_id, org_id),
        commit=True,
    )
    query(
        "UPDATE rfq_quotations SET status='accepted' "
        "WHERE id=%s AND rfq_id=%s AND organization_id=%s",
        (quotation_id, rfq_id, org_id),
        commit=True,
    )
    query(
        "UPDATE rfqs SET status='awarded', awarded_vendor_id=%s, "
        "awarded_quotation_id=%s "
        "WHERE id=%s AND organization_id=%s",
        (quotation['vendor_id'], quotation_id, rfq_id, org_id),
        commit=True,
    )
    return jsonify({'message': 'RFQ awarded'})
