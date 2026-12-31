import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from db import query

class VendorRiskScorer:
    """AI-powered vendor risk assessment model"""
    
    def __init__(self):
        self.weights = {
            'quality_rating': 0.25,
            'lead_time_days': 0.20,
            'vendor_status': 0.20,
            'approval_status': 0.15,
            'integration_status': 0.10,
            'age_factor': 0.10
        }
    
    def calculate_risk_score(self, vendor):
        """Calculate risk score (0-100, higher = riskier)"""
        score = 0
        
        # Quality rating (lower quality = higher risk)
        quality = vendor.get('quality_rating', 0) / 5.0  # Normalize to 0-1
        score += (1 - quality) * self.weights['quality_rating'] * 100
        
        # Lead time (longer = higher risk)
        lead_time = min(vendor.get('lead_time_days', 7) / 30, 1)  # Cap at 30 days
        score += lead_time * self.weights['lead_time_days'] * 100
        
        # Vendor status
        status_risk = {
            'Active': 0,
            'Prospect': 0.5,
            'Inactive': 0.7,
            'Blocked': 1.0
        }
        score += status_risk.get(vendor.get('vendor_status', 'Prospect'), 0.5) * self.weights['vendor_status'] * 100
        
        # Approval status
        approval_risk = {
            'Approved': 0,
            'Draft': 0.3,
            'Pending': 0.5,
            'Rejected': 1.0
        }
        score += approval_risk.get(vendor.get('approval_status', 'Draft'), 0.3) * self.weights['approval_status'] * 100
        
        # Integration status
        integration_risk = {
            'synced': 0,
            'not_integrated': 0.3,
            'error': 0.8
        }
        score += integration_risk.get(vendor.get('integration_status', 'not_integrated'), 0.3) * self.weights['integration_status'] * 100
        
        # Age factor (newer vendors = higher risk)
        from datetime import datetime
        created_at = vendor.get('created_at')
        if created_at:
            days_old = (datetime.now() - created_at).days
            age_score = max(0, 1 - (days_old / 365))  # 1 year = stable
        else:
            age_score = 1.0
        score += age_score * self.weights['age_factor'] * 100
        
        return round(score, 2)
    
    def get_risk_level(self, score):
        """Convert score to risk level"""
        if score < 25:
            return 'Low'
        elif score < 50:
            return 'Medium'
        elif score < 75:
            return 'High'
        else:
            return 'Critical'
    
    def score_all_vendors(self):
        """Score all active vendors"""
        vendors = query("SELECT * FROM vendors WHERE is_active = TRUE")
        scored = []
        
        for vendor in vendors:
            from datetime import datetime
            if isinstance(vendor.get('created_at'), str):
                vendor['created_at'] = datetime.strptime(vendor['created_at'], '%Y-%m-%d %H:%M:%S')
            
            risk_score = self.calculate_risk_score(vendor)
            risk_level = self.get_risk_level(risk_score)
            
            scored.append({
                'id': vendor['id'],
                'vendor_number': vendor['vendor_number'],
                'company_name': vendor['company_name'],
                'risk_score': risk_score,
                'risk_level': risk_level,
                'factors': {
                    'quality_rating': vendor.get('quality_rating', 0),
                    'lead_time_days': vendor.get('lead_time_days', 7),
                    'vendor_status': vendor.get('vendor_status'),
                    'approval_status': vendor.get('approval_status')
                }
            })
        
        return sorted(scored, key=lambda x: x['risk_score'], reverse=True)


