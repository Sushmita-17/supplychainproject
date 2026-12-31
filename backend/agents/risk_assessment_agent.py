"""
Risk Assessment AI Agent
Continuously monitors and assesses vendor risks with intelligent alerts
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from agents.agent_framework import Agent
from db import query
from datetime import datetime, timedelta

class RiskAssessmentAgent(Agent):
    """AI Agent for continuous vendor risk monitoring and assessment"""
    
    def __init__(self):
        super().__init__(
            name="risk_assessment",
            description="Monitors vendor risks and provides intelligent alerts and recommendations"
        )
        
        self.register_tool('calculate_comprehensive_risk', self._calculate_comprehensive_risk)
        self.register_tool('detect_risk_anomalies', self._detect_risk_anomalies)
        self.register_tool('generate_risk_report', self._generate_risk_report)
        self.register_tool('recommend_mitigation_actions', self._recommend_mitigation_actions)
    
    def execute(self, input_data: dict) -> dict:
        """Execute risk assessment workflow"""
        vendor_id = input_data.get('vendor_id')
        mode = input_data.get('mode', 'single')  # 'single' or 'all'
        
        if mode == 'single' and vendor_id:
            return self._assess_single_vendor(vendor_id)
        else:
            return self._assess_all_vendors()
    
    def _assess_single_vendor(self, vendor_id: int) -> dict:
        """Assess risk for a single vendor"""
        vendor = query("SELECT * FROM vendors WHERE id = %s", (vendor_id,), fetchone=True)
        if not vendor:
            return {'error': 'Vendor not found'}
        
        # Calculate comprehensive risk
        risk_score = self.use_tool('calculate_comprehensive_risk', vendor)
        
        # Detect anomalies
        anomalies = self.use_tool('detect_risk_anomalies', vendor)
        
        # Generate report
        report = self.use_tool('generate_risk_report', {
            'vendor': vendor,
            'risk_score': risk_score,
            'anomalies': anomalies
        })
        
        # Recommend mitigation
        mitigation = self.use_tool('recommend_mitigation_actions', {
            'risk_score': risk_score,
            'anomalies': anomalies
        })
        
        self.add_to_memory({
            'action': 'risk_assessment',
            'vendor_id': vendor_id,
            'risk_score': risk_score,
            'anomalies_detected': len(anomalies)
        })
        
        return {
            'vendor_id': vendor_id,
            'vendor_name': vendor['company_name'],
            'risk_score': risk_score,
            'risk_level': self._get_risk_level(risk_score),
            'anomalies': anomalies,
            'report': report,
            'mitigation_actions': mitigation
        }
    
    def _assess_all_vendors(self) -> dict:
        """Assess risk for all active vendors"""
        vendors = query("SELECT * FROM vendors WHERE is_active = TRUE")
        results = []
        
        for vendor in vendors:
            risk_score = self.use_tool('calculate_comprehensive_risk', vendor)
            anomalies = self.use_tool('detect_risk_anomalies', vendor)
            
            results.append({
                'vendor_id': vendor['id'],
                'vendor_number': vendor['vendor_number'],
                'company_name': vendor['company_name'],
                'risk_score': risk_score,
                'risk_level': self._get_risk_level(risk_score),
                'anomaly_count': len(anomalies)
            })
        
        # Sort by risk score
        results.sort(key=lambda x: x['risk_score'], reverse=True)
        
        return {
            'total_vendors': len(results),
            'high_risk_count': sum(1 for r in results if r['risk_level'] in ['High', 'Critical']),
            'results': results
        }
    
    def _calculate_comprehensive_risk(self, vendor: dict) -> float:
        """Calculate comprehensive risk score (0-100)"""
        score = 0
        
        # Financial risk (30%)
        if vendor.get('approval_status') == 'Rejected':
            score += 30
        elif vendor.get('approval_status') == 'Pending':
            score += 15
        
        # Operational risk (25%)
        lead_time = vendor.get('lead_time_days', 7)
        if lead_time > 45:
            score += 25
        elif lead_time > 30:
            score += 15
        elif lead_time > 14:
            score += 5
        
        # Quality risk (20%)
        quality = vendor.get('quality_rating', 0)
        if quality < 2:
            score += 20
        elif quality < 3:
            score += 15
        elif quality < 4:
            score += 5
        
        # Compliance risk (15%)
        if vendor.get('vendor_status') == 'Blocked':
            score += 15
        elif vendor.get('vendor_status') == 'Inactive':
            score += 10
        elif vendor.get('vendor_status') == 'Prospect':
            score += 5
        
        # Integration risk (10%)
        if vendor.get('integration_status') == 'error':
            score += 10
        elif vendor.get('integration_status') == 'not_integrated':
            score += 3
        
        return min(100, score)
    
    def _detect_risk_anomalies(self, vendor: dict) -> list:
        """Detect risk anomalies in vendor data"""
        anomalies = []
        
        # Check for unusually long lead times
        if vendor.get('lead_time_days', 0) > 60:
            anomalies.append({
                'type': 'operational',
                'severity': 'high',
                'message': f'Lead time of {vendor["lead_time_days"]} days exceeds threshold'
            })
        
        # Check for low quality ratings
        if vendor.get('quality_rating', 5) < 2:
            anomalies.append({
                'type': 'quality',
                'severity': 'high',
                'message': f'Quality rating {vendor["quality_rating"]} is critically low'
            })
        
        # Check for blocked status
        if vendor.get('vendor_status') == 'Blocked':
            anomalies.append({
                'type': 'compliance',
                'severity': 'critical',
                'message': 'Vendor is currently blocked'
            })
        
        # Check for integration errors
        if vendor.get('integration_status') == 'error':
            anomalies.append({
                'type': 'technical',
                'severity': 'medium',
                'message': 'SAP integration has errors'
            })
        
        # Check for missing critical data
        if not vendor.get('tax_id'):
            anomalies.append({
                'type': 'compliance',
                'severity': 'medium',
                'message': 'Missing tax identification'
            })
        
        return anomalies
    
    def _generate_risk_report(self, data: dict) -> dict:
        """Generate comprehensive risk report"""
        vendor = data['vendor']
        risk_score = data['risk_score']
        anomalies = data['anomalies']
        
        return {
            'vendor_number': vendor['vendor_number'],
            'company_name': vendor['company_name'],
            'assessment_date': datetime.now().isoformat(),
            'overall_risk_score': risk_score,
            'risk_level': self._get_risk_level(risk_score),
            'anomaly_count': len(anomalies),
            'critical_anomalies': sum(1 for a in anomalies if a['severity'] == 'critical'),
            'high_anomalies': sum(1 for a in anomalies if a['severity'] == 'high'),
            'recommendation': self._get_risk_recommendation(risk_score),
            'next_review_date': (datetime.now() + timedelta(days=30)).isoformat()
        }
    
    def _recommend_mitigation_actions(self, data: dict) -> list:
        """Recommend risk mitigation actions"""
        risk_score = data['risk_score']
        anomalies = data['anomalies']
        actions = []
        
        if risk_score > 70:
            actions.append({
                'priority': 'critical',
                'action': 'Initiate immediate vendor review',
                'responsible': 'Procurement Manager'
            })
            actions.append({
                'priority': 'critical',
                'action': 'Consider temporary suspension',
                'responsible': 'Risk Committee'
            })
        
        if risk_score > 50:
            actions.append({
                'priority': 'high',
                'action': 'Schedule vendor performance review',
                'responsible': 'Procurement Lead'
            })
        
        for anomaly in anomalies:
            if anomaly['severity'] == 'critical':
                actions.append({
                    'priority': 'critical',
                    'action': f'Address: {anomaly["message"]}',
                    'responsible': 'Compliance Officer'
                })
            elif anomaly['severity'] == 'high':
                actions.append({
                    'priority': 'high',
                    'action': f'Investigate: {anomaly["message"]}',
                    'responsible': 'Vendor Manager'
                })
        
        if not actions:
            actions.append({
                'priority': 'low',
                'action': 'Continue normal monitoring',
                'responsible': 'System'
            })
        
        return actions
    
    def _get_risk_level(self, score: float) -> str:
        """Convert score to risk level"""
        if score < 25:
            return 'Low'
        elif score < 50:
            return 'Medium'
        elif score < 75:
            return 'High'
        else:
            return 'Critical'
    
    def _get_risk_recommendation(self, score: float) -> str:
        """Get risk-based recommendation"""
        if score < 25:
            return 'Vendor is low risk - continue normal operations'
        elif score < 50:
            return 'Vendor has moderate risk - monitor closely'
        elif score < 75:
            return 'Vendor has high risk - review recommended'
        else:
            return 'Vendor is critical risk - immediate action required'
