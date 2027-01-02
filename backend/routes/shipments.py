import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required
from tenant import organization_id, tenant_required

shipments_bp = Blueprint('shipments', __name__)

NEPAL_CITIES = {
    'Kathmandu':  {'lat': 27.7172, 'lng': 85.3240, 'province': 'Bagmati'},
    'Pokhara':    {'lat': 28.2096, 'lng': 83.9856, 'province': 'Gandaki'},
    'Biratnagar': {'lat': 26.4525, 'lng': 87.2718, 'province': 'Koshi'},
    'Birgunj':    {'lat': 27.0104, 'lng': 84.8777, 'province': 'Madhesh'},
    'Butwal':     {'lat': 27.7006, 'lng': 83.4483, 'province': 'Lumbini'},
    'Dharan':     {'lat': 26.8120, 'lng': 87.2835, 'province': 'Koshi'},
    'Bharatpur':  {'lat': 27.6833, 'lng': 84.4333, 'province': 'Bagmati'},
    'Janakpur':   {'lat': 26.7288, 'lng': 85.9280, 'province': 'Madhesh'},
    'Hetauda':    {'lat': 27.4167, 'lng': 85.0333, 'province': 'Bagmati'},
    'Nepalgunj':  {'lat': 28.0500, 'lng': 81.6167, 'province': 'Lumbini'},
    'Dhangadhi':  {'lat': 28.6833, 'lng': 80.5833, 'province': 'Sudurpashchim'},
    'Itahari':    {'lat': 26.6638, 'lng': 87.2796, 'province': 'Koshi'},
}

@shipments_bp.route('/', methods=['GET'])
@token_required
@tenant_required
def get_all(current_user):                          # ← added
    org_id = organization_id(current_user)
    status = request.args.get('status')
    sql = "SELECT * FROM shipments WHERE organization_id=%s"
    params = [org_id]
    if status:
        sql += " AND status=%s"; params.append(status)
    sql += " ORDER BY created_at DESC"
    items = query(sql, params)
    return jsonify({'items': items, 'total': len(items)})

@shipments_bp.route('/<int:id>', methods=['GET'])
@token_required
@tenant_required
def get_one(current_user, id):                      # ← added
    org_id = organization_id(current_user)
    item = query("SELECT * FROM shipments WHERE id=%s AND organization_id=%s",
                 (id, org_id), fetchone=True)
    if not item: return jsonify({'error': 'Not found'}), 404
    return jsonify(item)

