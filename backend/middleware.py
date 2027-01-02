import re
import os
import time
import hashlib
import hmac
import secrets
from functools import wraps
from collections import defaultdict
from datetime import datetime

from flask import request, jsonify, g


rate_limit_store = defaultdict(list)
api_keys = {}
audit_logs = []
redis_client = None
try:
    redis_url = os.getenv('REDIS_URL', '')
    if redis_url:
        import redis
        redis_client = redis.Redis.from_url(redis_url, decode_responses=True)
        redis_client.ping()
except Exception:
    redis_client = None
IP_WHITELIST = [item.strip() for item in os.getenv('IP_WHITELIST', '').split(',') if item.strip()]
IP_BLACKLIST = [item.strip() for item in os.getenv('IP_BLACKLIST', '').split(',') if item.strip()]


class RateLimiter:
    def __init__(self, max_requests=100, window_seconds=60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds

    def is_allowed(self, identifier):
        if redis_client is not None:
            try:
                key = f"ratelimit:{identifier}:{self.window_seconds}"
                pipe = redis_client.pipeline()
                pipe.incr(key)
                pipe.expire(key, self.window_seconds)
                count, _ = pipe.execute()
                return int(count) <= self.max_requests
            except Exception:
                pass
        now = time.time()
        window_start = now - self.window_seconds
        rate_limit_store[identifier] = [
            timestamp for timestamp in rate_limit_store[identifier]
            if timestamp > window_start
        ]
        if len(rate_limit_store[identifier]) >= self.max_requests:
            return False
        rate_limit_store[identifier].append(now)
        return True

    def get_remaining(self, identifier):
        if redis_client is not None:
            try:
                key = f"ratelimit:{identifier}:{self.window_seconds}"
                count = redis_client.get(key)
                return max(self.max_requests - int(count or 0), 0)
            except Exception:
                pass
        now = time.time()
        window_start = now - self.window_seconds
        rate_limit_store[identifier] = [
            timestamp for timestamp in rate_limit_store[identifier]
            if timestamp > window_start
        ]
        return self.max_requests - len(rate_limit_store[identifier])


def rate_limit(max_requests=100, window_seconds=60):
    limiter = RateLimiter(max_requests, window_seconds)

    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            identifier = request.remote_addr
            organization_id = None
            if hasattr(g, 'user') and g.user:
                organization_id = g.user.get('organization_id')
                identifier = f"user:{g.user.get('id', 'unknown')}"
            elif hasattr(g, 'api_key_data') and g.api_key_data:
                identifier = f"api-key:{g.api_key_data.get('user_id', 'unknown')}"
            else:
                identifier = f"ip:{request.remote_addr}"
            identifier = f"{organization_id or 'public'}:{identifier}:{request.method}:{request.endpoint}"
            if not limiter.is_allowed(identifier):
                return jsonify({'error': 'Rate limit exceeded', 'retry_after': window_seconds}), 429
            response = f(*args, **kwargs)
            if hasattr(response, 'headers'):
                response.headers['X-RateLimit-Limit'] = str(max_requests)
                response.headers['X-RateLimit-Remaining'] = str(limiter.get_remaining(identifier))
                response.headers['X-RateLimit-Reset'] = str(int(time.time() + window_seconds))
            return response
        return decorated_function
    return decorator


class APIKeyManager:
    @staticmethod
    def generate_api_key(user_id, permissions=None):
        key = f"scm_{secrets.token_urlsafe(32)}"
        key_hash = hashlib.sha256(key.encode()).hexdigest()
        api_keys[key_hash] = {
            'user_id': user_id,
            'permissions': permissions or ['read', 'write'],
            'created_at': datetime.now().isoformat(),
            'is_active': True,
        }
        return key

    @staticmethod
    def validate_api_key(key):
        if not key:
            return None
        key_hash = hashlib.sha256(key.encode()).hexdigest()
        key_data = api_keys.get(key_hash)
        return key_data if key_data and key_data['is_active'] else None

    @staticmethod
    def revoke_api_key(key):
        key_hash = hashlib.sha256(key.encode()).hexdigest()
        if key_hash in api_keys:
            api_keys[key_hash]['is_active'] = False
            return True
        return False


def require_api_key(f):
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
    @staticmethod
    def log(event_type, user_id=None, organization_id=None, action='unknown',
            resource_type=None, resource_id=None, details=None, ip_address=None,
            success=True):
        log_entry = {
            'timestamp': datetime.now().isoformat(),
            'event_type': event_type,
            'user_id': user_id,
            'organization_id': organization_id,
            'action': action,
            'resource_type': resource_type,
            'resource_id': str(resource_id) if resource_id is not None else None,
            'details': details,
            'ip_address': ip_address or request.remote_addr,
            'user_agent': request.headers.get('User-Agent'),
            'endpoint': request.endpoint,
            'success': success,
        }
        audit_logs.append(log_entry)
        if len(audit_logs) > 1000:
            audit_logs.pop(0)
        try:
            from db import query
            import json
            query(
                "INSERT INTO audit_logs "
                "(organization_id, user_id, event_type, action, resource_type, "
                "resource_id, ip_address, user_agent, endpoint, details, success) "
                "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)",
                (
                    organization_id,
                    user_id,
                    event_type,
                    action,
                    resource_type,
                    log_entry['resource_id'],
                    log_entry['ip_address'],
                    log_entry['user_agent'],
                    log_entry['endpoint'],
                    json.dumps(details, default=str) if details is not None else None,
                    1 if success else 0,
                ),
                commit=True,
            )
        except Exception:
            pass
        return log_entry

    @staticmethod
    def get_logs(limit=100):
        try:
            from db import query
            rows = query(
                "SELECT id, organization_id, user_id, event_type, action, "
                "resource_type, resource_id, ip_address, user_agent, endpoint, "
                "details, success, created_at "
                "FROM audit_logs ORDER BY created_at DESC LIMIT %s",
                (limit,),
            )
            if rows:
                return rows
        except Exception:
            pass
        return audit_logs[-limit:]


def audit_log(event_type):
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            user_id = None
            organization_id = None
            if hasattr(g, 'user') and g.user:
                user_id = g.user.get('id')
                organization_id = g.user.get('organization_id')
            AuditLogger.log(
                event_type,
                user_id=user_id,
                organization_id=organization_id,
                action=request.method.lower(),
                resource_type=request.endpoint,
                resource_id=kwargs.get('id') or kwargs.get('return_id') or kwargs.get('rfq_id'),
                details={'function': f.__name__, 'path': request.path},
                ip_address=request.remote_addr,
            )
            try:
                return f(*args, **kwargs)
            except Exception as error:
                AuditLogger.log(
                    f"{event_type}_error",
                    user_id=user_id,
                    organization_id=organization_id,
                    action=request.method.lower(),
                    resource_type=request.endpoint,
                    resource_id=kwargs.get('id'),
                    details={'function': f.__name__, 'error': str(error), 'path': request.path},
                    ip_address=request.remote_addr,
                    success=False,
                )
                raise
        return decorated_function
    return decorator


class IPFilter:
    @staticmethod
    def is_allowed(ip_address):
        if IP_BLACKLIST and ip_address in IP_BLACKLIST:
            return False
        if IP_WHITELIST:
            return ip_address in IP_WHITELIST
        return True


def ip_filter(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        ip_address = request.remote_addr
        if not IPFilter.is_allowed(ip_address):
            AuditLogger.log('ip_blocked', details={'ip': ip_address}, ip_address=ip_address)
            return jsonify({'error': 'IP address not allowed'}), 403
        return f(*args, **kwargs)
    return decorated_function


class SecureHeaders:
    @staticmethod
    def add_headers(response):
        headers = {
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
            'Content-Security-Policy': "default-src 'self'",
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
        }
        for header, value in headers.items():
            response.headers[header] = value
        return response


def secure_headers(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        return SecureHeaders.add_headers(f(*args, **kwargs))
    return decorated_function

def validate_input(data, required_fields):
    """Validate required fields in request data"""
    errors = []
    for field in required_fields:
        if field not in data or not data[field]:
            errors.append(f"{field} is required")
    return errors

def validate_email(email):
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def validate_phone(phone):
    """Validate phone number format"""
    pattern = r'^[\d\s\-\+\(\)]{10,20}$'
    return re.match(pattern, phone) is not None

def sanitize_string(value):
    """Sanitize string input to prevent XSS"""
    if not isinstance(value, str):
        return value
    value = value.replace('<', '&lt;').replace('>', '&gt;')
    value = value.replace('"', '&quot;').replace("'", '&#x27;')
    return value.strip()

def validation_middleware(required_fields=None):
    """Decorator for input validation"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if not request.is_json:
                return jsonify({'error': 'Content-Type must be application/json'}), 400
            
            data = request.get_json()
            
            if required_fields:
                errors = validate_input(data, required_fields)
                if errors:
                    return jsonify({'error': 'Validation failed', 'details': errors}), 400
            
            if isinstance(data, dict):
                for key, value in data.items():
                    if isinstance(value, str):
                        data[key] = sanitize_string(value)
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator
