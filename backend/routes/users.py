# routes/users.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash
from db import query
from auth_helper import token_required

users_bp = Blueprint('users', __name__)

@users_bp.route('/', methods=['GET'])
@token_required
def get_all():
    items = query("SELECT id,username,email,role,full_name,phone,department,position,is_active,created_at FROM users ORDER BY id DESC")
    return jsonify({'items': items, 'total': len(items)})

@users_bp.route('/<int:id>', methods=['GET'])
@token_required
def get_one(id):
    item = query("SELECT id,username,email,role,full_name,phone,department,position,is_active FROM users WHERE id=%s", (id,), fetchone=True)
    if not item: return jsonify({'error': 'Not found'}), 404
    return jsonify(item)

@users_bp.route('/<int:id>', methods=['PUT'])
@token_required
def update(id):
    d = request.json
    query("""
        UPDATE users SET full_name=%s, email=%s, phone=%s,
        department=%s, position=%s, role=%s, is_active=%s WHERE id=%s
    """, (
        d.get('full_name'), d.get('email'), d.get('phone'),
        d.get('department'), d.get('position'), d.get('role'),
        d.get('is_active', 1), id
    ), commit=True)
    return jsonify({'message': 'Updated'})

@users_bp.route('/<int:id>/password', methods=['PUT'])
@token_required
def change_password(id):
    d = request.json
    if not d.get('password'): return jsonify({'error': 'Password required'}), 400
    hashed = generate_password_hash(d['password'])
    query("UPDATE users SET password_hash=%s WHERE id=%s", (hashed, id), commit=True)
    return jsonify({'message': 'Password updated'})

@users_bp.route('/<int:id>', methods=['DELETE'])
@token_required
def delete(id):
    query("UPDATE users SET is_active=0 WHERE id=%s", (id,), commit=True)
    return jsonify({'message': 'User deactivated'})
