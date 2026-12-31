"""
Vendor Onboarding AI Agent
Automates the vendor onboarding workflow with intelligent validation and recommendations
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from agents.agent_framework import Agent
from db import query
from datetime import datetime

class VendorOnboardingAgent(Agent):
    """AI Agent for intelligent vendor onboarding"""
    
    def __init__(self):
        super().__init__(
            name="vendor_onboarding",
            description="Automates vendor onboarding with validation, risk assessment, and approval routing"
        )
        
        # Register tools
        self.register_tool('validate_vendor_data', self._validate_vendor_data)
        self.register_tool('assess_initial_risk', self._assess_initial_risk)
        self.register_tool('check_compliance', self._check_compliance)
        self.register_tool('recommend_approval_path', self._recommend_approval_path)
    
    def execute(self, input_data: dict) -> dict:
        """Execute vendor onboarding workflow"""
        vendor_data = input_data.get('vendor_data', {})
        
        # Step 1: Validate vendor data
        validation_result = self.use_tool('validate_vendor_data', vendor_data)
        
        if not validation_result['is_valid']:
            return {
                'status': 'rejected',
                'reason': 'validation_failed',
                'errors': validation_result['errors']
            }
        
        # Step 2: Assess initial risk
        risk_assessment = self.use_tool('assess_initial_risk', vendor_data)
        
        # Step 3: Check compliance requirements
        compliance_check = self.use_tool('check_compliance', vendor_data)
        
        # Step 4: Recommend approval path
        approval_path = self.use_tool('recommend_approval_path', {
            'risk_level': risk_assessment['risk_level'],
            'compliance_status': compliance_check['status']
        })
        
        # Store in memory
        self.add_to_memory({
            'action': 'onboarding_assessment',
            'vendor_name': vendor_data.get('company_name'),
            'validation': validation_result,
            'risk': risk_assessment,
            'compliance': compliance_check,
            'approval_path': approval_path
        })
        
        return {
            'status': 'success',
            'validation': validation_result,
            'risk_assessment': risk_assessment,
            'compliance': compliance_check,
            'approval_path': approval_path,
            'recommended_action': self._determine_action(risk_assessment, compliance_check)
        }
    
    def _validate_vendor_data(self, vendor_data: dict) -> dict:
        """Validate vendor data completeness and correctness"""
        errors = []
        warnings = []
        
        # Required fields
        required_fields = ['company_name', 'primary_contact_email', 'primary_contact_phone']
        for field in required_fields:
            if not vendor_data.get(field):
                errors.append(f"Missing required field: {field}")
        
        # Email validation
        if vendor_data.get('primary_contact_email'):
            email = vendor_data['primary_contact_email']
            if '@' not in email or '.' not in email:
                errors.append("Invalid email format")
        
        # Phone validation
        if vendor_data.get('primary_contact_phone'):
            phone = vendor_data['primary_contact_phone']
            if len(phone.replace(' ', '').replace('-', '')) < 10:
                warnings.append("Phone number may be incomplete")
        
        # Tax ID validation if provided
        if vendor_data.get('tax_id'):
            tax_id = vendor_data['tax_id']
            if len(tax_id) < 8:
                warnings.append("Tax ID seems short, please verify")
        
        return {
            'is_valid': len(errors) == 0,
            'errors': errors,
            'warnings': warnings,
            'completeness_score': self._calculate_completeness(vendor_data)
        }
    
    def _assess_initial_risk(self, vendor_data: dict) -> dict:
        """Assess initial risk level based on vendor data"""
        risk_score = 0
        
        # New vendor penalty
        risk_score += 20
        
        # Missing documentation penalty
        if not vendor_data.get('tax_id'):
            risk_score += 15
        if not vendor_data.get('legal_form'):
            risk_score += 10
        
        # Lead time consideration
        lead_time = vendor_data.get('lead_time_days', 7)
        if lead_time > 30:
            risk_score += 15
        elif lead_time > 14:
            risk_score += 5
        
        # Country risk (simplified)
        country = vendor_data.get('country', 'US')
        if country not in ['US', 'UK', 'DE', 'CA', 'AU']:
            risk_score += 10
        
        # Determine risk level
        if risk_score < 25:
            risk_level = 'Low'
        elif risk_score < 50:
            risk_level = 'Medium'
        elif risk_score < 75:
            risk_level = 'High'
        else:
            risk_level = 'Critical'
        
        return {
            'risk_score': risk_score,
            'risk_level': risk_level,
            'factors': {
                'new_vendor': 20,
                'missing_tax_id': 15 if not vendor_data.get('tax_id') else 0,
                'missing_legal_form': 10 if not vendor_data.get('legal_form') else 0,
                'lead_time_risk': 15 if lead_time > 30 else (5 if lead_time > 14 else 0),
                'country_risk': 10 if country not in ['US', 'UK', 'DE', 'CA', 'AU'] else 0
            }
        }
    
    def _check_compliance(self, vendor_data: dict) -> dict:
        """Check compliance requirements for vendor"""
        required_docs = ['tax_id', 'legal_form']
        missing_docs = [doc for doc in required_docs if not vendor_data.get(doc)]
        
        if len(missing_docs) == 0:
            status = 'compliant'
        elif len(missing_docs) == 1:
            status = 'partial'
        else:
            status = 'non_compliant'
        
        return {
            'status': status,
            'missing_documents': missing_docs,
            'compliance_score': max(0, 100 - (len(missing_docs) * 50))
        }
    
    def _recommend_approval_path(self, assessment: dict) -> dict:
        """Recommend approval workflow path based on assessment"""
        risk_level = assessment.get('risk_level', 'Medium')
        compliance_status = assessment.get('compliance_status', 'partial')
        
        if risk_level == 'Low' and compliance_status == 'compliant':
            return {
                'path': 'fast_track',
                'steps': 1,
                'required_approvers': ['line_manager'],
                'estimated_days': 1
            }
        elif risk_level == 'Medium' and compliance_status in ['compliant', 'partial']:
            return {
                'path': 'standard',
                'steps': 2,
                'required_approvers': ['line_manager', 'procurement_lead'],
                'estimated_days': 3
            }
        elif risk_level in ['High', 'Critical'] or compliance_status == 'non_compliant':
            return {
                'path': 'enhanced_review',
                'steps': 3,
                'required_approvers': ['line_manager', 'procurement_lead', 'compliance_officer'],
                'estimated_days': 7
            }
        else:
            return {
                'path': 'standard',
                'steps': 2,
                'required_approvers': ['line_manager', 'procurement_lead'],
                'estimated_days': 3
            }
    
    def _determine_action(self, risk: dict, compliance: dict) -> str:
        """Determine recommended action"""
        if risk['risk_level'] == 'Critical':
            return 'manual_review_required'
        elif compliance['status'] == 'non_compliant':
            return 'request_additional_documents'
        elif risk['risk_level'] == 'Low' and compliance['status'] == 'compliant':
            return 'auto_approve'
        else:
            return 'standard_approval'
    
    def _calculate_completeness(self, vendor_data: dict) -> float:
        """Calculate data completeness percentage"""
        important_fields = [
            'company_name', 'legal_form', 'tax_id', 'primary_contact_name',
            'primary_contact_email', 'primary_contact_phone', 'city', 'country',
            'vendor_group', 'payment_terms', 'lead_time_days'
        ]
        filled_fields = sum(1 for field in important_fields if vendor_data.get(field))
        return round((filled_fields / len(important_fields)) * 100, 1)
