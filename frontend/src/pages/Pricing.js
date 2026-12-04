import { Link } from 'react-router-dom';
import { Check, Crown, Zap, Shield } from 'lucide-react';
import './Pricing.css';

const plans = [
  {
    name: 'Starter',
    price: 'Rs 2,499',
    period: '/month',
    description: 'Perfect for small shops and retailers',
    icon: <Zap size={24} color="#2563eb" />,
    color: '#2563eb',
    features: [
      'Up to 500 products',
      'Basic inventory management',
      '5 supplier connections',
      'Standard shipment tracking',
      'Email support',
      'Basic reports',
    ],
    cta: 'Start Free Trial',
    popular: false,
  },
  {
    name: 'Professional',
    price: 'Rs 5,999',
    period: '/month',
    description: 'For growing businesses and wholesalers',
    icon: <Shield size={24} color="#8b5cf6" />,
    color: '#8b5cf6',
    features: [
      'Up to 5,000 products',
      'Advanced inventory with alerts',
      'Unlimited supplier connections',
      'Real-time GPS tracking',
      'Priority support',
      'Advanced analytics & forecasting',
      'Khalti payment integration',
      'Multi-user access (up to 5)',
    ],
    cta: 'Start Free Trial',
    popular: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '/month',
    description: 'For large distributors and manufacturers',
    icon: <Crown size={24} color="#f59e0b" />,
    color: '#f59e0b',
    features: [
      'Unlimited products',
      'Full ERP capabilities',
      'Dedicated account manager',
      'Custom integrations',
      'API access',
      'White-label options',
      'Unlimited users',
      'On-premise deployment option',
    ],
    cta: 'Contact Sales',
    popular: false,
  },
];

function Pricing() {
  return (
    <div className="pricing-root">
      <nav className="pricing-nav">
        <div className="pricing-nav-brand">
          <Link to="/" className="pricing-nav-logo">
            <span className="pricing-logo-icon">chain</span>
            <span className="pricing-logo-text">NepalInventory</span>
          </Link>
        </div>
        <div className="pricing-nav-links">
          <Link to="/login" className="pricing-nav-link">Sign In</Link>
          <Link to="/register" className="pricing-nav-btn">Get Started</Link>
        </div>
      </nav>

      <section className="pricing-hero">
        <div className="pricing-badge">Simple, Transparent Pricing</div>
        <h1 className="pricing-title">Choose the Right Plan for Your Business</h1>
        <p className="pricing-subtitle">
          Start with a 14-day free trial. No credit card required. Scale as you grow across Nepal.
        </p>
      </section>

      <section className="pricing-plans">
        <div className="pricing-grid">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`pricing-card ${plan.popular ? 'pricing-card-popular' : ''}`}
            >
              {plan.popular && (
                <div className="pricing-popular-badge">Most Popular</div>
              )}
              
              <div className="pricing-card-header">
                <div className="pricing-plan-icon" style={{ background: plan.color + '15', color: plan.color }}>
                  {plan.icon}
                </div>
                <h3 className="pricing-plan-name">{plan.name}</h3>
                <p className="pricing-plan-desc">{plan.description}</p>
              </div>

              <div className="pricing-price">
                <span className="pricing-amount">{plan.price}</span>
                <span className="pricing-period">{plan.period}</span>
              </div>

              <ul className="pricing-features">
                {plan.features.map((feature, index) => (
                  <li key={index} className="pricing-feature">
                    <Check size={16} color={plan.color} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Link
                to={plan.name === 'Enterprise' ? '/contact' : '/register'}
                className={`pricing-cta ${plan.popular ? 'pricing-cta-primary' : 'pricing-cta-secondary'}`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="pricing-faq">
        <div className="pricing-section-header">
          <h2 className="pricing-section-title">Frequently Asked Questions</h2>
        </div>
        <div className="pricing-faq-grid">
          <div className="pricing-faq-item">
            <h4 className="pricing-faq-question">Can I change plans later?</h4>
            <p className="pricing-faq-answer">Yes, you can upgrade or downgrade your plan at any time. Changes take effect immediately.</p>
          </div>
          <div className="pricing-faq-item">
            <h4 className="pricing-faq-question">What payment methods do you accept?</h4>
            <p className="pricing-faq-answer">We accept Khalti, eSewa, bank transfers, and all major credit/debit cards.</p>
          </div>
          <div className="pricing-faq-item">
            <h4 className="pricing-faq-question">Is there a free trial?</h4>
            <p className="pricing-faq-answer">Yes, all plans come with a 14-day free trial. No credit card required to start.</p>
          </div>
          <div className="pricing-faq-item">
            <h4 className="pricing-faq-question">Do you offer discounts for annual billing?</h4>
            <p className="pricing-faq-answer">Yes, save up to 20% when you choose annual billing. Contact sales for custom enterprise pricing.</p>
          </div>
        </div>
      </section>

      <footer className="pricing-footer">
        <div className="pricing-footer-brand">
          <span>chain</span> NepalInventory — Complete SAAS for Nepali Businesses
        </div>
        <div className="pricing-footer-links">
          <Link to="/login">Sign In</Link>
          <Link to="/register">Register</Link>
          <Link to="/pricing">Pricing</Link>
        </div>
        <div className="pricing-footer-copy">© 2025 NepalInventory. All rights reserved.</div>
      </footer>
    </div>
  );
}

export default Pricing;
