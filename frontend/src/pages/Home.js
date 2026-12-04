import { Link } from 'react-router-dom';
import { Package, Truck, Factory, DollarSign, BarChart3, Lock, Shield, Briefcase, Store, Building, LayoutDashboard, Zap } from 'lucide-react';
import './Home.css';

const stats = [
  { value: '10K+', label: 'Products Tracked' },
  { value: '500+', label: 'Nepali Suppliers' },
  { value: '99.9%', label: 'System Uptime' },
  { value: '75+', label: 'Nepal Districts' },
];

const modules = [
  {
    icon: <Package size={24} color="#2563eb" />,
    title: 'Inventory Management',
    desc: 'Real-time stock control with automated low-stock alerts, reorder point tracking, and category drill-downs.',
    color: '#3b82f6',
  },
  {
    icon: <Truck size={24} color="#8b5cf6" />,
    title: 'Live Shipment Tracking',
    desc: 'Track deliveries across all 75 districts of Nepal with real-time map updates from warehouse to customer.',
    color: '#8b5cf6',
  },
  {
    icon: <Factory size={24} color="#10b981" />,
    title: 'Nepal Supplier Network',
    desc: 'Connect with verified suppliers across Nepal. Browse products, compare prices, and build partnerships with local vendors.',
    color: '#10b981',
  },
  {
    icon: <DollarSign size={24} color="#f59e0b" />,
    title: 'Purchase & Payments',
    desc: 'Complete purchase order management with Khalti payment integration, automatic invoice generation, and full audit trails.',
    color: '#f59e0b',
  },
  {
    icon: <BarChart3 size={24} color="#ef4444" />,
    title: 'Finance & Reports',
    desc: 'Revenue dashboards, profit margin analysis, demand forecasting, and category performance reports.',
    color: '#ef4444',
  },
  {
    icon: <Lock size={24} color="#06b6d4" />,
    title: 'SAP-Mode RBAC',
    desc: 'Role-based access control for Admin, Staff, Supplier, Retailer, and Wholesaler — exactly like SAP.',
    color: '#06b6d4',
  },
];

const roles = [
  { icon: <Shield size={24} color="#dc2626" />, role: 'Admin', badge: 'Full Control', color: '#dc2626', desc: 'Manage all users, products, finance, and platform settings.' },
  { icon: <Briefcase size={24} color="#2563eb" />, role: 'Staff', badge: 'Operations', color: '#3b82f6', desc: 'Handle day-to-day sales, inventory, and order workflows.' },
  { icon: <Factory size={24} color="#d97706" />, role: 'Supplier', badge: 'Vendor Portal', color: '#f59e0b', desc: 'Manage products, view purchase orders, and track shipments.' },
  { icon: <Store size={24} color="#059669" />, role: 'Retailer', badge: 'Shop Owner', color: '#10b981', desc: 'Browse supplier network, create purchase orders, and manage shop inventory.' },
  { icon: <Building size={24} color="#7c3aed" />, role: 'Wholesaler', badge: 'Distributor', color: '#8b5cf6', desc: 'Access bulk pricing, manage supplier contracts, and handle volume orders across Nepal.' },
];

