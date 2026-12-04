// src/pages/Dashboard.js
import { AlertTriangle, ArrowUpRight, Bell, DollarSign, Package, ShoppingCart, TrendingUp, Truck, CheckCircle, Building, Factory, FileText, Activity } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

const COLORS = ['#3b82f6','#8b5cf6','#10b981','#f59e0b','#ef4444','#06b6d4'];

function KPICard({ title, value, subtitle, icon: Icon, color, link }) {
  const card = (
    <div style={{ ...s.kpiCard, borderTop: `3px solid ${color}` }}>
      <div style={s.kpiTop}>
        <div>
          <div style={s.kpiTitle}>{title}</div>
          <div style={{ ...s.kpiValue, color }}>{value}</div>
          {subtitle && <div style={s.kpiSub}>{subtitle}</div>}
        </div>
        <div style={{ ...s.kpiIcon, background: color + '22' }}>
          <Icon size={24} color={color} />
        </div>
      </div>
    </div>
  );
  return link ? <Link to={link} style={{ textDecoration: 'none' }}>{card}</Link> : card;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const userRole = user?.role?.toLowerCase() || 'admin';
  const userName = user?.username || user?.full_name || 'User';

  useEffect(() => {
    let endpoint = '/dashboard';
    
    if (userRole === 'admin') {
      endpoint = '/dashboard/admin';
    } else if (userRole === 'supplier') {
      endpoint = '/dashboard/supplier';
    } else if (userRole === 'customer') {
      endpoint = '/dashboard/customer';
      API.get('/suppliers')
        .then(res => setSuppliers(res.data.items || []))
        .catch(err => console.error('Error fetching suppliers:', err));
    }
    
    setError(null);
    API.get(endpoint)
      .then(r => setData(r.data))
      .catch(err => {
        console.error('Dashboard error:', err);
        setError(err.response?.data?.error || 'Failed to load dashboard');
        if (userRole === 'customer') {
          setData({ my_orders: 0, total_spent: 0 });
        } else {
          setData({
            inventory: { total_products: 0, low_stock_count: 0, total_value: 0 },
            sales_today: { revenue: 0, orders: 0 },
            sales_month: { revenue: 0, orders: 0 },
            recent_sales: [],
            low_stock_items: [],
            top_categories: [],
            unread_notifications: 0
          });
        }
      })
      .finally(() => setLoading(false));
  }, [userRole]);

  if (loading) return <div style={s.loading}>Loading dashboard...</div>;
  if (error) return <div style={s.loading}>Error: {error}</div>;
  if (!data) return <div style={s.loading}>No data available</div>;

  const fmt = n =>
    n >= 1000000 ? `$${(n / 1000000).toFixed(1)}M` :
    n >= 1000    ? `$${(n / 1000).toFixed(1)}K` :
                   `$${Number(n || 0).toFixed(2)}`;

  const isAdmin = userRole === 'admin';
  const isStaff = userRole === 'staff';
  const isSupplier = userRole === 'supplier';
  const isCustomer = userRole === 'customer';

  const inventory = data?.inventory;
  const sales_today = data?.sales_today;
  const sales_month = data?.sales_month;
  const recent_sales = data?.recent_sales || [];
  const low_stock_items = data?.low_stock_items || [];
  const top_categories = data?.top_categories || [];
  const unread_notifications = data?.unread_notifications || 0;

  const myProducts = data?.my_products || 0;
  const purchaseOrders = data?.purchase_orders || 0;
  const supplierRevenue = data?.supplier_revenue || 0;
  const shipments = data?.shipments || 0;

  const myOrders = data?.my_orders || 0;
  const totalSpent = data?.total_spent || 0;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>Dashboard</h1>
          <p style={s.subtitle}>
            {getGreeting()}, {userName} 👋
            {isAdmin && <span style={s.roleBadgeAdmin}> Admin Access</span>}
            {isStaff && <span style={s.roleBadgeStaff}> Staff Access</span>}
            {isSupplier && <span style={s.roleBadgeSupplier}> Supplier Access</span>}
            {isCustomer && <span style={s.roleBadgeCustomer}> Customer Access</span>}
          </p>
        </div>
      </div>

      {(isAdmin || isStaff) && (
        <div>
          <div style={s.kpiGrid}>
            <KPICard title="Total Products" value={inventory?.total_products || 0} subtitle={`${inventory?.low_stock_count || 0} low stock`} icon={Package} color="#3b82f6" link="/inventory" />
            <KPICard title="Inventory Value" value={fmt(inventory?.total_value)} subtitle="Current stock value" icon={DollarSign} color="#10b981" link="/inventory" />
            <KPICard title="Today's Revenue" value={fmt(sales_today?.revenue)} subtitle={`${sales_today?.orders || 0} orders`} icon={ShoppingCart} color="#8b5cf6" link="/sales" />
            <KPICard title="Monthly Revenue" value={fmt(sales_month?.revenue)} subtitle={`${sales_month?.orders || 0} orders`} icon={TrendingUp} color="#f59e0b" link="/finance" />
            <KPICard title="Low Stock Alerts" value={inventory?.low_stock_count || 0} subtitle="Need reorder" icon={AlertTriangle} color="#ef4444" link="/inventory?low_stock=true" />
            <KPICard title="Notifications" value={unread_notifications || 0} subtitle="Unread alerts" icon={Bell} color="#06b6d4" link="/notifications" />
          </div>

          <div style={s.chartsRow}>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Revenue by Category (30 days)</h3>
              {top_categories?.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={top_categories} dataKey="revenue" nameKey="category" cx="50%" cy="50%" outerRadius={90} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}>
                      {top_categories.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={v => fmt(v)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : <div style={s.noData}>No sales data yet</div>}
            </div>

            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Units Sold by Category</h3>
              {top_categories?.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={top_categories}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="category" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                    <Bar dataKey="units" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <div style={s.noData}>No sales data yet</div>}
            </div>
          </div>

          <div style={s.bottomRow}>
            <div style={s.tableCard}>
              <div style={s.tableHeader}>
                <h3 style={s.chartTitle}>Recent Sales</h3>
                <Link to="/sales" style={s.viewAll}>View All <ArrowUpRight size={14} /></Link>
              </div>
              <table style={s.table}>
                <thead>
                  <tr>
                    {['Product', 'Category', 'Qty', 'Amount', 'Date'].map(h => <th key={h} style={s.th}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {(recent_sales || []).slice(0, 8).map(sale => (
                    <tr key={sale.id}>
                      <td style={s.td}>{sale.product_name}</td>
                      <td style={s.td}><span style={s.badge}>{sale.category}</span></td>
                      <td style={s.td}>{sale.quantity}</td>
                      <td style={{ ...s.td, color: '#10b981' }}>{fmt(sale.total_amount)}</td>
                      <td style={s.td}>{new Date(sale.sale_date).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {(!recent_sales || recent_sales.length === 0) && (
                    <tr><td colSpan={5} style={{ ...s.td, textAlign: 'center', color: '#475569' }}>No sales yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={s.tableCard}>
              <div style={s.tableHeader}>
                <h3 style={{ ...s.chartTitle, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={18} color="#d97706" />
                  Low Stock Items
                </h3>
                <Link to="/inventory?low_stock=true" style={s.viewAll}>View All <ArrowUpRight size={14} /></Link>
              </div>
              <div style={s.stockList}>
                {(low_stock_items || []).map(item => (
                  <div key={item.id} style={s.stockItem}>
                    <div>
                      <div style={s.stockName}>{item.name}</div>
                      <div style={s.stockMeta}>{item.category} • {item.brand}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ ...s.stockQty, color: item.stock_quantity === 0 ? '#ef4444' : '#f59e0b' }}>
                        {item.stock_quantity} units
                      </div>
                      <div style={s.stockReorder}>Reorder: {item.reorder_point}</div>
                    </div>
                  </div>
                ))}
                {(!low_stock_items || low_stock_items.length === 0) && (
                  <div style={{ color: '#10b981', textAlign: 'center', padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 500 }}>
                    <CheckCircle size={18} /> All stock levels healthy
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {isSupplier && (
        <div>
          <div style={s.kpiGrid}>
            <KPICard title="My Products" value={myProducts} subtitle="Products you supply" icon={Package} color="#3b82f6" link="/my-products" />
            <KPICard title="Purchase Orders" value={purchaseOrders} subtitle="Pending orders" icon={ShoppingCart} color="#8b5cf6" link="/purchase-orders" />
            <KPICard title="Total Revenue" value={fmt(supplierRevenue)} subtitle="From your products" icon={DollarSign} color="#10b981" link="/supplier/revenue" />
            <KPICard title="Shipments" value={shipments} subtitle="In transit" icon={Truck} color="#f59e0b" link="/shipments" />
          </div>
          <div style={s.welcomeCard}>
            <h3 style={{ ...s.welcomeTitle, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Package size={20} />
              Supplier Portal
            </h3>
            <p style={s.welcomeText}>Manage your products, track purchase orders, and monitor shipments.</p>
          </div>
        </div>
      )}

      {isCustomer && (
        <div>
          {/* Customer Profile Banner */}
          <div style={{ ...s.welcomeCard, display: 'flex', flexDirection: 'column', gap: 10, padding: 24, marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ ...s.welcomeTitle, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building size={20} color="#2563eb" />
                  {user?.company_name || 'Individual Portal'}
                </h3>
                <p style={s.welcomeText}>
                  Account Type: <strong style={{ color: '#60a5fa', textTransform: 'capitalize' }}>{user?.customer_type || 'Public'}</strong>
                </p>
                {user?.full_name && <p style={{ ...s.welcomeText, fontSize: 13, marginTop: 4 }}>Contact Person: {user.full_name}</p>}
              </div>
              <span style={{ ...s.badge, background: '#dcfce7', color: '#166534', padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Activity size={14} /> Network Active
              </span>
            </div>
          </div>

          <div style={s.kpiGrid}>
            <KPICard title="My Orders" value={myOrders} subtitle="Total orders placed" icon={ShoppingCart} color="#8b5cf6" link="/purchases" />
            <KPICard title="Total Spent" value={fmt(totalSpent)} subtitle="Lifetime purchase value" icon={DollarSign} color="#10b981" link="/purchases" />
          </div>

          <div style={s.quickLinksGrid}>
            <Link to="/purchases" style={s.quickLink}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                <FileText size={16} /> Purchase Orders
              </span>
            </Link>
            <Link to="/shipments" style={s.quickLink}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                <Truck size={16} /> Shipping & Tracking
              </span>
            </Link>
          </div>

          {/* Suppliers Network */}
          <div style={{ ...s.tableCard, marginTop: 24 }}>
            <div style={s.tableHeader}>
              <h3 style={{ ...s.chartTitle, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Factory size={20} color="#2563eb" />
                Listed Supply Chain Suppliers & Vendors
              </h3>
            </div>
            <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 16 }}>
              Select a listed supplier below to view performance metrics and quickly initiate a purchase order.
            </p>
            <div style={s.supplierGrid}>
              {suppliers.map(sup => (
                <div key={sup.id} style={s.supplierCard}>
                  <div style={s.supHeader}>
                    <div style={s.supName}>{sup.name}</div>
                    <div style={s.supRating}>★ {sup.rating || '5.0'}</div>
                  </div>
                  <div style={s.supBody}>
                    <div style={s.supRow}>
                      <span style={{ color: '#64748b' }}>Category:</span>
                      <span style={{ color: '#f1f5f9' }}>{sup.product_categories || 'Raw Materials'}</span>
                    </div>
                    <div style={s.supRow}>
                      <span style={{ color: '#64748b' }}>Avg. Lead Time:</span>
                      <span style={{ color: '#f59e0b' }}>{sup.lead_time_days || 5} days</span>
                    </div>
                    <div style={s.supRow}>
                      <span style={{ color: '#64748b' }}>Contact:</span>
                      <span style={{ color: '#cbd5e1' }}>{sup.contact_person || 'Representative'}</span>
                    </div>
                  </div>
                  <div style={s.supFooter}>
                    <Link to={`/purchases?supplier_id=${sup.id}`} style={s.supOrderBtn}>
                      🛒 Order Inventory
                    </Link>
                  </div>
                </div>
              ))}
              {suppliers.length === 0 && (
                <div style={{ color: '#475569', textAlign: 'center', padding: 20, width: '100%' }}>No listed suppliers found</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { fontFamily: "'Inter', -apple-system, sans-serif", padding: '28px', background: '#f8fafc', minHeight: '100vh' },
  loading: { color: '#64748b', textAlign: 'center', paddingTop: 80, fontFamily: "'Inter', sans-serif" },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 },
  h1: { fontSize: 24, fontWeight: 700, color: '#0f172a', margin: 0 },
  subtitle: { fontSize: 14, color: '#64748b', marginTop: 4 },
  roleBadgeAdmin: { background: '#dc2626', color: '#fff', padding: '2px 8px', borderRadius: 20, fontSize: 11, marginLeft: 8 },
  roleBadgeStaff: { background: '#3b82f6', color: '#fff', padding: '2px 8px', borderRadius: 20, fontSize: 11, marginLeft: 8 },
  roleBadgeSupplier: { background: '#f59e0b', color: '#fff', padding: '2px 8px', borderRadius: 20, fontSize: 11, marginLeft: 8 },
  roleBadgeCustomer: { background: '#10b981', color: '#fff', padding: '2px 8px', borderRadius: 20, fontSize: 11, marginLeft: 8 },
  kpiGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 16, marginBottom: 24 },
  kpiCard: { background: '#ffffff', borderRadius: 14, padding: 22, border: '1px solid #e2e8f0', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' },
  kpiTop: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' },
  kpiTitle: { fontSize: 13, color: '#64748b', marginBottom: 6, fontWeight: 600 },
  kpiValue: { fontSize: 26, fontWeight: 800, lineHeight: 1, color: '#0f172a' },
  kpiSub: { fontSize: 12, color: '#475569', marginTop: 4 },
  kpiIcon: { width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  chartsRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 },
  chartCard: { background: '#ffffff', borderRadius: 14, padding: 22, border: '1px solid #e2e8f0', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' },
  chartTitle: { fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 16px' },
  noData: { color: '#64748b', textAlign: 'center', padding: 40 },
  bottomRow: { display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 16 },
  tableCard: { background: '#ffffff', borderRadius: 14, padding: 22, border: '1px solid #e2e8f0', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' },
  tableHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  viewAll: { fontSize: 13, color: '#2563eb', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '12px 16px', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' },
  td: { padding: '16px', borderBottom: '1px solid #f1f5f9', fontSize: 13, color: '#334155', fontWeight: 500 },
  badge: { background: 'rgba(59,130,246,0.15)', color: '#60a5fa', padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 600 },
  stockList: { display: 'flex', flexDirection: 'column', gap: 10 },
  stockItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #f1f5f9' },
  stockIcon: { width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 },
  stockInfo: { flex: 1 },
  stockName: { fontSize: 14, fontWeight: 600, color: '#0f172a' },
  stockMeta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  stockQty: { fontSize: 15, fontWeight: 800, color: '#0f172a' },
  stockReorder: { fontSize: 11, color: '#64748b', marginTop: 2 },
  welcomeCard: { background: '#ffffff', borderRadius: 16, padding: 24, marginBottom: 24, border: '1px solid #e2e8f0', boxShadow: '0 10px 30px rgba(0,0,0,0.03)' },
  welcomeTitle: { fontSize: 18, fontWeight: 800, color: '#0f172a', margin: '0 0 8px 0' },
  welcomeText: { fontSize: 14, color: '#64748b', margin: 0 },
  quickLinksGrid: { display: 'flex', gap: 16, marginTop: 16, flexWrap: 'wrap' },
  quickLink: { background: '#f8fafc', borderRadius: 12, padding: 12, textAlign: 'center', textDecoration: 'none', color: '#2563eb', border: '1px solid #e2e8f0', fontWeight: 700, fontSize: 13, transition: 'background 0.2s' },
  supplierGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16 },
  supplierCard: { background: '#ffffff', borderRadius: 14, padding: 18, border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' },
  supHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  supName: { fontSize: 15, fontWeight: 800, color: '#0f172a' },
  supRating: { fontSize: 12, fontWeight: 800, color: '#d97706', background: '#fef3c7', padding: '2px 8px', borderRadius: 6 },
  supCat: { fontSize: 12, color: '#64748b', display: 'inline-block', background: '#f1f5f9', padding: '3px 8px', borderRadius: 6, marginBottom: 12 },
  supBody: { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, marginBottom: 16 },
  supRow: { display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(51,65,85,0.3)', paddingBottom: 4 },
  supFooter: { display: 'flex' },
  supOrderBtn: { background: 'linear-gradient(135deg, #2563eb, #4f46e5)', color: '#fff', border: 'none', padding: '8px', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12, textDecoration: 'none', width: '100%' },
};