// src/pages/Dashboard.js
import { AlertTriangle, ArrowUpRight, Bell, DollarSign, Package, ShoppingCart, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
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
  return link ? <Link to={link} style={{ textDecoration:'none' }}>{card}</Link> : card;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/dashboard').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={s.loading}>Loading dashboard...</div>;
  if (!data) return <div style={s.loading}>Error loading dashboard</div>;

  const { inventory, sales_today, sales_month, recent_sales, low_stock_items, top_categories, unread_notifications } = data;

  const fmt = n => n >= 1000000 ? `$${(n/1000000).toFixed(1)}M` : n >= 1000 ? `$${(n/1000).toFixed(1)}K` : `$${Number(n||0).toFixed(2)}`;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.h1}>Dashboard</h1>
        <span style={s.date}>{new Date().toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}</span>
      </div>

      {/* KPI Grid */}
      <div style={s.kpiGrid}>
        <KPICard title="Total Products" value={inventory?.total_products || 0} subtitle={`${inventory?.low_stock_count || 0} low stock`} icon={Package} color="#3b82f6" link="/inventory" />
        <KPICard title="Inventory Value" value={fmt(inventory?.total_value)} subtitle="Current stock value" icon={DollarSign} color="#10b981" link="/inventory" />
        <KPICard title="Today's Revenue" value={fmt(sales_today?.revenue)} subtitle={`${sales_today?.orders || 0} orders`} icon={ShoppingCart} color="#8b5cf6" link="/sales" />
        <KPICard title="Monthly Revenue" value={fmt(sales_month?.revenue)} subtitle={`${sales_month?.orders || 0} orders`} icon={TrendingUp} color="#f59e0b" link="/finance" />
        <KPICard title="Low Stock Alerts" value={inventory?.low_stock_count || 0} subtitle="Need reorder" icon={AlertTriangle} color="#ef4444" link="/inventory?low_stock=true" />
        <KPICard title="Notifications" value={unread_notifications || 0} subtitle="Unread alerts" icon={Bell} color="#06b6d4" link="/notifications" />
      </div>

      {/* Charts row */}
      <div style={s.chartsRow}>
        {/* Top categories pie */}
        <div style={s.chartCard}>
          <h3 style={s.chartTitle}>Revenue by Category (30 days)</h3>
          {top_categories?.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={top_categories} dataKey="revenue" nameKey="category" cx="50%" cy="50%" outerRadius={90} label={({ category, percent }) => `${category} ${(percent*100).toFixed(0)}%`}>
                  {top_categories.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={v => fmt(v)} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div style={s.noData}>No sales data yet</div>}
        </div>

        {/* Units by category bar */}
        <div style={s.chartCard}>
          <h3 style={s.chartTitle}>Units Sold by Category</h3>
          {top_categories?.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={top_categories}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="category" tick={{ fill:'#94a3b8', fontSize:12 }} />
                <YAxis tick={{ fill:'#94a3b8', fontSize:12 }} />
                <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }} />
                <Bar dataKey="units" fill="#3b82f6" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div style={s.noData}>No sales data yet</div>}
        </div>
      </div>

      {/* Bottom row */}
      <div style={s.bottomRow}>
        {/* Recent sales */}
        <div style={s.tableCard}>
          <div style={s.tableHeader}>
            <h3 style={s.chartTitle}>Recent Sales</h3>
            <Link to="/sales" style={s.viewAll}>View All <ArrowUpRight size={14} /></Link>
          </div>
          <table style={s.table}>
            <thead><tr>
              {['Product','Category','Qty','Amount','Date'].map(h => <th key={h} style={s.th}>{h}</th>)}
            </tr></thead>
            <tbody>
              {(recent_sales||[]).slice(0,8).map(sale => (
                <tr key={sale.id} style={s.tr}>
                  <td style={s.td}>{sale.product_name}</td>
                  <td style={s.td}><span style={s.badge}>{sale.category}</span></td>
                  <td style={s.td}>{sale.quantity}</td>
                  <td style={{ ...s.td, color:'#10b981' }}>{fmt(sale.total_amount)}</td>
                  <td style={s.td}>{new Date(sale.sale_date).toLocaleDateString()}</td>
                </tr>
              ))}
              {(!recent_sales || recent_sales.length === 0) && (
                <tr><td colSpan={5} style={{ ...s.td, textAlign:'center', color:'#475569' }}>No sales yet</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Low stock */}
        <div style={s.tableCard}>
          <div style={s.tableHeader}>
            <h3 style={s.chartTitle}>⚠ Low Stock Items</h3>
            <Link to="/inventory?low_stock=true" style={s.viewAll}>View All <ArrowUpRight size={14} /></Link>
          </div>
          <div style={s.stockList}>
            {(low_stock_items||[]).map(item => (
              <div key={item.id} style={s.stockItem}>
                <div>
                  <div style={s.stockName}>{item.name}</div>
                  <div style={s.stockMeta}>{item.category} • {item.brand}</div>
                </div>
                <div style={{ textAlign:'right' }}>
                  <div style={{ ...s.stockQty, color: item.stock_quantity === 0 ? '#ef4444' : '#f59e0b' }}>
                    {item.stock_quantity} units
                  </div>
                  <div style={s.stockReorder}>Reorder: {item.reorder_point}</div>
                </div>
              </div>
            ))}
            {(!low_stock_items || low_stock_items.length === 0) && (
              <div style={{ color:'#10b981', textAlign:'center', padding:20 }}>✅ All stock levels healthy</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const s = {
  page:{fontFamily:'Inter,sans-serif'},
  loading:{color:'#64748b',textAlign:'center',paddingTop:80},
  header:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:24},
  h1:{fontSize:24,fontWeight:700,color:'#f1f5f9',margin:0},
  date:{fontSize:13,color:'#64748b'},
  kpiGrid:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))',gap:16,marginBottom:24},
  kpiCard:{background:'#1e293b',borderRadius:12,padding:20,border:'1px solid #334155'},
  kpiTop:{display:'flex',alignItems:'flex-start',justifyContent:'space-between'},
  kpiTitle:{fontSize:13,color:'#64748b',marginBottom:6,fontWeight:500},
  kpiValue:{fontSize:26,fontWeight:700,lineHeight:1},
  kpiSub:{fontSize:12,color:'#475569',marginTop:4},
  kpiIcon:{width:48,height:48,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center'},
  chartsRow:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:24},
  chartCard:{background:'#1e293b',borderRadius:12,padding:20,border:'1px solid #334155'},
  chartTitle:{fontSize:15,fontWeight:600,color:'#f1f5f9',margin:'0 0 16px'},
  noData:{color:'#475569',textAlign:'center',padding:40},
  bottomRow:{display:'grid',gridTemplateColumns:'1.5fr 1fr',gap:16},
  tableCard:{background:'#1e293b',borderRadius:12,padding:20,border:'1px solid #334155'},
  tableHeader:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16},
  viewAll:{fontSize:13,color:'#60a5fa',textDecoration:'none',display:'flex',alignItems:'center',gap:4},
  table:{width:'100%',borderCollapse:'collapse'},
  th:{padding:'8px 10px',textAlign:'left',fontSize:12,color:'#64748b',borderBottom:'1px solid #334155',fontWeight:600},
  tr:{'&:hover':{background:'#0f172a'}},
  td:{padding:'9px 10px',fontSize:13,color:'#cbd5e1',borderBottom:'1px solid rgba(51,65,85,0.5)'},
  badge:{background:'rgba(59,130,246,0.15)',color:'#60a5fa',padding:'2px 8px',borderRadius:10,fontSize:11,fontWeight:600},
  stockList:{display:'flex',flexDirection:'column',gap:10},
  stockItem:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',padding:'10px 0',borderBottom:'1px solid #334155'},
  stockName:{fontSize:13,fontWeight:600,color:'#e2e8f0'},
  stockMeta:{fontSize:11,color:'#64748b',marginTop:2},
  stockQty:{fontSize:15,fontWeight:700},
  stockReorder:{fontSize:11,color:'#475569',marginTop:2},
};