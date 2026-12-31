from functools import wraps
from flask import request, jsonify
import re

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
