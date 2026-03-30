from flask import Flask, request, jsonify
from flask_cors import CORS

# Import all blueprints
try:
    from routes.auth          import auth_bp
    from routes.dashboard     import dashboard_bp
    from routes.inventory     import inventory_bp
    from routes.sales         import sales_bp
    from routes.purchases     import purchases_bp
    from routes.suppliers     import suppliers_bp
    from routes.customers     import customers_bp
    from routes.orders        import orders_bp
    from routes.shipments     import shipments_bp
    from routes.payments      import payments_bp
    from routes.notifications import notifications_bp
    from routes.invoices      import invoices_bp
    from routes.finance       import finance_bp
    from routes.forecast      import forecast_bp
    from routes.reports       import reports_bp
    from routes.users         import users_bp
    from routes.chat          import chat_bp
    from routes.feedback      import feedback_bp
    from routes.settings      import settings_bp
except ImportError as e:
    print(f"Error importing blueprints: {e}")
    raise

app = Flask(__name__)
app.config['SECRET_KEY'] = 'scm_secret_key_2025'
app.url_map.strict_slashes = False

# Enable CORS for all /api routes
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

# Register all blueprints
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
]

for bp, prefix in blueprints:
    app.register_blueprint(bp, url_prefix=prefix)

@app.route('/')
def index():
    return {'message': 'SCM API running', 'status': 'ok'}

# ====================== AI ANALYSIS ENDPOINT ======================
@app.route('/api/finance/ai-analysis', methods=['POST'])
def ai_analysis():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data provided", "success": False}), 400
        
        # Import the analyze function
        from finance_ai import analyze_finance
        
        analysis_result = analyze_finance(data)
        
        return jsonify({
            "analysis": analysis_result,
            "success": True
        })
    
    except Exception as e:
        return jsonify({
            "error": str(e),
            "success": False
        }), 500
# ================================================================

if __name__ == '__main__':
    print("🚀 SCM Backend running on http://localhost:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)