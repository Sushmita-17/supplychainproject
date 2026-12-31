import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from auth_helper import token_required
from ai_vendor_scoring import VendorRiskScorer, VendorRecommender, VendorAnalytics

ai_bp = Blueprint('ai', __name__)

@ai_bp.route('/vendor-risk-scores', methods=['GET'])
@token_required
def get_vendor_risk_scores(current_user):
    """Get AI-calculated risk scores for all vendors"""
    scorer = VendorRiskScorer()
    scored_vendors = scorer.score_all_vendors()
    return jsonify({'items': scored_vendors})

@ai_bp.route('/vendor/<int:vendor_id>/risk-score', methods=['GET'])
@token_required
def get_vendor_risk_score(current_user, vendor_id):
    """Get AI risk score for specific vendor"""
    from db import query
    vendor = query("SELECT * FROM vendors WHERE id = %s AND is_active = TRUE", (vendor_id,), fetchone=True)
    if not vendor:
        return jsonify({'error': 'Vendor not found'}), 404
    
    from datetime import datetime
    if isinstance(vendor.get('created_at'), str):
        vendor['created_at'] = datetime.strptime(vendor['created_at'], '%Y-%m-%d %H:%M:%S')
    
    scorer = VendorRiskScorer()
    risk_score = scorer.calculate_risk_score(vendor)
    risk_level = scorer.get_risk_level(risk_score)
    
    return jsonify({
        'vendor_id': vendor_id,
        'vendor_number': vendor['vendor_number'],
        'company_name': vendor['company_name'],
        'risk_score': risk_score,
        'risk_level': risk_level
    })

@ai_bp.route('/vendor-recommendations', methods=['POST'])
@token_required
def get_vendor_recommendations(current_user):
    """Get AI-powered vendor recommendations"""
    criteria = request.json or {}
    recommender = VendorRecommender()
    recommendations = recommender.recommend_vendors(criteria)
    return jsonify({'items': recommendations})

@ai_bp.route('/vendor-insights', methods=['GET'])
@token_required
def get_vendor_insights(current_user):
    """Get AI-generated vendor insights"""
    analytics = VendorAnalytics()
    insights = analytics.get_vendor_insights()
    return jsonify(insights)

@ai_bp.route('/vendor/<int:vendor_id>/predict-performance', methods=['GET'])
@token_required
def predict_vendor_performance(current_user, vendor_id):
    """Predict vendor performance using AI model"""
    from db import query
    vendor = query("SELECT * FROM vendors WHERE id = %s AND is_active = TRUE", (vendor_id,), fetchone=True)
    if not vendor:
        return jsonify({'error': 'Vendor not found'}), 404
    
    scorer = VendorRiskScorer()
    risk_score = scorer.calculate_risk_score(vendor)
    
    # Simulated performance prediction
    predicted_on_time_delivery = max(0, 100 - risk_score * 0.5)
    predicted_quality_acceptance = max(0, 100 - risk_score * 0.3)
    predicted_order_accuracy = max(0, 100 - risk_score * 0.2)
    
    overall_score = (predicted_on_time_delivery + predicted_quality_acceptance + predicted_order_accuracy) / 3
    
    return jsonify({
        'vendor_id': vendor_id,
        'company_name': vendor['company_name'],
        'predictions': {
            'on_time_delivery_rate': round(predicted_on_time_delivery, 2),
            'quality_acceptance_rate': round(predicted_quality_acceptance, 2),
            'order_accuracy_rate': round(predicted_order_accuracy, 2),
            'overall_performance_score': round(overall_score, 2)
        },
        'confidence': 0.85
    })
