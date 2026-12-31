"""
Security Module for Supply Chain Management System
Includes rate limiting, API key management, secure headers, audit logging
"""

import time
import hashlib
import hmac
import secrets
from functools import wraps
from flask import request, jsonify, g
from collections import defaultdict
from datetime import datetime
import os
import json

# Rate limiting storage (in production, use Redis)
rate_limit_store = defaultdict(list)

# API key storage (in production, use database)
api_keys = {
    # Format: key_hash: {user_id, permissions, created_at}
}

# Audit log storage
audit_logs = []

# IP whitelist/blacklist
IP_WHITELIST = os.getenv('IP_WHITELIST', '').split(',') if os.getenv('IP_WHITELIST') else []
IP_BLACKLIST = os.getenv('IP_BLACKLIST', '').split(',') if os.getenv('IP_BLACKLIST') else []


class RateLimiter:
    """Rate limiting middleware"""
    
    def __init__(self, max_requests=100, window_seconds=60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
    
    def is_allowed(self, identifier):
        """Check if request is allowed based on rate limit"""
        now = time.time()
        window_start = now - self.window_seconds
        
        # Clean old requests
        rate_limit_store[identifier] = [
            timestamp for timestamp in rate_limit_store[identifier]
            if timestamp > window_start
        ]
        
        # Check if under limit
        if len(rate_limit_store[identifier]) >= self.max_requests:
            return False
        
        # Add current request
        rate_limit_store[identifier].append(now)
        return True
    
    def get_remaining(self, identifier):
        """Get remaining requests for identifier"""
        now = time.time()
        window_start = now - self.window_seconds
        rate_limit_store[identifier] = [
            timestamp for timestamp in rate_limit_store[identifier]
            if timestamp > window_start
        ]
        return self.max_requests - len(rate_limit_store[identifier])


def rate_limit(max_requests=100, window_seconds=60):
    """Decorator for rate limiting"""
    limiter = RateLimiter(max_requests, window_seconds)
    
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Use IP address or user ID as identifier
            identifier = request.remote_addr
            if hasattr(g, 'user') and g.user:
                identifier = f"user_{g.user.get('id', identifier)}"
            
            if not limiter.is_allowed(identifier):
                return jsonify({
                    'error': 'Rate limit exceeded',
                    'retry_after': window_seconds
                }), 429
            
            # Add rate limit headers
            response = f(*args, **kwargs)
            if hasattr(response, 'headers'):
                response.headers['X-RateLimit-Limit'] = str(max_requests)
                response.headers['X-RateLimit-Remaining'] = str(limiter.get_remaining(identifier))
                response.headers['X-RateLimit-Reset'] = str(int(time.time() + window_seconds))
            
            return response
        return decorated_function
    return decorator


class APIKeyManager:
    """API key management"""
    
    @staticmethod
    def generate_api_key(user_id, permissions=None):
        """Generate a new API key"""
        key = f"scm_{secrets.token_urlsafe(32)}"
        key_hash = hashlib.sha256(key.encode()).hexdigest()
        
        api_keys[key_hash] = {
            'user_id': user_id,
            'permissions': permissions or ['read', 'write'],
            'created_at': datetime.now().isoformat(),
            'is_active': True
        }
        
        return key
    
    @staticmethod
    def validate_api_key(key):
        """Validate an API key"""
        if not key:
            return None
        
        key_hash = hashlib.sha256(key.encode()).hexdigest()
        key_data = api_keys.get(key_hash)
        
        if not key_data or not key_data['is_active']:
            return None
        
        return key_data
    
    @staticmethod
    def revoke_api_key(key):
        """Revoke an API key"""
        key_hash = hashlib.sha256(key.encode()).hexdigest()
        if key_hash in api_keys:
            api_keys[key_hash]['is_active'] = False
            return True
        return False


def require_api_key(f):
    """Decorator to require API key authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        api_key = request.headers.get('X-API-Key')
        
        if not api_key:
            return jsonify({'error': 'API key required'}), 401
        
        key_data = APIKeyManager.validate_api_key(api_key)
        
        if not key_data:
            return jsonify({'error': 'Invalid or expired API key'}), 401
        
        g.api_key_data = key_data
        return f(*args, **kwargs)
    return decorated_function


class AuditLogger:
    """Audit logging for security events"""
    
    @staticmethod
    def log(event_type, user_id=None, details=None, ip_address=None):
        """Log a security event"""
        log_entry = {
            'timestamp': datetime.now().isoformat(),
            'event_type': event_type,
            'user_id': user_id,
            'details': details,
            'ip_address': ip_address or request.remote_addr,
            'user_agent': request.headers.get('User-Agent'),
            'endpoint': request.endpoint
        }
        audit_logs.append(log_entry)
        
        # Keep only last 1000 logs
        if len(audit_logs) > 1000:
            audit_logs.pop(0)
        
        # In production, write to file or database
        return log_entry
    
    @staticmethod
    def get_logs(limit=100):
        """Get recent audit logs"""
        return audit_logs[-limit:]


def audit_log(event_type):
    """Decorator to automatically log function calls"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Get user ID if available
            user_id = None
            if hasattr(g, 'user') and g.user:
                user_id = g.user.get('id')
            
            # Log before execution
            AuditLogger.log(
                event_type=event_type,
                user_id=user_id,
                details={'function': f.__name__, 'args': str(args)[:200]},
                ip_address=request.remote_addr
            )
            
            try:
                result = f(*args, **kwargs)
                return result
            except Exception as e:
                AuditLogger.log(
                    event_type=f"{event_type}_error",
                    user_id=user_id,
                    details={'function': f.__name__, 'error': str(e)},
                    ip_address=request.remote_addr
                )
                raise
        return decorated_function
    return decorator


class IPFilter:
    """IP whitelist/blacklist filtering"""
    
    @staticmethod
    def is_allowed(ip_address):
        """Check if IP is allowed"""
        # Check blacklist first
        if IP_BLACKLIST and ip_address in IP_BLACKLIST:
            return False
        
        # If whitelist is configured, only allow whitelisted IPs
        if IP_WHITELIST:
            return ip_address in IP_WHITELIST
        
        # If no whitelist, allow all
        return True


def ip_filter(f):
    """Decorator to filter by IP"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        ip_address = request.remote_addr
        
        if not IPFilter.is_allowed(ip_address):
            AuditLogger.log(
                event_type='ip_blocked',
                details={'ip': ip_address},
                ip_address=ip_address
            )
            return jsonify({'error': 'IP address not allowed'}), 403
        
        return f(*args, **kwargs)
    return decorated_function


class SecureHeaders:
    """Secure HTTP headers middleware"""
    
    @staticmethod
    def add_headers(response):
        """Add security headers to response"""
        headers = {
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'X-XSS-Protection': '1; mode=block',
            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
            'Content-Security-Policy': "default-src 'self'",
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Permissions-Policy': 'geolocation=(), microphone=(), camera=()'
        }
        
        for header, value in headers.items():
            response.headers[header] = value
        
        return response


def secure_headers(f):
    """Decorator to add secure headers"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        response = f(*args, **kwargs)
        return SecureHeaders.add_headers(response)
    return decorated_function


class RequestSigner:
    """Request signing for API integrity"""
    
    @staticmethod
    def sign_request(data, secret_key):
        """Sign request data with HMAC"""
        if isinstance(data, dict):
            data = json.dumps(data, sort_keys=True)
        
        signature = hmac.new(
            secret_key.encode(),
            data.encode(),
            hashlib.sha256
        ).hexdigest()
        
        return signature
    
    @staticmethod
    def verify_signature(data, signature, secret_key):
        """Verify request signature"""
        expected_signature = RequestSigner.sign_request(data, secret_key)
        return hmac.compare_digest(expected_signature, signature)


def require_signature(f):
    """Decorator to require request signature verification"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        signature = request.headers.get('X-Signature')
        timestamp = request.headers.get('X-Timestamp')
        secret_key = os.getenv('REQUEST_SIGNING_SECRET', 'default_secret')
        
        if not signature or not timestamp:
            return jsonify({'error': 'Signature and timestamp required'}), 401
        
        # Check timestamp (prevent replay attacks, 5 minute window)
        try:
            request_time = int(timestamp)
            if abs(time.time() - request_time) > 300:
                return jsonify({'error': 'Request timestamp too old'}), 401
        except ValueError:
            return jsonify({'error': 'Invalid timestamp'}), 401
        
        # Verify signature
        request_data = request.get_json() if request.is_json else {}
        if not RequestSigner.verify_signature(request_data, signature, secret_key):
            AuditLogger.log(
                event_type='signature_verification_failed',
                details={'ip': request.remote_addr},
                ip_address=request.remote_addr
            )
            return jsonify({'error': 'Invalid signature'}), 401
        
        return f(*args, **kwargs)
    return decorated_function


class PasswordManager:
    """Password hashing and verification"""
    
    @staticmethod
    def hash_password(password):
        """Hash password using SHA-256 (in production, use bcrypt)"""
        salt = secrets.token_hex(16)
        hashed = hashlib.sha256((password + salt).encode()).hexdigest()
        return f"{salt}${hashed}"
    
    @staticmethod
    def verify_password(password, hashed_password):
        """Verify password against hash"""
        try:
            salt, hashed = hashed_password.split('$')
            computed_hash = hashlib.sha256((password + salt).encode()).hexdigest()
            return hmac.compare_digest(computed_hash, hashed)
        except:
            return False


class CSRFProtection:
    """CSRF protection for forms"""
    
    @staticmethod
    def generate_token():
        """Generate CSRF token"""
        return secrets.token_urlsafe(32)
    
    @staticmethod
    def verify_token(token, session_token):
        """Verify CSRF token"""
        return hmac.compare_digest(token, session_token)
