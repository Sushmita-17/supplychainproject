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
    query("UPDATE shipments SET status=%s, actual_delivery=%s, notes=%s "
          "WHERE id=%s AND organization_id=%s",
          (d.get('status'), d.get('actual_delivery'), d.get('notes'), id, org_id), commit=True)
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