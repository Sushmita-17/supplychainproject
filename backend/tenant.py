from functools import wraps

from flask import jsonify


def organization_id(current_user):
    organization_id = current_user.get('organization_id')
    if not organization_id:
        raise ValueError('Organization context is required')
    return organization_id


def tenant_required(f):
    @wraps(f)
    def decorated(current_user, *args, **kwargs):
        try:
            organization_id(current_user)
        except ValueError as error:
            return jsonify({'error': str(error)}), 403
        return f(current_user, *args, **kwargs)
    return decorated