class VendorRecommender:
    """AI-powered vendor recommendation engine"""
    
    def recommend_vendors(self, criteria):
        """Recommend vendors based on criteria"""
        where_clauses = ["is_active = TRUE", "vendor_status = 'Active'"]
        params = []
        
        if criteria.get('vendor_group'):
            where_clauses.append("vendor_group = %s")
            params.append(criteria['vendor_group'])
        
        if criteria.get('max_lead_time'):
            where_clauses.append("lead_time_days <= %s")
            params.append(criteria['max_lead_time'])
        
        if criteria.get('min_quality'):
            where_clauses.append("quality_rating >= %s")
            params.append(criteria['min_quality'])
        
        where_sql = " AND ".join(where_clauses)
        vendors = query(f"SELECT * FROM vendors WHERE {where_sql} ORDER BY quality_rating DESC", params)
        
        # Score and rank recommendations
        scorer = VendorRiskScorer()
        recommendations = []
        
        for vendor in vendors:
            from datetime import datetime
            if isinstance(vendor.get('created_at'), str):
                vendor['created_at'] = datetime.strptime(vendor['created_at'], '%Y-%m-%d %H:%M:%S')
            
            risk_score = scorer.calculate_risk_score(vendor)
            match_score = self._calculate_match_score(vendor, criteria)
            
            recommendations.append({
                'id': vendor['id'],
                'vendor_number': vendor['vendor_number'],
                'company_name': vendor['company_name'],
                'vendor_group': vendor.get('vendor_group'),
                'quality_rating': vendor.get('quality_rating'),
                'lead_time_days': vendor.get('lead_time_days'),
                'payment_terms': vendor.get('payment_terms'),
                'match_score': round(match_score, 2),
                'risk_score': risk_score
            })
        
        return sorted(recommendations, key=lambda x: x['match_score'], reverse=True)[:10]
    
    def _calculate_match_score(self, vendor, criteria):
        """Calculate how well vendor matches criteria (0-100)"""
        score = 100
        
        if criteria.get('vendor_group') and vendor.get('vendor_group') != criteria['vendor_group']:
            score -= 30
        
        if criteria.get('max_lead_time') and vendor.get('lead_time_days', 7) > criteria['max_lead_time']:
            score -= 20
        
        if criteria.get('min_quality') and vendor.get('quality_rating', 0) < criteria['min_quality']:
            score -= 25
        
        if criteria.get('payment_terms') and vendor.get('payment_terms') != criteria['payment_terms']:
            score -= 15
        
        return max(0, score)


class VendorAnalytics:
    """AI-powered analytics for vendor insights"""
    
    def get_vendor_insights(self):
        """Generate AI insights from vendor data"""
        vendors = query("SELECT * FROM vendors WHERE is_active = TRUE")
        
        if not vendors:
            return {'insights': [], 'summary': {}}
        
        total = len(vendors)
        active = sum(1 for v in vendors if v.get('vendor_status') == 'Active')
        prospects = sum(1 for v in vendors if v.get('vendor_status') == 'Prospect')
        blocked = sum(1 for v in vendors if v.get('vendor_status') == 'Blocked')
        
        avg_quality = sum(v.get('quality_rating', 0) for v in vendors) / total if total > 0 else 0
        avg_lead_time = sum(v.get('lead_time_days', 0) for v in vendors) / total if total > 0 else 0
        
        groups = {}
        for v in vendors:
            group = v.get('vendor_group', 'Unknown')
            groups[group] = groups.get(group, 0) + 1
        
        insights = [
            f"Total vendors: {total}",
            f"Active vendors: {active} ({round(active/total*100, 1)}%)",
            f"Prospects awaiting approval: {prospects}",
            f"Blocked vendors: {blocked}",
            f"Average quality rating: {round(avg_quality, 2)}/5.00",
            f"Average lead time: {round(avg_lead_time, 1)} days",
            f"Top vendor group: {max(groups.items(), key=lambda x: x[1])[0] if groups else 'N/A'}"
        ]
        
        return {
            'insights': insights,
            'summary': {
                'total_vendors': total,
                'active_percentage': round(active/total*100, 1) if total > 0 else 0,
                'avg_quality': round(avg_quality, 2),
                'avg_lead_time': round(avg_lead_time, 1),
                'top_group': max(groups.items(), key=lambda x: x[1])[0] if groups else None
            }
        }
