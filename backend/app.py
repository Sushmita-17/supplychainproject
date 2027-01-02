import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / '.env')

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from config import get_required_env
from middleware import secure_headers, ip_filter
from swagger_config import SWAGGER_CONFIG, SWAGGER_PATHS
from monitoring import configure_monitoring

from routes.auth import auth_bp
from routes.dashboard import dashboard_bp
from routes.inventory import inventory_bp
from routes.sales import sales_bp
from routes.purchases import purchases_bp
from routes.suppliers import suppliers_bp
from routes.customers import customers_bp
from routes.orders import orders_bp
from routes.shipments import shipments_bp
from routes.payments import payments_bp
from routes.notifications import notifications_bp
from routes.invoices import invoices_bp
from routes.finance import finance_bp
from routes.forecast import forecast_bp
from routes.reports import reports_bp
from routes.users import users_bp
from routes.chat import chat_bp
from routes.feedback import feedback_bp
from routes.settings import settings_bp
from routes.rag import rag_bp
from routes.vendors import vendors_bp
from routes.ai import ai_bp
from routes.agents import agents_bp
from routes.mcp import mcp_bp
from routes.security import security_bp
from routes.rfq import rfq_bp

app = Flask(__name__)
app.config['SECRET_KEY'] = get_required_env('FLASK_SECRET_KEY')
app.config['PROPAGATE_EXCEPTIONS'] = False
app.url_map.strict_slashes = False
configure_monitoring(app)

# ── CORS: allow configured origins on all /api/* routes ──
raw_origins = get_required_env('CORS_ORIGINS')
allowed_origins = [o.strip() for o in raw_origins.split(',') if o.strip()]

CORS(app,
     resources={r"/api/*": {"origins": allowed_origins}},
     supports_credentials=True,
     allow_headers=["Content-Type", "Authorization"],
     methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"])

# ── Handle OPTIONS preflight globally BEFORE auth decorators run ──
@app.before_request
def handle_options():
    if request.method == 'OPTIONS':
        origin = request.headers.get('Origin', '')
        response = jsonify({})
        if origin in allowed_origins:
            response.headers['Access-Control-Allow-Origin'] = origin
            response.headers['Access-Control-Allow-Credentials'] = 'true'
        response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
        response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS'
        return response, 200

# ── Register all blueprints ──
blueprints = [
    (auth_bp,          '/api/auth'),
    (dashboard_bp,     '/api/dashboard'),
    (inventory_bp,     '/api/inventory'),
    (sales_bp,         '/api/sales'),
    (purchases_bp,     '/api/purchases'),
    (suppliers_bp,     '/api/suppliers'),
    (customers_bp,     '/api/customers'),
    (orders_bp,        '/api/orders'),
    (shipments_bp,     '/api/shipments'),
    (payments_bp,      '/api/payments'),
    (notifications_bp, '/api/notifications'),
    (invoices_bp,      '/api/invoices'),
    (finance_bp,       '/api/finance'),
    (forecast_bp,      '/api/forecast'),
    (reports_bp,       '/api/reports'),
    (users_bp,         '/api/users'),
    (chat_bp,          '/api/chat'),
    (feedback_bp,      '/api/feedback'),
    (settings_bp,      '/api/settings'),
    (rag_bp,           '/api/rag'),
    (vendors_bp,       '/api/vendors'),
    (ai_bp,            '/api/ai'),
    (agents_bp,        '/api/agents'),
    (mcp_bp,           '/api/mcp'),
    (security_bp,      '/api/security'),
    (rfq_bp,           '/api/rfq'),
]

for bp, prefix in blueprints:
    app.register_blueprint(bp, url_prefix=prefix)

# ── Root endpoint ──
@app.route('/')
@secure_headers
@ip_filter
def index():
    return {'message': 'SCM API running', 'status': 'ok'}

# ── Health check endpoint ──
@app.route('/api/health')
def health():
    return jsonify({
        'status': 'healthy',
        'message': 'Server is running',
        'dependencies': {
            'database': 'configured',
        },
    })


@app.route('/api/ready')
def readiness():
    checks = {}
    healthy = True
    try:
        from db import query
        query("SELECT 1", fetchone=True)
        checks['database'] = 'ok'
    except Exception as error:
        checks['database'] = 'error'
        healthy = False
        app.logger.error('readiness database check failed: %s', error)

    try:
        from middleware import redis_client
        if redis_client is not None:
            redis_client.ping()
            checks['redis'] = 'ok'
        else:
            checks['redis'] = 'memory_fallback'
    except Exception as error:
        checks['redis'] = 'error'
        healthy = False
        app.logger.error('readiness redis check failed: %s', error)

    return jsonify({
        'status': 'ready' if healthy else 'degraded',
        'checks': checks,
    }), 200 if healthy else 503

# ── Swagger UI endpoint ──
@app.route('/api/docs')
def swagger_ui():
    """Serve Swagger UI for interactive API documentation"""
    swagger_html = """
    <!DOCTYPE html>
    <html>
    <head>
        <title>SCM API Documentation</title>
        <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@4/swagger-ui.css" />
        <style>
            html { box-sizing: border-box; overflow: -moz-scrollbars-vertical; overflow-y: scroll; }
            *, *:before, *:after { box-sizing: inherit; }
            body { margin: 0; background: #fafafa; }
        </style>
    </head>
    <body>
        <div id="swagger-ui"></div>
        <script src="https://unpkg.com/swagger-ui-dist@4/swagger-ui-bundle.js"></script>
        <script>
            window.onload = function() {
                const spec = """ + str(SWAGGER_CONFIG).replace("'", '"') + """;
                spec.paths = """ + str(SWAGGER_PATHS).replace("'", '"') + """;
                const ui = SwaggerUIBundle({
                    spec: spec,
                    dom_id: '#swagger-ui',
                    deepLinking: true,
                    layouts: {
                        "BaseLayout": [ "StandaloneLayout" ]
                    },
                    plugins: [
                        SwaggerUIBundle.plugins.DownloadUrl
                    ],
                    presets: [
                        SwaggerUIBundle.presets.apis,
                        SwaggerUIBundle.SwaggerUIStandalonePreset
                    ]
                });
                window.ui = ui;
            }
        </script>
    </body>
    </html>
    """
    return swagger_html

# ── OpenAPI JSON endpoint ──
@app.route('/api/openapi.json')
def openapi_spec():
    """Serve OpenAPI specification as JSON"""
    spec = SWAGGER_CONFIG.copy()
    spec['paths'] = SWAGGER_PATHS
    return jsonify(spec)

# ── Error handlers ──
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Resource not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    host = os.getenv('FLASK_HOST', '0.0.0.0')
    port = int(os.getenv('FLASK_PORT', '5000'))
    debug = os.getenv('FLASK_DEBUG', 'false').lower() == 'true'
    print(f"[*] SCM Backend running on http://{host}:{port} (debug={debug})")
    app.run(debug=debug, host=host, port=port)