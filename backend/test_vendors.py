import unittest
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ai_vendor_scoring import VendorRiskScorer, VendorRecommender, VendorAnalytics
from datetime import datetime

class TestVendorRiskScorer(unittest.TestCase):
    def setUp(self):
        self.scorer = VendorRiskScorer()
    
    def test_calculate_risk_score(self):
        vendor = {
            'quality_rating': 4.5,
            'lead_time_days': 7,
            'vendor_status': 'Active',
            'approval_status': 'Approved',
            'integration_status': 'synced',
            'created_at': datetime.now()
        }
        score = self.scorer.calculate_risk_score(vendor)
        self.assertIsInstance(score, float)
        self.assertGreaterEqual(score, 0)
        self.assertLessEqual(score, 100)
    
    def test_get_risk_level_low(self):
        level = self.scorer.get_risk_level(20)
        self.assertEqual(level, 'Low')
    
    def test_get_risk_level_medium(self):
        level = self.scorer.get_risk_level(40)
        self.assertEqual(level, 'Medium')
    
    def test_get_risk_level_high(self):
        level = self.scorer.get_risk_level(60)
        self.assertEqual(level, 'High')
    
    def test_get_risk_level_critical(self):
        level = self.scorer.get_risk_level(80)
        self.assertEqual(level, 'Critical')


class TestVendorRecommender(unittest.TestCase):
    def setUp(self):
        self.recommender = VendorRecommender()
    
    def test_calculate_match_score(self):
        vendor = {
            'vendor_group': 'Material',
            'lead_time_days': 10,
            'quality_rating': 4.5,
            'payment_terms': 'Net 30'
        }
        criteria = {
            'vendor_group': 'Material',
            'max_lead_time': 14,
            'min_quality': 4.0,
            'payment_terms': 'Net 30'
        }
        score = self.recommender._calculate_match_score(vendor, criteria)
        self.assertIsInstance(score, float)
        self.assertGreaterEqual(score, 0)
        self.assertLessEqual(score, 100)


class TestVendorAnalytics(unittest.TestCase):
    def setUp(self):
        self.analytics = VendorAnalytics()
    
    def test_get_vendor_insights_structure(self):
        # This would need mock data in real implementation
        insights = self.analytics.get_vendor_insights()
        self.assertIn('insights', insights)
        self.assertIn('summary', insights)


class TestMiddleware(unittest.TestCase):
    def test_validate_email_valid(self):
        from middleware import validate_email
        self.assertTrue(validate_email('test@example.com'))
    
    def test_validate_email_invalid(self):
        from middleware import validate_email
        self.assertFalse(validate_email('invalid-email'))
    
    def test_validate_phone_valid(self):
        from middleware import validate_phone
        self.assertTrue(validate_phone('+977 9800000000'))
    
    def test_sanitize_string(self):
        from middleware import sanitize_string
        input_str = '<script>alert("xss")</script>'
        sanitized = sanitize_string(input_str)
        self.assertNotIn('<script>', sanitized)


if __name__ == '__main__':
    unittest.main()
