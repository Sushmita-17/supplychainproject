import logging
import os
import time
from functools import wraps

from flask import g, request


class JsonRequestFormatter(logging.Formatter):
    def format(self, record):
        import json
        payload = {
            'level': record.levelname.lower(),
            'logger': record.name,
            'message': record.getMessage(),
            'timestamp': self.formatTime(record, '%Y-%m-%dT%H:%M:%S'),
        }
        extra = getattr(record, 'extra', None)
        if isinstance(extra, dict):
            payload.update(extra)
        return json.dumps(payload, default=str)


def configure_monitoring(app):
    sentry_dsn = os.getenv('SENTRY_DSN', '').strip()
    if sentry_dsn:
        try:
            import sentry_sdk
            from sentry_sdk.integrations.flask import FlaskIntegration
            sentry_sdk.init(
                dsn=sentry_dsn,
                environment=os.getenv('SENTRY_ENVIRONMENT', 'development'),
                integrations=[FlaskIntegration()],
                traces_sample_rate=float(os.getenv('SENTRY_TRACES_SAMPLE_RATE', '0.1')),
                send_default_pii=False,
            )
        except Exception as error:
            app.logger.warning('Sentry initialization failed: %s', error)

    handler = logging.StreamHandler()
    handler.setFormatter(JsonRequestFormatter())
    app.logger.handlers.clear()
    app.logger.addHandler(handler)
    app.logger.setLevel(os.getenv('LOG_LEVEL', 'INFO').upper())

    @app.before_request
    def start_request_timer():
        g.request_started_at = time.time()

    @app.after_request
    def log_request(response):
        duration_ms = round((time.time() - getattr(g, 'request_started_at', time.time())) * 1000, 2)
        app.logger.info(
            'http_request',
            extra={
                'extra': {
                    'method': request.method,
                    'path': request.path,
                    'status': response.status_code,
                    'duration_ms': duration_ms,
                    'ip': request.remote_addr,
                    'user_agent': request.headers.get('User-Agent'),
                }
            },
        )
        return response

    @app.errorhandler(Exception)
    def handle_unexpected_error(error):
        app.logger.exception(
            'unhandled_exception',
            extra={
                'extra': {
                    'method': request.method,
                    'path': request.path,
                    'ip': request.remote_addr,
                }
            },
        )
        if not hasattr(error, 'code') or error.code is None:
            from flask import jsonify
            return jsonify({'error': 'Internal server error'}), 500
        raise error
