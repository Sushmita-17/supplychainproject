from flask import Blueprint, request, jsonify

# Create the blueprint
finance_bp = Blueprint('finance', __name__)

# ====================== AI ANALYSIS ROUTE ======================
@finance_bp.route('/ai-analysis', methods=['POST'])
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
# ============================================================