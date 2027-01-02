import { AlertTriangle, ArrowRight, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDate, formatMoney } from '../config/brand';
import API from '../utils/api';

const RISK_STYLES = {
  Low: { background: '#ecf7f5', color: '#0f766e', border: '#bde0da' },
  Medium: { background: '#fff5e8', color: '#b45309', border: '#f2d3a7' },
  High: { background: '#fef2f1', color: '#b42318', border: '#f0b8b5' },
  Critical: { background: '#10202e', color: '#ffffff', border: '#10202e' },
};

const ROLE_STYLES = {
  admin: { background: '#edf5fa', color: '#0f5a8a' },
  staff: { background: '#f1f5f9', color: '#314152' },
  supplier: { background: '#fff5e8', color: '#b45309' },
  customer: { background: '#ecf7f5', color: '#0f766e' },
};

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [pendingPOs, setPendingPOs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [actions, setActions] = useState([]);

  const loadData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [dashRes, vendorsRes, approvalsRes, poRes, actionRes] = await Promise.allSettled([
        API.get('/dashboard/admin'),
        API.get('/vendors/'),
        API.get('/vendors/approvals/pending'),
        API.get('/purchases?status=Pending'),
        API.get('/dashboard/action-inbox'),
      ]);

      if (dashRes.status === 'fulfilled') {
        setData(dashRes.value.data);
      } else {
        setError(dashRes.reason?.response?.data?.error || 'Could not load dashboard metrics.');
        setData({
          inventory: { total_products: 0, low_stock_count: 0, total_value: 0 },
          sales_today: { revenue: 0, orders: 0 },
          sales_month: { revenue: 0, orders: 0 },
          total_revenue: 0,
          total_profit: 0,
          pending_orders: 0,
          recent_sales: [],
          low_stock_items: [],
          top_categories: [],
          recent_users: [],
          user_stats: { total_users: 0, total_suppliers: 0, total_customers: 0, total_staff: 0 },
        });
      }

      setVendors(vendorsRes.status === 'fulfilled' ? (vendorsRes.value.data.items || []) : []);
      setPendingApprovals(approvalsRes.status === 'fulfilled' ? (approvalsRes.value.data.items || []) : []);
      setPendingPOs(poRes.status === 'fulfilled' ? (poRes.value.data.items || []) : []);
      setActions(actionRes.status === 'fulfilled' ? (actionRes.value.data.items || []) : []);
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  if (loading) {
    return <div className="scm-page"><div style={s.loading}>Loading control tower...</div></div>;
  }

  const inventory = data?.inventory || {};
  const salesMonth = data?.sales_month || {};
  const salesToday = data?.sales_today || {};
  const totalRevenue = Number(data?.total_revenue || 0);
  const totalProfit = Number(data?.total_profit || 0);
  const marginPct = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0.0';
  const topCategories = (data?.top_categories || []).map((c) => ({
    ...c,
    revenue: Number(c.revenue || 0),
    units: Number(c.units || 0),
  }));
  const recentSales = data?.recent_sales || [];
  const lowStockItems = data?.low_stock_items || [];
  const recentUsers = data?.recent_users || [];
  const userStats = data?.user_stats || {};

  const activeVendors = vendors.filter((v) => v.vendor_status === 'Active').length;
  const highRiskVendors = vendors.filter((v) => v.risk_level === 'High' || v.risk_level === 'Critical').length;
  const pendingOrderCount = Number(data?.pending_orders || pendingPOs.length || 0);
  const lowStockCount = Number(inventory.low_stock_count || 0);

  return (
    <div className="scm-page">
      <div className="scm-header">
        <div>
          <h1 className="scm-title">Executive Overview</h1>
          <p className="scm-subtitle">
            Owner control tower — trade revenue, godown valuation, vendor risk, and team access
            {lastUpdated && ` · Updated ${lastUpdated.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`}
          </p>
        </div>
        <div style={s.actions}>
          <button type="button" className="scm-btn-secondary" onClick={() => loadData(true)} disabled={refreshing}>
            <RefreshCw size={13} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
          <Link to="/inventory" className="scm-btn-secondary">Inventory</Link>
          <Link to="/sales" className="scm-btn-primary">Orders</Link>
        </div>
      </div>

      {error && (
        <div style={s.errorBanner}>
          <AlertTriangle size={14} />
          <span>{error}</span>
        </div>
      )}

      {actions.length > 0 && (
        <section style={s.actionInbox}>
          <div style={s.actionInboxHeader}>
            <strong style={s.actionInboxTitle}>Action Inbox</strong>
            <span style={s.actionInboxCount}>{actions.length} exceptions</span>
          </div>
          <div style={s.actionInboxGrid}>
            {actions.slice(0, 8).map((action) => (
              <Link key={`${action.type}-${action.reference_id}`} to={action.link} style={s.actionCard}>
                <span style={{
                  ...s.actionPriority,
                  background: action.priority === 'critical' ? '#b42318'
                    : action.priority === 'high' ? '#b45309'
                    : action.priority === 'medium' ? '#0f5a8a'
                    : '#516172',
                }}>
                  {action.priority}
                </span>
                <strong style={s.actionCardTitle}>{action.title}</strong>
                <span style={s.actionCardDetail}>{action.detail}</span>
                <span style={s.actionCardLink}>Open <ArrowRight size={12} /></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Decision Action Strip */}
      {(lowStockCount > 0 || pendingOrderCount > 0 || pendingApprovals.length > 0) && (
        <section style={s.actionStrip}>
          <span style={s.actionTag}>Action Required</span>
          <div style={s.actionItems}>
            {lowStockCount > 0 && (
              <Link to="/inventory?low_stock=true" style={s.actionLink}>
                {lowStockCount} SKU{lowStockCount === 1 ? '' : 's'} below reorder point <ArrowRight size={12} />
              </Link>
            )}
            {pendingOrderCount > 0 && (
              <Link to="/purchases" style={s.actionLink}>
                {pendingOrderCount} pending purchase order{pendingOrderCount === 1 ? '' : 's'} <ArrowRight size={12} />
              </Link>
            )}
            {pendingApprovals.length > 0 && (
              <Link to="/vendors" style={s.actionLink}>
                {pendingApprovals.length} vendor approval{pendingApprovals.length === 1 ? '' : 's'} <ArrowRight size={12} />
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Executive KPI Row */}
      <section style={s.kpiGrid}>
        <Link to="/finance" style={s.kpiCard}>
          <div style={s.kpiLabel}>Revenue (This Month)</div>
          <div className="tabular" style={s.kpiValue}>{formatMoney(salesMonth.revenue, { compact: true })}</div>
          <div style={s.kpiFoot}>{salesMonth.orders || 0} orders MTD · {formatMoney(salesToday.revenue, { compact: true })} today</div>
        </Link>

        <Link to="/finance" style={s.kpiCard}>
          <div style={s.kpiLabel}>Gross Profit &amp; Margin</div>
          <div className="tabular" style={{ ...s.kpiValue, color: '#0f766e' }}>{formatMoney(totalProfit, { compact: true })}</div>
          <div style={s.kpiFoot}>{marginPct}% margin on {formatMoney(totalRevenue, { compact: true })} total</div>
        </Link>

        <Link to="/inventory" style={s.kpiCard}>
          <div style={s.kpiLabel}>Godown Stock Value</div>
          <div className="tabular" style={s.kpiValue}>{formatMoney(inventory.total_value, { compact: true })}</div>
          <div style={s.kpiFoot}>{inventory.total_products || 0} active SKUs · {lowStockCount} low stock</div>
        </Link>

        <Link to="/purchases" style={s.kpiCard}>
          <div style={s.kpiLabel}>Open Authorizations</div>
          <div className="tabular" style={{ ...s.kpiValue, color: pendingOrderCount + pendingApprovals.length > 0 ? '#b45309' : '#10202e' }}>
            {pendingOrderCount + pendingApprovals.length}
          </div>
          <div style={s.kpiFoot}>{pendingOrderCount} POs · {pendingApprovals.length} vendor approvals</div>
        </Link>
      </section>

      {/* Analytics Row */}
      <section style={s.twoCol}>
        <div className="scm-panel">
          <div style={s.panelHeader}>
            <div>
              <h2 style={s.panelTitle}>Revenue by Category (30 Days)</h2>
              <div style={s.panelSub}>Commercial value across active product lines</div>
            </div>
            <Link to="/reports" style={s.panelLink}>Reports <ArrowRight size={12} /></Link>
          </div>
          <div style={s.chartWrap}>
            {topCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height={225}>
                <BarChart data={topCategories} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)} />
                  <Tooltip formatter={(val) => [formatMoney(val, { decimals: 2 }), 'Revenue']} contentStyle={s.tooltip} cursor={{ fill: '#f3f6f9' }} />
                  <Bar dataKey="revenue" fill="#0f5a8a" radius={[2, 2, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div style={s.emptyChart}>No category sales recorded in the last 30 days.</div>}
          </div>
        </div>

        <div className="scm-panel">
          <div style={s.panelHeader}>
            <div>
              <h2 style={s.panelTitle}>Units Dispatched by Category</h2>
              <div style={s.panelSub}>Volume movement for restock planning</div>
            </div>
            <Link to="/forecast" style={s.panelLink}>Forecast <ArrowRight size={12} /></Link>
          </div>
          <div style={s.chartWrap}>
            {topCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height={225}>
                <BarChart data={topCategories} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip formatter={(val) => [val, 'Units']} contentStyle={s.tooltip} cursor={{ fill: '#f3f6f9' }} />
                  <Bar dataKey="units" fill="#0f766e" radius={[2, 2, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div style={s.emptyChart}>No dispatch volume recorded in the last 30 days.</div>}
          </div>
        </div>
      </section>

      {/* Governance & Team Row */}
      <section style={s.twoCol}>
        <div className="scm-panel">
          <div style={s.panelHeader}>
            <div>
              <h2 style={s.panelTitle}>Vendor Governance</h2>
              <div style={s.panelSub}>Partner risk profile &amp; approval status</div>
            </div>
            <Link to="/vendors" style={s.panelLink}>Vendors <ArrowRight size={12} /></Link>
          </div>
          <div style={s.miniStats}>
            <div style={s.miniCell}><strong className="tabular" style={s.miniVal}>{vendors.length}</strong><span style={s.miniLbl}>Total</span></div>
            <div style={s.miniCell}><strong className="tabular" style={{ ...s.miniVal, color: '#0f766e' }}>{activeVendors}</strong><span style={s.miniLbl}>Active</span></div>
            <div style={s.miniCell}><strong className="tabular" style={{ ...s.miniVal, color: '#b45309' }}>{pendingApprovals.length}</strong><span style={s.miniLbl}>Pending</span></div>
            <div style={s.miniCell}><strong className="tabular" style={{ ...s.miniVal, color: highRiskVendors > 0 ? '#b42318' : '#10202e' }}>{highRiskVendors}</strong><span style={s.miniLbl}>High Risk</span></div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Code</th>
                  <th style={s.th}>Company</th>
                  <th style={s.th}>Group</th>
                  <th style={s.th}>Risk</th>
                  <th style={s.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {vendors.slice(0, 5).map((v) => {
                  const rs = RISK_STYLES[v.risk_level] || RISK_STYLES.Medium;
                  return (
                    <tr key={v.id} style={s.tr}>
                      <td className="mono" style={{ ...s.td, fontSize: 11.5 }}>{v.vendor_number || `BP-${v.id}`}</td>
                      <td style={{ ...s.td, fontWeight: 600, color: '#10202e' }}>{v.company_name}</td>
                      <td style={s.td}>{v.vendor_group || '—'}</td>
                      <td style={s.td}><span style={{ ...s.pill, background: rs.background, color: rs.color, borderColor: rs.border }}>{v.risk_level || 'Medium'}</span></td>
                      <td style={s.td}>{v.vendor_status || 'Prospect'}</td>
                    </tr>
                  );
                })}
                {vendors.length === 0 && <tr><td colSpan={5} style={s.tdEmpty}>No vendor records registered yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="scm-panel">
          <div style={s.panelHeader}>
            <div>
              <h2 style={s.panelTitle}>Team &amp; Trade Accounts</h2>
              <div style={s.panelSub}>Registered users by access tier</div>
            </div>
            <Link to="/users" style={s.panelLink}>Manage <ArrowRight size={12} /></Link>
          </div>
          <div style={s.miniStats}>
            <div style={s.miniCell}><strong className="tabular" style={s.miniVal}>{userStats.total_users || 0}</strong><span style={s.miniLbl}>Total</span></div>
            <div style={s.miniCell}><strong className="tabular" style={s.miniVal}>{userStats.total_staff || 0}</strong><span style={s.miniLbl}>Staff</span></div>
            <div style={s.miniCell}><strong className="tabular" style={s.miniVal}>{userStats.total_suppliers || 0}</strong><span style={s.miniLbl}>Suppliers</span></div>
            <div style={s.miniCell}><strong className="tabular" style={s.miniVal}>{userStats.total_customers || 0}</strong><span style={s.miniLbl}>Buyers</span></div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>User</th>
                  <th style={s.th}>Email</th>
                  <th style={s.th}>Role</th>
                  <th style={s.th}>Joined</th>
                </tr>
              </thead>
              <tbody>
                {recentUsers.slice(0, 5).map((u) => {
                  const role = (u.role || 'staff').toLowerCase();
                  const rs = ROLE_STYLES[role] || ROLE_STYLES.staff;
                  return (
                    <tr key={u.id} style={s.tr}>
                      <td style={{ ...s.td, fontWeight: 600, color: '#10202e' }}>{u.full_name || u.username}</td>
                      <td style={{ ...s.td, color: '#516172' }}>{u.email}</td>
                      <td style={s.td}><span style={{ ...s.roleBadge, background: rs.background, color: rs.color }}>{role}</span></td>
                      <td className="mono" style={{ ...s.td, fontSize: 11 }}>{formatDate(u.created_at)}</td>
                    </tr>
                  );
                })}
                {recentUsers.length === 0 && <tr><td colSpan={4} style={s.tdEmpty}>No accounts registered yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Orders & Stock Exceptions Row */}
      <section style={s.bottomGrid}>
        <div className="scm-panel">
          <div style={s.panelHeader}>
            <div>
              <h2 style={s.panelTitle}>Recent Sales Orders</h2>
              <div style={s.panelSub}>Latest posted transactions</div>
            </div>
            <Link to="/sales" style={s.panelLink}>All Orders <ArrowRight size={12} /></Link>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Ref</th>
                  <th style={s.th}>Product</th>
                  <th style={s.th}>Category</th>
                  <th style={{ ...s.th, textAlign: 'right' }}>Qty</th>
                  <th style={{ ...s.th, textAlign: 'right' }}>Amount</th>
                  <th style={s.th}>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.slice(0, 6).map((sale) => (
                  <tr key={sale.id} style={s.tr}>
                    <td className="mono" style={{ ...s.td, fontSize: 11.5, color: '#0f5a8a', fontWeight: 600 }}>SO-{String(sale.id).padStart(4, '0')}</td>
                    <td style={{ ...s.td, fontWeight: 500, color: '#10202e' }}>{sale.product_name || '—'}</td>
                    <td style={s.td}>{sale.category || '—'}</td>
                    <td className="tabular" style={{ ...s.td, textAlign: 'right' }}>{sale.quantity}</td>
                    <td className="tabular" style={{ ...s.td, textAlign: 'right', fontWeight: 600, color: '#10202e' }}>{formatMoney(sale.total_amount)}</td>
                    <td className="mono" style={{ ...s.td, fontSize: 11 }}>{formatDate(sale.sale_date)}</td>
                  </tr>
                ))}
                {recentSales.length === 0 && <tr><td colSpan={6} style={s.tdEmpty}>No sales transactions recorded.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="scm-panel">
          <div style={s.panelHeader}>
            <div>
              <h2 style={s.panelTitle}>Low Stock Exceptions</h2>
              <div style={s.panelSub}>Items requiring replenishment</div>
            </div>
            <Link to="/inventory?low_stock=true" style={s.panelLink}>Manage <ArrowRight size={12} /></Link>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Item</th>
                  <th style={{ ...s.th, textAlign: 'right' }}>On Hand</th>
                  <th style={{ ...s.th, textAlign: 'right' }}>Reorder</th>
                </tr>
              </thead>
              <tbody>
                {lowStockItems.slice(0, 6).map((item) => (
                  <tr key={item.id} style={s.tr}>
                    <td style={s.td}>
                      <div style={{ fontWeight: 600, color: '#10202e' }}>{item.name}</div>
                      <div style={{ fontSize: 11, color: '#667788' }}>{item.category}</div>
                    </td>
                    <td className="tabular" style={{ ...s.td, textAlign: 'right', fontWeight: 700, color: Number(item.stock_quantity) === 0 ? '#b42318' : '#b45309' }}>{item.stock_quantity}</td>
                    <td className="tabular" style={{ ...s.td, textAlign: 'right', color: '#667788' }}>{item.reorder_point}</td>
                  </tr>
                ))}
                {lowStockItems.length === 0 && <tr><td colSpan={3} style={s.tdEmpty}>All items are above reorder thresholds.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

const s = {
  loading: { padding: '64px 24px', textAlign: 'center', color: '#667788', fontSize: 13 },
  actions: { display: 'flex', alignItems: 'center', gap: 8 },
  errorBanner: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', marginBottom: 14, background: '#fef2f1', border: '1px solid #f0b8b5', borderRadius: 3, color: '#9a1b12', fontSize: 12 },
  actionStrip: { display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', padding: '10px 14px', marginBottom: 14, background: '#fff5e8', border: '1px solid #f2d3a7', borderRadius: 4 },
  actionTag: { fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#9c4a00', background: '#fde6c4', padding: '3px 7px', borderRadius: 2 },
  actionItems: { display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' },
  actionLink: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: '#7c3a00' },
  actionInbox: { background:'#ffffff', border:'1px solid #d8dee6', borderRadius:4, padding:14, marginBottom:14 },
  actionInboxHeader: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 },
  actionInboxTitle: { fontSize:13, color:'#10202e' },
  actionInboxCount: { fontSize:11, color:'#667788' },
  actionInboxGrid: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))', gap:8 },
  actionCard: { display:'flex', flexDirection:'column', gap:5, padding:'10px 12px', border:'1px solid #e2e8f0', borderRadius:3, background:'#f8fafb', color:'#10202e', textDecoration:'none' },
  actionPriority: { alignSelf:'flex-start', color:'#fff', borderRadius:2, padding:'2px 6px', fontSize:9, fontWeight:800, textTransform:'uppercase' },
  actionCardTitle: { fontSize:12, lineHeight:1.35 },
  actionCardDetail: { fontSize:10.5, color:'#667788' },
  actionCardLink: { display:'inline-flex', alignItems:'center', gap:3, fontSize:10.5, color:'#0f5a8a', marginTop:3 },
  kpiGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 16 },
  kpiCard: { display: 'block', background: '#ffffff', border: '1px solid #d8dee6', borderRadius: 4, padding: '15px 18px' },
  kpiLabel: { fontSize: 11, fontWeight: 700, color: '#516172', textTransform: 'uppercase', letterSpacing: '0.04em' },
  kpiValue: { fontSize: 24, fontWeight: 700, color: '#10202e', margin: '7px 0 4px', lineHeight: 1.15 },
  kpiFoot: { fontSize: 11, color: '#667788' },
  twoCol: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 14, marginBottom: 14 },
  bottomGrid: { display: 'grid', gridTemplateColumns: 'minmax(0, 1.55fr) minmax(0, 1fr)', gap: 14 },
  panelHeader: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, padding: '13px 16px', borderBottom: '1px solid #e9edf2' },
  panelTitle: { fontSize: 13, fontWeight: 700, color: '#10202e', margin: 0 },
  panelSub: { fontSize: 11, color: '#667788', marginTop: 2 },
  panelLink: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: '#0f5a8a', whiteSpace: 'nowrap' },
  chartWrap: { padding: '14px 16px 12px' },
  tooltip: { background: '#ffffff', border: '1px solid #c4cdd6', borderRadius: 3, fontSize: 12, color: '#10202e' },
  emptyChart: { height: 225, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#667788', fontSize: 12 },
  miniStats: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', background: '#f8fafb', borderBottom: '1px solid #e9edf2' },
  miniCell: { padding: '9px 14px', display: 'flex', flexDirection: 'column', gap: 1, borderRight: '1px solid #eef1f5' },
  miniVal: { fontSize: 17, fontWeight: 700, color: '#10202e' },
  miniLbl: { fontSize: 10, color: '#667788', textTransform: 'uppercase', letterSpacing: '0.03em' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '8px 14px', fontSize: 11, fontWeight: 600, color: '#516172', background: '#f4f6f8', borderBottom: '1px solid #d8dee6', whiteSpace: 'nowrap' },
  tr: { borderBottom: '1px solid #edf0f4' },
  td: { padding: '9px 14px', fontSize: 12, color: '#314152', verticalAlign: 'middle' },
  tdEmpty: { padding: '22px 14px', textAlign: 'center', fontSize: 12, color: '#667788' },
  pill: { display: 'inline-block', padding: '2px 7px', borderRadius: 2, border: '1px solid transparent', fontSize: 10, fontWeight: 600, textTransform: 'uppercase' },
  roleBadge: { display: 'inline-block', padding: '2px 7px', borderRadius: 2, fontSize: 10, fontWeight: 600, textTransform: 'uppercase' },
};
