import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from auth_helper import token_required
from middleware import APIKeyManager, AuditLogger, rate_limit, audit_log

security_bp = Blueprint('security', __name__)

@security_bp.route('/api-keys', methods=['POST'])
@token_required
@rate_limit(max_requests=10, window_seconds=60)
@audit_log('api_key_generation')
def generate_api_key(current_user):
    """Generate a new API key for a user"""
    data = request.json
    user_id = data.get('user_id') or current_user.get('id')
    permissions = data.get('permissions', ['read', 'write'])
    
    api_key = APIKeyManager.generate_api_key(user_id, permissions)
    
    return jsonify({
        'api_key': api_key,
        'user_id': user_id,
        'permissions': permissions,
        'message': 'API key generated. Store it securely as it will not be shown again.'
    }), 201

@security_bp.route('/api-keys/validate', methods=['POST'])
@rate_limit(max_requests=50, window_seconds=60)
def validate_api_key():
    """Validate an API key"""
    data = request.json
    api_key = data.get('api_key')
    
    if not api_key:
        return jsonify({'error': 'API key required'}), 400
    
    key_data = APIKeyManager.validate_api_key(api_key)
    
    if not key_data:
        return jsonify({'valid': False}), 200
    
    return jsonify({
        'valid': True,
        'user_id': key_data['user_id'],
        'permissions': key_data['permissions']
    })

@security_bp.route('/api-keys/revoke', methods=['POST'])
@token_required
@rate_limit(max_requests=10, window_seconds=60)
@audit_log('api_key_revocation')
def revoke_api_key(current_user):
    """Revoke an API key"""
    data = request.json
    api_key = data.get('api_key')
    
    if not api_key:
        return jsonify({'error': 'API key required'}), 400
    
    success = APIKeyManager.revoke_api_key(api_key)
    
    if success:
        return jsonify({'message': 'API key revoked successfully'})
    else:
        return jsonify({'error': 'API key not found'}), 404

@security_bp.route('/audit-logs', methods=['GET'])
@token_required
@rate_limit(max_requests=30, window_seconds=60)
def get_audit_logs(current_user):
    """Get audit logs (admin only)"""
    if current_user.get('role') != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    limit = request.args.get('limit', 100, type=int)
    logs = AuditLogger.get_logs(limit)
    
    return jsonify({'logs': logs, 'count': len(logs)})

@security_bp.route('/security-status', methods=['GET'])
@token_required
def get_security_status(current_user):
    """Get security system status"""
    from middleware import rate_limit_store, api_keys, audit_logs, IP_WHITELIST, IP_BLACKLIST
    
    return jsonify({
        'rate_limit_active': True,
        'rate_limit_entries': len(rate_limit_store),
        'api_keys_count': len(api_keys),
        'audit_logs_count': len(audit_logs),
        'ip_whitelist_enabled': len(IP_WHITELIST) > 0,
        'ip_blacklist_enabled': len(IP_BLACKLIST) > 0,
        'secure_headers_enabled': True,
        'request_signing_enabled': os.getenv('REQUEST_SIGNING_SECRET') is not None
    })