function Home() {
  return (
    <div className="home-root">
      {/* ── Animated background blobs ── */}
      <div className="home-blob home-blob-1" />
      <div className="home-blob home-blob-2" />
      <div className="home-blob home-blob-3" />

      {/* ── NAVBAR ── */}
      <nav className="home-nav">
        <div className="home-nav-brand">
          <span className="home-nav-icon"><LayoutDashboard size={24} color="#0f172a" /></span>
          <div>
            <div className="home-nav-name">SupplyChain OS</div>
            <div className="home-nav-tag">Enterprise Resource Platform</div>
          </div>
        </div>
        <div className="home-nav-links">
          <Link to="/pricing" className="home-nav-btn-ghost">Pricing</Link>
          <Link to="/login" className="home-nav-btn-ghost">Sign In</Link>
          <Link to="/register" className="home-nav-btn-solid">Get Started →</Link>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="home-hero">
        <div className="home-hero-badge">
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Zap size={14} color="#2563eb" /> Built for Nepal's Supply Chain
          </span>
        </div>
        <h1 className="home-hero-heading">
          Nepal's <span className="home-gradient-text">Complete Inventory</span><br />
          Management Solution
        </h1>
        <p className="home-hero-sub">
          The SAAS platform built for Nepali businesses. Manage inventory, track shipments across Nepal, connect with local suppliers, 
          handle purchases and payments with Khalti integration — all in one powerful system.
        </p>
        <div className="home-hero-ctas">
          <Link to="/register" className="home-cta-primary">Start Free →</Link>
          <Link to="/login" className="home-cta-secondary">Live Demo</Link>
        </div>

        {/* Stats bar */}
        <div className="home-stats-bar">
          {stats.map(({ value, label }) => (
            <div key={label} className="home-stat-item">
              <div className="home-stat-value">{value}</div>
              <div className="home-stat-label">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── MODULE GRID ── */}
      <section className="home-section">
        <div className="home-section-header">
          <div className="home-section-badge">Core Features</div>
          <h2 className="home-section-title">Everything You Need to Grow</h2>
          <p className="home-section-sub">Built specifically for Nepali businesses with local payment integration and nationwide supplier network.</p>
        </div>
        <div className="home-modules-grid">
          {modules.map((m) => (
            <div key={m.title} className="home-module-card" style={{ '--accent': m.color }}>
              <div className="home-module-icon" style={{ background: m.color + '22', borderColor: m.color + '44' }}>
                <span>{m.icon}</span>
              </div>
              <div className="home-module-title">{m.title}</div>
              <div className="home-module-desc">{m.desc}</div>
              <div className="home-module-bar" style={{ background: m.color }} />
            </div>
          ))}
        </div>
      </section>

      {/* ── RBAC ROLES SECTION ── */}
      <section className="home-section home-section-alt">
        <div className="home-section-header">
          <div className="home-section-badge">Role-Based Access</div>
          <h2 className="home-section-title">Built for Every Business Role</h2>
          <p className="home-section-sub">From shop owners to wholesale distributors, each role gets a customized experience tailored to their needs.</p>
        </div>
        <div className="home-roles-grid">
          {roles.map((r) => (
            <div key={r.role} className="home-role-card">
              <div className="home-role-top">
                <span className="home-role-icon">{r.icon}</span>
                <div>
                  <div className="home-role-name">{r.role}</div>
                  <div className="home-role-badge" style={{ background: r.color + '22', color: r.color }}>{r.badge}</div>
                </div>
              </div>
              <p className="home-role-desc">{r.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── MAP PREVIEW BANNER ── */}
      <section className="home-map-banner">
        <div className="home-map-banner-content">
          <div className="home-section-badge">Live Shipment Intelligence</div>
          <h2 className="home-section-title" style={{ color: '#f1f5f9' }}>Track Shipments Across Nepal</h2>
          <p className="home-section-sub" style={{ color: '#94a3b8' }}>
            Monitor your shipments from Dhangadhi to Biratnagar, Pokhara to Kathmandu — live tracking across all 75 districts.
          </p>
          <Link to="/login" className="home-cta-primary" style={{ marginTop: 8, display: 'inline-block' }}>
            View Live Map →
          </Link>
        </div>
        <div className="home-map-graphic">
          <div className="home-map-dot home-map-dot-1">location</div>
          <div className="home-map-dot home-map-dot-2">truck</div>
          <div className="home-map-dot home-map-dot-3">location</div>
          <div className="home-map-pulse" />
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="home-footer">
        <div className="home-footer-brand">
          <span>chain</span> NepalInventory — Complete SAAS for Nepali Businesses
        </div>
        <div className="home-footer-links">
          <Link to="/login">Sign In</Link>
          <Link to="/register">Register</Link>
        </div>
        <div className="home-footer-copy">© 2025 NepalInventory. All rights reserved.</div>
      </footer>
    </div>
  );
}

export default Home;