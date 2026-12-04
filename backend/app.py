from flask import Flask, request, jsonify
from flask_cors import CORS
from seed_demo_users import seed_demo_users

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

app = Flask(__name__)
app.config['SECRET_KEY'] = 'scm_secret_key_2025'
app.config['PROPAGATE_EXCEPTIONS'] = False
app.url_map.strict_slashes = False

# ── CORS: allow all origins on all /api/* routes ──
CORS(app,
     resources={r"/api/*": {"origins": "*"}},
     supports_credentials=True,
     allow_headers=["Content-Type", "Authorization"],
     methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"])

# ── Handle OPTIONS preflight globally BEFORE auth decorators run ──
@app.before_request
def handle_options():
    if request.method == 'OPTIONS':
        response = jsonify({})
        response.headers['Access-Control-Allow-Origin']  = '*'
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
]

for bp, prefix in blueprints:
    app.register_blueprint(bp, url_prefix=prefix)

# ── Root endpoint ──
@app.route('/')
def index():
    return {'message': 'SCM API running', 'status': 'ok'}

# ── Health check endpoint ──
@app.route('/api/health')
def health():
    return jsonify({'status': 'healthy', 'message': 'Server is running'})

# ── Error handlers ──
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Resource not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    try:
        seed_demo_users()
        print("[*] Demo accounts ready: demo_admin and demo_staff")
    except Exception as error:
        print(f"[!] Demo accounts not initialized; check DB_* settings: {error}")
    print("[*] SCM Backend running on http://localhost:5000")
    print("[*] Available endpoints:")
    print("   - GET  /api/health")
    print("   - POST /api/auth/login")
    print("   - POST /api/auth/register")
    print("   - GET  /api/dashboard/")
    print("   - GET  /api/dashboard/admin")
    print("   - GET  /api/dashboard/supplier")
    print("   - GET  /api/dashboard/customer")
    print("   - GET  /api/settings/")
    print("   - PUT  /api/settings/profile")
    print("   - PUT  /api/settings/change-password")
    print("   - PUT  /api/settings/update")
    app.run(debug=True, host='0.0.0.0', port=5000)