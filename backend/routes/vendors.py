import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from db import query
from auth_helper import token_required

vendors_bp = Blueprint('vendors', __name__)

@vendors_bp.route('/', methods=['GET'])
@token_required
def get_all_vendors(current_user):
    status = request.args.get('status')
    search = request.args.get('search')
    
    where_clauses = ["is_active = TRUE"]
    params = []
    
    if status:
        where_clauses.append("vendor_status = %s")
        params.append(status)
    if search:
        where_clauses.append("(company_name LIKE %s OR vendor_number LIKE %s)")
        params.extend([f"%{search}%", f"%{search}%"])
    
    where_sql = " AND ".join(where_clauses)
    
    sql = f"SELECT * FROM vendors WHERE {where_sql} ORDER BY created_at DESC"
    items = query(sql, params)
    
    return jsonify({'items': items, 'total': len(items)})

@vendors_bp.route('/<int:vendor_id>', methods=['GET'])
@token_required
def get_vendor(current_user, vendor_id):
    vendor = query("SELECT * FROM vendors WHERE id = %s AND is_active = TRUE", (vendor_id,), fetchone=True)
    if not vendor:
        return jsonify({'error': 'Vendor not found'}), 404
    return jsonify(vendor)

@vendors_bp.route('/', methods=['POST'])
@token_required
def create_vendor(current_user):
    data = request.json
    
    if not data.get('company_name'):
        return jsonify({'error': 'Company name is required'}), 400
    
    last_vendor = query("SELECT vendor_number FROM vendors ORDER BY CAST(vendor_number AS UNSIGNED) DESC LIMIT 1", fetchone=True)
    if last_vendor and last_vendor['vendor_number']:
        next_num = int(last_vendor['vendor_number']) + 1
    else:
        next_num = 1000001
    
    vendor_number = str(next_num)
    
    vendor_id = query("""
        INSERT INTO vendors (vendor_number, company_name, legal_form, tax_id, primary_contact_name, 
                            primary_contact_email, primary_contact_phone, city, country, vendor_group, 
                            payment_terms, currency, lead_time_days, quality_rating, vendor_status, 
                            approval_status, risk_level)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        vendor_number, data.get('company_name'), data.get('legal_form'), data.get('tax_id'),
        data.get('primary_contact_name'), data.get('primary_contact_email'), data.get('primary_contact_phone'),
        data.get('city'), data.get('country', 'US'), data.get('vendor_group', 'Material'),
        data.get('payment_terms', 'Net 30'), data.get('currency', 'USD'), data.get('lead_time_days', 7),
        data.get('quality_rating', 0), data.get('vendor_status', 'Prospect'),
        data.get('approval_status', 'Draft'), data.get('risk_level', 'Medium')
    ), commit=True)
    
    return jsonify({'message': 'Vendor created', 'vendor_id': vendor_id, 'vendor_number': vendor_number}), 201

@vendors_bp.route('/<int:vendor_id>', methods=['PUT'])
@token_required
def update_vendor(current_user, vendor_id):
    data = request.json
    
    current_vendor = query("SELECT * FROM vendors WHERE id = %s", (vendor_id,), fetchone=True)
    if not current_vendor:
        return jsonify({'error': 'Vendor not found'}), 404
    
    set_clauses = []
    params = []
    for field in ['company_name', 'legal_form', 'tax_id', 'primary_contact_name', 'primary_contact_email', 
                  'primary_contact_phone', 'city', 'country', 'vendor_group', 'payment_terms', 
                  'currency', 'lead_time_days', 'quality_rating', 'vendor_status', 'approval_status', 'risk_level']:
        if field in data:
            set_clauses.append(f"{field} = %s")
            params.append(data[field])
    
    if set_clauses:
        params.append(vendor_id)
        query(f"UPDATE vendors SET {', '.join(set_clauses)} WHERE id = %s", params, commit=True)
    
    return jsonify({'message': 'Vendor updated'})

@vendors_bp.route('/<int:vendor_id>', methods=['DELETE'])
@token_required
def delete_vendor(current_user, vendor_id):
    query("UPDATE vendors SET is_active = FALSE WHERE id = %s", (vendor_id,), commit=True)
    return jsonify({'message': 'Vendor deleted'})

@vendors_bp.route('/<int:vendor_id>/contacts', methods=['POST'])
@token_required
def add_vendor_contact(current_user, vendor_id):
    data = request.json
    contact_id = query("INSERT INTO vendor_contacts (vendor_id, contact_name, email, phone) VALUES (%s,%s,%s,%s)",
                      (vendor_id, data.get('contact_name'), data.get('email'), data.get('phone')), commit=True)
    return jsonify({'message': 'Contact added', 'contact_id': contact_id}), 201

@vendors_bp.route('/<int:vendor_id>/contacts', methods=['GET'])
@token_required
def get_vendor_contacts(current_user, vendor_id):
    contacts = query("SELECT * FROM vendor_contacts WHERE vendor_id = %s", (vendor_id,))
    return jsonify({'items': contacts})

@vendors_bp.route('/<int:vendor_id>/approve', methods=['POST'])
@token_required
def approve_vendor(current_user, vendor_id):
    query("UPDATE vendors SET vendor_status = 'Active', approval_status = 'Approved' WHERE id = %s", (vendor_id,), commit=True)
    return jsonify({'message': 'Vendor approved'})

@vendors_bp.route('/<int:vendor_id>/reject', methods=['POST'])
@token_required
def reject_vendor(current_user, vendor_id):
    query("UPDATE vendors SET vendor_status = 'Blocked', approval_status = 'Rejected' WHERE id = %s", (vendor_id,), commit=True)
    return jsonify({'message': 'Vendor rejected'})
