"""
Procurement AI Agent
Intelligent procurement recommendations and vendor selection
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from agents.agent_framework import Agent
from db import query
from datetime import datetime

class ProcurementAgent(Agent):
    """AI Agent for intelligent procurement decisions"""
    
    def __init__(self):
        super().__init__(
            name="procurement",
            description="Provides intelligent procurement recommendations and vendor selection"
        )
        
        self.register_tool('analyze_vendor_performance', self._analyze_vendor_performance)
        self.register_tool('recommend_vendors', self._recommend_vendors)
        self.register_tool('optimize_purchase_order', self._optimize_purchase_order)
        self.register_tool('forecast_demand', self._forecast_demand)
    
    def execute(self, input_data: dict) -> dict:
        """Execute procurement workflow"""
        action = input_data.get('action', 'recommend')
        
        if action == 'recommend':
            return self._recommend_vendors_workflow(input_data)
        elif action == 'optimize':
            return self._optimize_order_workflow(input_data)
        elif action == 'forecast':
            return self._demand_forecast_workflow(input_data)
        else:
            return {'error': 'Unknown action'}
    
    def _recommend_vendors_workflow(self, input_data: dict) -> dict:
        """Recommend vendors for a procurement request"""
        requirements = input_data.get('requirements', {})
        
        # Get matching vendors
        recommendations = self.use_tool('recommend_vendors', requirements)
        
        # Analyze performance for top recommendations
        for rec in recommendations[:5]:
            performance = self.use_tool('analyze_vendor_performance', rec['vendor_id'])
            rec['performance_analysis'] = performance
        
        self.add_to_memory({
            'action': 'vendor_recommendation',
            'requirements': requirements,
            'recommendations_count': len(recommendations)
        })
        
        return {
            'requirements': requirements,
            'recommendations': recommendations,
            'total_candidates': len(recommendations)
        }
    
    def _optimize_order_workflow(self, input_data: dict) -> dict:
        """Optimize purchase order parameters"""
        vendor_id = input_data.get('vendor_id')
        quantity = input_data.get('quantity', 1)
        
        optimization = self.use_tool('optimize_purchase_order', {
            'vendor_id': vendor_id,
            'quantity': quantity
        })
        
        return optimization
    
    def _demand_forecast_workflow(self, input_data: dict) -> dict:
        """Generate demand forecast"""
        product_category = input_data.get('product_category')
        period = input_data.get('period', 'monthly')
        
        forecast = self.use_tool('forecast_demand', {
            'category': product_category,
            'period': period
        })
        
        return forecast
    
    def _analyze_vendor_performance(self, vendor_id: int) -> dict:
        """Analyze vendor performance metrics"""
        vendor = query("SELECT * FROM vendors WHERE id = %s", (vendor_id,), fetchone=True)
        if not vendor:
            return {'error': 'Vendor not found'}
        
        # Calculate performance metrics
        quality_score = vendor.get('quality_rating', 0) * 20  # Convert to 0-100
        lead_time_score = max(0, 100 - vendor.get('lead_time_days', 7) * 2)
        
        # Simulated metrics (in real system, would come from actual data)
        on_time_delivery = 85 + (vendor.get('quality_rating', 3) * 3)
        order_accuracy = 90 + (vendor.get('quality_rating', 3) * 2)
        
        overall_score = (quality_score + lead_time_score + on_time_delivery + order_accuracy) / 4
        
        return {
            'vendor_id': vendor_id,
            'vendor_name': vendor['company_name'],
            'quality_score': round(quality_score, 2),
            'lead_time_score': round(lead_time_score, 2),
            'on_time_delivery_rate': round(on_time_delivery, 2),
            'order_accuracy_rate': round(order_accuracy, 2),
            'overall_performance_score': round(overall_score, 2),
            'performance_trend': 'stable',
            'last_updated': datetime.now().isoformat()
        }
    
    def _recommend_vendors(self, requirements: dict) -> list:
        """Recommend vendors based on requirements"""
        where_clauses = ["is_active = TRUE", "vendor_status = 'Active'"]
        params = []
        
        if requirements.get('vendor_group'):
            where_clauses.append("vendor_group = %s")
            params.append(requirements['vendor_group'])
        
        if requirements.get('max_lead_time'):
            where_clauses.append("lead_time_days <= %s")
            params.append(requirements['max_lead_time'])
        
        if requirements.get('min_quality'):
            where_clauses.append("quality_rating >= %s")
            params.append(requirements['min_quality'])
        
        where_sql = " AND ".join(where_clauses)
        vendors = query(f"SELECT * FROM vendors WHERE {where_sql} ORDER BY quality_rating DESC", params)
        
        recommendations = []
        for vendor in vendors:
            # Calculate match score
            match_score = 100
            if requirements.get('vendor_group') and vendor.get('vendor_group') != requirements['vendor_group']:
                match_score -= 30
            if requirements.get('max_lead_time') and vendor.get('lead_time_days', 0) > requirements['max_lead_time']:
                match_score -= 20
            if requirements.get('min_quality') and vendor.get('quality_rating', 0) < requirements['min_quality']:
                match_score -= 25
            
            recommendations.append({
                'vendor_id': vendor['id'],
                'vendor_number': vendor['vendor_number'],
                'company_name': vendor['company_name'],
                'vendor_group': vendor.get('vendor_group'),
                'quality_rating': vendor.get('quality_rating'),
                'lead_time_days': vendor.get('lead_time_days'),
                'payment_terms': vendor.get('payment_terms'),
                'match_score': max(0, match_score),
                'estimated_cost': self._estimate_cost(vendor, requirements.get('quantity', 1))
            })
        
        return sorted(recommendations, key=lambda x: x['match_score'], reverse=True)
    
    def _optimize_purchase_order(self, data: dict) -> dict:
        """Optimize purchase order parameters"""
        vendor_id = data.get('vendor_id')
        quantity = data.get('quantity', 1)
        
        vendor = query("SELECT * FROM vendors WHERE id = %s", (vendor_id,), fetchone=True)
        if not vendor:
            return {'error': 'Vendor not found'}
        
        # Calculate optimal order quantity based on vendor capacity
        optimal_quantity = self._calculate_optimal_quantity(quantity, vendor)
        
        # Calculate cost savings from bulk ordering
        cost_savings = self._calculate_bulk_savings(quantity, optimal_quantity)
        
        # Recommend payment terms
        recommended_terms = self._recommend_payment_terms(vendor, quantity)
        
        return {
            'vendor_id': vendor_id,
            'vendor_name': vendor['company_name'],
            'requested_quantity': quantity,
            'optimal_quantity': optimal_quantity,
            'quantity_adjustment': optimal_quantity - quantity,
            'cost_savings': cost_savings,
            'recommended_payment_terms': recommended_terms,
            'estimated_delivery_date': self._calculate_delivery_date(vendor, optimal_quantity),
            'optimization_reasons': [
                'Bulk quantity discount applied',
                'Optimized for vendor capacity',
                'Payment terms negotiated'
            ]
        }
    
    def _forecast_demand(self, data: dict) -> dict:
        """Generate demand forecast"""
        category = data.get('category', 'all')
        period = data.get('period', 'monthly')
        
        # Simulated forecast (in real system, would use ML models)
        base_demand = 1000
        seasonal_factor = 1.2 if period == 'quarterly' else 1.0
        
        forecast = {
            'category': category,
            'period': period,
            'forecast_period': datetime.now().strftime('%Y-%m'),
            'predicted_demand': round(base_demand * seasonal_factor),
            'confidence_interval': {
                'lower': round(base_demand * seasonal_factor * 0.8),
                'upper': round(base_demand * seasonal_factor * 1.2)
            },
            'trend': 'increasing',
            'factors': [
                'Historical demand patterns',
                'Seasonal adjustments',
                'Market conditions'
            ]
        }
        
        return forecast
    
    def _calculate_optimal_quantity(self, requested: int, vendor: dict) -> int:
        """Calculate optimal order quantity"""
        # Round to nearest 10 for efficiency
        optimal = ((requested + 9) // 10) * 10
        return max(requested, optimal)
    
    def _calculate_bulk_savings(self, current: int, optimal: int) -> dict:
        """Calculate bulk ordering savings"""
        if optimal <= current:
            return {'percentage': 0, 'amount': 0}
        
        # Assume 5% discount for bulk orders
        discount_percentage = 5
        savings_amount = (optimal - current) * 0.05  # Simplified calculation
        
        return {
            'percentage': discount_percentage,
            'amount': round(savings_amount, 2)
        }
    
    def _recommend_payment_terms(self, vendor: dict, quantity: int) -> str:
        """Recommend optimal payment terms"""
        if quantity > 100:
            return 'Net 45'  # Better terms for large orders
        elif quantity > 50:
            return 'Net 30'
        else:
            return vendor.get('payment_terms', 'Net 30')
    
    def _calculate_delivery_date(self, vendor: dict, quantity: int) -> str:
        """Calculate estimated delivery date"""
        lead_time = vendor.get('lead_time_days', 7)
        # Add buffer for larger orders
        buffer = 2 if quantity > 50 else 0
        delivery_date = datetime.now() + timedelta(days=lead_time + buffer)
        return delivery_date.strftime('%Y-%m-%d')
    
    def _estimate_cost(self, vendor: dict, quantity: int) -> float:
        """Estimate cost (simplified)"""
        base_cost = 100  # Base unit cost
        quality_multiplier = 1 + (vendor.get('quality_rating', 3) * 0.1)
        return round(base_cost * quantity * quality_multiplier, 2)