@shipments_bp.route('/', methods=['POST'])
@token_required
@tenant_required
def create(current_user):                           # ← added
    d = request.json
    org_id = organization_id(current_user)
    if not d.get('purchase_id'): return jsonify({'error': 'purchase_id required'}), 400
    purchase = query("SELECT id FROM purchases WHERE id=%s AND organization_id=%s",
                     (d['purchase_id'], org_id), fetchone=True)
    if not purchase:
        return jsonify({'error': 'Purchase order not found'}), 404
    uid = query("""
        INSERT INTO shipments
        (organization_id, purchase_id, tracking_number, carrier, from_city, to_city,
         status, shipped_date, estimated_delivery, notes)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        org_id, d['purchase_id'], d.get('tracking_number',''), d.get('carrier',''),
        d.get('from_city','Kathmandu'), d.get('to_city','Kathmandu'),
        d.get('status','Processing'), d.get('shipped_date'),
        d.get('estimated_delivery'), d.get('notes','')
    ), commit=True)
    return jsonify({'message': 'Shipment created', 'id': uid}), 201

@shipments_bp.route('/<int:id>', methods=['PUT'])
@token_required
@tenant_required
def update(current_user, id):                       # ← added
    d = request.json
    org_id = organization_id(current_user)
    sla_status = d.get('sla_status')
    if d.get('status') == 'Delivered':
        actual_delivery = d.get('actual_delivery')
        existing = query(
            "SELECT estimated_delivery, sla_due_at FROM shipments "
            "WHERE id=%s AND organization_id=%s",
            (id, org_id),
            fetchone=True,
        )
        deadline = (existing or {}).get('sla_due_at') or (existing or {}).get('estimated_delivery')
        if actual_delivery and deadline:
            try:
                from datetime import datetime
                actual = datetime.fromisoformat(str(actual_delivery).replace('Z', '+00:00'))
                due = datetime.fromisoformat(str(deadline).replace('Z', '+00:00')) if not hasattr(deadline, 'timestamp') else deadline
                sla_status = 'on_time' if actual <= due else 'breached'
            except (TypeError, ValueError):
                sla_status = 'on_time'
    query("UPDATE shipments SET status=%s, actual_delivery=%s, notes=%s "
          "WHERE id=%s AND organization_id=%s",
          (d.get('status'), d.get('actual_delivery'), d.get('notes'), id, org_id), commit=True)
    if sla_status:
        query(
            "UPDATE shipments SET sla_status=%s, delay_reason=%s "
            "WHERE id=%s AND organization_id=%s",
            (sla_status, d.get('delay_reason'), id, org_id),
            commit=True,
        )
    return jsonify({'message': 'Updated'})

@shipments_bp.route('/<int:id>', methods=['DELETE'])
@token_required
@tenant_required
def delete(current_user, id):                       # ← added
    org_id = organization_id(current_user)
    query("DELETE FROM shipments WHERE id=%s AND organization_id=%s",
          (id, org_id), commit=True)
    return jsonify({'message': 'Deleted'})

@shipments_bp.route('/cities', methods=['GET'])
@token_required
def get_cities(current_user):                       # ← added
    return jsonify(NEPAL_CITIES)

@shipments_bp.route('/live-tracking', methods=['GET'])
@token_required
@tenant_required
def live_tracking(current_user):                    # ← added
    org_id = organization_id(current_user)
    shipments = query("""
        SELECT sh.id, sh.tracking_number, sh.carrier,
               sh.from_city, sh.to_city, sh.status,
               sh.shipped_date, sh.estimated_delivery, sh.actual_delivery,
               i.name AS product_name, i.category,
               su.name AS supplier_name,
               p.quantity
        FROM shipments sh
        JOIN purchases p ON sh.purchase_id = p.id
        JOIN inventory i ON p.product_id = i.id
        LEFT JOIN suppliers su ON p.supplier_id = su.id
        WHERE sh.organization_id=%s AND sh.status NOT IN ('Delivered','Cancelled')
        ORDER BY sh.created_at DESC
    """, (org_id,))

    result = []
    for s in shipments:
        from_city   = s.get('from_city', 'Kathmandu')
        to_city     = s.get('to_city',   'Kathmandu')
        from_coords = NEPAL_CITIES.get(from_city, NEPAL_CITIES['Kathmandu'])
        to_coords   = NEPAL_CITIES.get(to_city,   NEPAL_CITIES['Kathmandu'])

        progress_map = {
            'Processing':       10,
            'Picked_Up':        25,
            'In_Transit':       60,
            'Out_for_Delivery': 85,
            'Delayed':          50,
        }
        progress = progress_map.get(s['status'], 0)

        current_lat = from_coords['lat'] + (to_coords['lat'] - from_coords['lat']) * (progress / 100)
        current_lng = from_coords['lng'] + (to_coords['lng'] - from_coords['lng']) * (progress / 100)

        result.append({
            **s,
            'from_coords':  from_coords,
            'to_coords':    to_coords,
            'current_lat':  round(current_lat, 4),
            'current_lng':  round(current_lng, 4),
            'progress':     progress,
        })

    return jsonify({'shipments': result, 'cities': NEPAL_CITIES})


@shipments_bp.route('/couriers', methods=['GET'])
@token_required
@tenant_required
def list_couriers(current_user):
    org_id = organization_id(current_user)
    couriers = query(
        "SELECT * FROM shipment_couriers "
        "WHERE organization_id=%s AND is_active=1 ORDER BY name",
        (org_id,),
    )
    return jsonify({'items': couriers or [], 'total': len(couriers or [])})


@shipments_bp.route('/couriers', methods=['POST'])
@token_required
@tenant_required
def create_courier(current_user):
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can create couriers'}), 403

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400
    name = str(data.get('name') or '').strip()
    code = str(data.get('code') or '').strip().upper()
    if not name or not code:
        return jsonify({'error': 'Courier name and code are required'}), 400

    org_id = organization_id(current_user)
    existing = query(
        "SELECT id FROM shipment_couriers "
        "WHERE organization_id=%s AND code=%s",
        (org_id, code),
        fetchone=True,
    )
    if existing:
        return jsonify({'error': 'Courier code already exists'}), 409

    courier_id = query(
        "INSERT INTO shipment_couriers "
        "(organization_id, name, code, phone, service_level) "
        "VALUES (%s,%s,%s,%s,%s)",
        (
            org_id,
            name,
            code,
            data.get('phone'),
            data.get('service_level'),
        ),
        commit=True,
    )
    return jsonify({'message': 'Courier created', 'id': courier_id}), 201


@shipments_bp.route('/<int:id>/assign', methods=['POST'])
@token_required
@tenant_required
def assign_courier(current_user, id):
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can assign couriers'}), 403

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    org_id = organization_id(current_user)
    shipment = query(
        "SELECT id FROM shipments WHERE id=%s AND organization_id=%s",
        (id, org_id),
        fetchone=True,
    )
    if not shipment:
        return jsonify({'error': 'Shipment not found'}), 404

    courier_id = data.get('courier_id')
    courier = query(
        "SELECT id, name FROM shipment_couriers "
        "WHERE id=%s AND organization_id=%s AND is_active=1",
        (courier_id, org_id),
        fetchone=True,
    )
    if not courier:
        return jsonify({'error': 'Courier not found'}), 404

    query(
        "UPDATE shipments SET courier_id=%s, carrier=%s, sla_due_at=%s, "
        "delay_reason=%s WHERE id=%s AND organization_id=%s",
        (
            courier_id,
            courier['name'],
            data.get('sla_due_at'),
            data.get('delay_reason'),
            id,
            org_id,
        ),
        commit=True,
    )
    return jsonify({'message': 'Courier assigned'})


@shipments_bp.route('/sla', methods=['GET'])
@token_required
@tenant_required
def shipment_sla(current_user):
    org_id = organization_id(current_user)
    rows = query("""
        SELECT s.id, s.tracking_number, s.status, s.estimated_delivery,
               s.actual_delivery, s.sla_due_at, s.sla_status, s.delay_reason,
               c.name AS courier_name
        FROM shipments s
        LEFT JOIN shipment_couriers c ON c.id=s.courier_id
        WHERE s.organization_id=%s
        ORDER BY s.created_at DESC
    """, (org_id,))

    summary = {'on_time':0, 'at_risk':0, 'breached':0, 'delivered':0}
    for shipment in rows or []:
        status = (shipment.get('status') or '').lower()
        if status == 'delivered':
            summary['delivered'] += 1
            continue
        sla_due = shipment.get('sla_due_at') or shipment.get('estimated_delivery')
        if sla_due:
            try:
                if hasattr(sla_due, 'timestamp'):
                    due = sla_due
                else:
                    from datetime import datetime
                    due = datetime.fromisoformat(str(sla_due).replace('Z', '+00:00'))
                from datetime import datetime
                now = datetime.now(due.tzinfo) if getattr(due, 'tzinfo', None) else datetime.now()
                if due < now:
                    shipment['sla_status'] = 'breached'
                    summary['breached'] += 1
                elif (due - now).total_seconds() <= 86400:
                    shipment['sla_status'] = 'at_risk'
                    summary['at_risk'] += 1
                else:
                    shipment['sla_status'] = 'on_time'
                    summary['on_time'] += 1
            except (TypeError, ValueError):
                summary['on_time'] += 1
        else:
            summary['on_time'] += 1

    return jsonify({'items': rows or [], 'summary': summary})


def _next_cod_settlement_number(org_id):
    row = query(
        "SELECT settlement_number FROM cod_settlements "
        "WHERE organization_id=%s ORDER BY id DESC LIMIT 1",
        (org_id,),
        fetchone=True,
    )
    if not row:
        return 'COD-000001'
    try:
        number = int(str(row['settlement_number']).split('-')[-1]) + 1
    except (TypeError, ValueError):
        number = 1
    return f"COD-{number:06d}"


@shipments_bp.route('/cod-settlements', methods=['GET'])
@token_required
@tenant_required
def list_cod_settlements(current_user):
    org_id = organization_id(current_user)
    status = request.args.get('status')
    sql = """
        SELECT cs.*, c.name AS courier_name
        FROM cod_settlements cs
        JOIN shipment_couriers c ON c.id=cs.courier_id
        WHERE cs.organization_id=%s
    """
    params = [org_id]
    if status:
        sql += " AND cs.status=%s"
        params.append(status)
    sql += " ORDER BY cs.settlement_date DESC, cs.created_at DESC"
    items = query(sql, params)
    return jsonify({'items': items or [], 'total': len(items or [])})


@shipments_bp.route('/cod-settlements', methods=['POST'])
@token_required
@tenant_required
def create_cod_settlement(current_user):
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can create COD settlements'}), 403

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON payload'}), 400

    org_id = organization_id(current_user)
    courier_id = data.get('courier_id')
    shipment_ids = data.get('shipment_ids') or []
    courier = query(
        "SELECT id FROM shipment_couriers "
        "WHERE id=%s AND organization_id=%s AND is_active=1",
        (courier_id, org_id),
        fetchone=True,
    )
    if not courier:
        return jsonify({'error': 'Courier not found'}), 404
    if not isinstance(shipment_ids, list) or not shipment_ids:
        return jsonify({'error': 'At least one shipment is required'}), 400

    deductions = float(data.get('courier_deductions') or 0)
    collected_amount = 0
    valid_ids = []
    for shipment_id in shipment_ids:
        shipment = query(
            "SELECT id, purchase_id, courier_id FROM shipments "
            "WHERE id=%s AND organization_id=%s",
            (shipment_id, org_id),
            fetchone=True,
        )
        if not shipment or shipment.get('courier_id') != courier_id:
            return jsonify({'error': f'Shipment {shipment_id} is not assigned to this courier'}), 400
        purchase = query(
            "SELECT total_cost FROM purchases "
            "WHERE id=%s AND organization_id=%s",
            (shipment['purchase_id'], org_id),
            fetchone=True,
        )
        cod_amount = float(purchase['total_cost'] or 0) if purchase else 0
        collected_amount += cod_amount
        valid_ids.append((shipment_id, cod_amount))

    net_payable = round(collected_amount - deductions, 2)
    settlement_id = query(
        "INSERT INTO cod_settlements "
        "(organization_id, courier_id, settlement_number, settlement_date, "
        "collected_amount, courier_deductions, net_payable, status, notes, created_by) "
        "VALUES (%s,%s,%s,%s,%s,%s,%s,'draft',%s,%s)",
        (
            org_id,
            courier_id,
            _next_cod_settlement_number(org_id),
            data.get('settlement_date'),
            collected_amount,
            deductions,
            net_payable,
            data.get('notes'),
            current_user['id'],
        ),
        commit=True,
    )

    for shipment_id, cod_amount in valid_ids:
        query(
            "INSERT INTO cod_settlement_shipments "
            "(organization_id, settlement_id, shipment_id, cod_amount, collected_amount, status) "
            "VALUES (%s,%s,%s,%s,%s,'pending')",
            (org_id, settlement_id, shipment_id, cod_amount, cod_amount),
            commit=True,
        )

    return jsonify({
        'message': 'COD settlement created',
        'id': settlement_id,
        'collected_amount': collected_amount,
        'courier_deductions': deductions,
        'net_payable': net_payable,
    }), 201


@shipments_bp.route('/cod-settlements/<int:settlement_id>/reconcile', methods=['POST'])
@token_required
@tenant_required
def reconcile_cod_settlement(current_user, settlement_id):
    role = (current_user.get('role') or '').lower()
    if role not in ('admin', 'staff'):
        return jsonify({'error': 'Only admin or staff can reconcile COD settlements'}), 403

    org_id = organization_id(current_user)
    settlement = query(
        "SELECT * FROM cod_settlements "
        "WHERE id=%s AND organization_id=%s",
        (settlement_id, org_id),
        fetchone=True,
    )
    if not settlement:
        return jsonify({'error': 'COD settlement not found'}), 404

    data = request.get_json(silent=True) or {}
    shipment_amounts = data.get('shipments') or {}
    lines = query(
        "SELECT id, shipment_id, cod_amount FROM cod_settlement_shipments "
        "WHERE organization_id=%s AND settlement_id=%s",
        (org_id, settlement_id),
    )
    collected_amount = 0
    for line in lines or []:
        collected = float(shipment_amounts.get(str(line['shipment_id']), line['cod_amount']) or 0)
        status = 'collected' if collected >= float(line['cod_amount'] or 0) else 'short'
        collected_amount += collected
        query(
            "UPDATE cod_settlement_shipments SET collected_amount=%s, status=%s "
            "WHERE id=%s AND organization_id=%s",
            (collected, status, line['id'], org_id),
            commit=True,
        )

    deductions = float(settlement['courier_deductions'] or 0)
    net_payable = round(collected_amount - deductions, 2)
    query(
        "UPDATE cod_settlements SET collected_amount=%s, net_payable=%s, status='reconciled', "
        "reconciled_by=%s, reconciled_at=NOW() "
        "WHERE id=%s AND organization_id=%s",
        (collected_amount, net_payable, current_user['id'], settlement_id, org_id),
        commit=True,
    )
    return jsonify({
        'message': 'COD settlement reconciled',
        'collected_amount': collected_amount,
        'net_payable': net_payable,
    })