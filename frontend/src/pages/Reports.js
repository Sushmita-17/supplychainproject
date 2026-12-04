// src/pages/Reports.js
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import API from '../utils/api';

const COLORS = ['#3b82f6','#10b981','#8b5cf6','#f59e0b','#ef4444','#06b6d4','#ec4899'];

export default function Reports() {
  const [inventory, setInventory]   = useState([]);
  const [sales, setSales]           = useState([]);
  const [suppliers, setSuppliers]   = useState([]);
  const [customers, setCustomers]   = useState([]);
  const [shipments, setShipments]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [activeTab, setActiveTab]   = useState('overview');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      API.get('/reports/inventory'),
      API.get('/reports/sales'),
      API.get('/reports/suppliers'),
      API.get('/reports/customers'),
      API.get('/reports/shipments'),
    ]).then(([inv, sal, sup, cus, shi]) => {
      setInventory(inv.data.items || []);
      setSales(sal.data.items     || []);
      setSuppliers(sup.data.items || []);
      setCustomers(cus.data.items || []);
      setShipments(shi.data.items || []);
    }).finally(() => setLoading(false));
  }, []);

  const fmt  = n => `$${Number(n||0).toLocaleString('en',{maximumFractionDigits:0})}`;
  const fmtK = n => n >= 1000 ? `$${(n/1000).toFixed(1)}K` : fmt(n);

  // Summary stats
  const totalRevenue  = sales.reduce((a,s)  => a + Number(s.revenue||0),      0);
  const totalProfit   = sales.reduce((a,s)  => a + Number(s.profit||0),       0);
  const totalProducts = inventory.length;
  const lowStock      = inventory.filter(i  => i.stock_status === 'Low Stock' || i.stock_status === 'Out of Stock').length;
  const topCustomer   = customers[0];
  const topSupplier   = suppliers.sort((a,b) => b.total_orders - a.total_orders)[0];

  // Category pie data
  const catData = inventory.reduce((acc, item) => {
    const existing = acc.find(a => a.name === item.category);
    if (existing) existing.value += 1;
    else acc.push({ name: item.category, value: 1 });
    return acc;
  }, []);

  // Stock status pie
  const stockStatus = [
    { name:'In Stock',     value: inventory.filter(i=>i.stock_status==='In Stock').length     },
    { name:'Medium Stock', value: inventory.filter(i=>i.stock_status==='Medium Stock').length },
    { name:'Low Stock',    value: inventory.filter(i=>i.stock_status==='Low Stock').length    },
    { name:'Out of Stock', value: inventory.filter(i=>i.stock_status==='Out of Stock').length },
  ].filter(s => s.value > 0);

  const stockColors = ['#10b981','#f59e0b','#ef4444','#64748b'];

  // Shipment status pie
  const shipStatus = ['Processing','Picked_Up','In_Transit','Out_for_Delivery','Delivered','Delayed','Cancelled'].map(st => ({
    name:  st.replace('_',' '),
    value: shipments.filter(s => s.status === st).length,
  })).filter(s => s.value > 0);

  if (loading) return <div style={s.loading}>Loading reports...</div>;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.h1}>Reports & Analytics</h1>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={() => window.open('http://localhost:5000/api/reports/export/csv', '_blank')}
            style={s.exportBtn('#10b981')}>Export CSV</button>
          <button onClick={() => window.open('http://localhost:5000/api/reports/export/excel', '_blank')}
            style={s.exportBtn('#3b82f6')}>Export Excel</button>
          <button onClick={() => window.open('http://localhost:5000/api/reports/export/pdf', '_blank')}
            style={s.exportBtn('#8b5cf6')}>Export PDF</button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div style={s.kpiRow}>
        {[
          { label:'Total Revenue',  val:fmt(totalRevenue),  color:'#10b981', icon:'dollar' },
          { label:'Total Profit',   val:fmt(totalProfit),   color:'#3b82f6', icon:'trending' },
          { label:'Total Products', val:totalProducts,      icon:'chart', color:'#8b5cf6' },
          { label:'Low Stock Items',val:lowStock,           icon:'alert', color:'#ef4444' },
          { label:'Top Customer',   val:topCustomer?.name || '—', color:'#f59e0b', icon:'users' },
          { label:'Best Supplier',  val:topSupplier?.name || '—', color:'#06b6d4', icon:'factory' },
        ].map(k => (
          <div key={k.label} style={{ ...s.kpiCard, borderTop:`3px solid ${k.color}` }}>
            <div style={{ fontSize:22 }}>{k.icon}</div>
            <div style={{ color:k.color, fontSize:18, fontWeight:700, marginTop:6 }}>{k.val}</div>
            <div style={s.kpiLabel}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={s.tabs}>
        {[['overview','Overview'],['inventory','Inventory'],['sales','Sales'],['suppliers','Suppliers'],['customers','Customers'],['shipments','Shipments']].map(([id,label]) => (
          <button key={id} onClick={() => setActiveTab(id)}
            style={{ ...s.tab, ...(activeTab===id ? s.tabActive : {}) }}>
            {label}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {activeTab === 'overview' && (
        <div>
          <div style={s.chartsRow}>
            {/* Revenue trend */}
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>📈 Monthly Revenue & Profit</h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={[...sales].reverse()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155"/>
                  <XAxis dataKey="month" tick={{ fill:'#94a3b8', fontSize:10 }}/>
                  <YAxis tick={{ fill:'#94a3b8', fontSize:10 }} tickFormatter={fmtK}/>
                  <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }} formatter={v => fmt(v)}/>
                  <Legend/>
                  <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={false} name="Revenue"/>
                  <Line type="monotone" dataKey="profit"  stroke="#3b82f6" strokeWidth={2} dot={false} name="Profit"/>
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Stock status pie */}
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Stock Status Distribution</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={stockStatus} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({name,percent}) => `${name} ${(percent*100).toFixed(0)}%`} labelLine={false}>
                    {stockStatus.map((_, i) => <Cell key={i} fill={stockColors[i % stockColors.length]}/>)}
                  </Pie>
                  <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={s.chartsRow}>
            {/* Category distribution */}
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>🏷️ Products by Category</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={catData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({name,value}) => `${name}(${value})`} labelLine={false}>
                    {catData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                  </Pie>
                  <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }}/>
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Shipment status */}
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Shipment Status</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={shipStatus} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({name,value}) => `${name}(${value})`} labelLine={false}>
                    {shipStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                  </Pie>
                  <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ── INVENTORY REPORT ── */}
      {activeTab === 'inventory' && (
        <div>
          <div style={s.chartsRow}>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Top Products by Units Sold</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={inventory.sort((a,b)=>b.total_sold-a.total_sold).slice(0,10)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false}/>
                  <XAxis type="number" tick={{ fill:'#94a3b8', fontSize:10 }}/>
                  <YAxis type="category" dataKey="name" tick={{ fill:'#94a3b8', fontSize:9 }} width={110}/>
                  <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }}/>
                  <Bar dataKey="total_sold" fill="#3b82f6" radius={[0,4,4,0]} name="Units Sold">
                    {inventory.slice(0,10).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Top Products by Revenue</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={inventory.sort((a,b)=>b.total_revenue-a.total_revenue).slice(0,10)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false}/>
                  <XAxis type="number" tick={{ fill:'#94a3b8', fontSize:10 }} tickFormatter={fmtK}/>
                  <YAxis type="category" dataKey="name" tick={{ fill:'#94a3b8', fontSize:9 }} width={110}/>
                  <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }} formatter={v => fmt(v)}/>
                  <Bar dataKey="total_revenue" fill="#10b981" radius={[0,4,4,0]} name="Revenue"/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div style={s.tableCard}>
            <h3 style={s.chartTitle}>Full Inventory Report</h3>
            <div style={{ overflowX:'auto' }}>
              <table style={s.table}>
                <thead><tr>
                  {['SKU','Name','Category','Brand','Stock','Status','Price','Cost','Units Sold','Revenue','Profit'].map(h =>
                    <th key={h} style={s.th}>{h}</th>
                  )}
                </tr></thead>
                <tbody>
                  {inventory.map(item => (
                    <tr key={item.id} style={s.tr}>
                      <td style={{ ...s.td, color:'#64748b', fontSize:11 }}>{item.sku}</td>
                      <td style={{ ...s.td, fontWeight:600 }}>{item.name}</td>
                      <td style={s.td}><span style={s.catBadge}>{item.category}</span></td>
                      <td style={{ ...s.td, color:'#64748b' }}>{item.brand}</td>
                      <td style={{ ...s.td, color: item.stock_quantity===0 ? '#ef4444' : item.stock_quantity <= item.reorder_point ? '#f59e0b' : '#10b981', fontWeight:600 }}>{item.stock_quantity}</td>
                      <td style={s.td}><span style={{ ...s.statusBadge, background: item.stock_status==='In Stock'?'rgba(16,185,129,0.15)':item.stock_status==='Low Stock'?'rgba(245,158,11,0.15)':'rgba(239,68,68,0.15)', color: item.stock_status==='In Stock'?'#10b981':item.stock_status==='Low Stock'?'#f59e0b':'#ef4444' }}>{item.stock_status}</span></td>
                      <td style={s.td}>{fmt(item.price)}</td>
                      <td style={s.td}>{fmt(item.cost)}</td>
                      <td style={s.td}>{item.total_sold || 0}</td>
                      <td style={{ ...s.td, color:'#10b981' }}>{fmt(item.total_revenue)}</td>
                      <td style={{ ...s.td, color:'#3b82f6' }}>{fmt(item.total_profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── SALES REPORT ── */}
      {activeTab === 'sales' && (
        <div>
          <div style={s.chartCard}>
            <h3 style={s.chartTitle}>Monthly Sales Performance</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[...sales].reverse()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155"/>
                <XAxis dataKey="month" tick={{ fill:'#94a3b8', fontSize:11 }}/>
                <YAxis tick={{ fill:'#94a3b8', fontSize:11 }} tickFormatter={fmtK}/>
                <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }} formatter={v => fmt(v)}/>
                <Legend/>
                <Bar dataKey="revenue"    fill="#10b981" name="Revenue"      radius={[4,4,0,0]}/>
                <Bar dataKey="profit"     fill="#3b82f6" name="Profit"       radius={[4,4,0,0]}/>
                <Bar dataKey="units_sold" fill="#8b5cf6" name="Units Sold"   radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={s.tableCard}>
            <h3 style={s.chartTitle}>Monthly Breakdown</h3>
            <table style={s.table}>
              <thead><tr>
                {['Month','Revenue','Profit','Units Sold','Transactions','Avg Order','Margin'].map(h =>
                  <th key={h} style={s.th}>{h}</th>
                )}
              </tr></thead>
              <tbody>
                {[...sales].reverse().map((row,i) => {
                  const margin = row.revenue > 0 ? ((row.profit/row.revenue)*100).toFixed(1) : '0.0';
                  return (
                    <tr key={i} style={s.tr}>
                      <td style={{ ...s.td, fontWeight:600 }}>{row.month}</td>
                      <td style={{ ...s.td, color:'#10b981', fontWeight:600 }}>{fmt(row.revenue)}</td>
                      <td style={{ ...s.td, color:'#3b82f6', fontWeight:600 }}>{fmt(row.profit)}</td>
                      <td style={s.td}>{row.units_sold}</td>
                      <td style={s.td}>{row.transactions}</td>
                      <td style={s.td}>{fmt(row.avg_order_value)}</td>
                      <td style={s.td}><span style={{ ...s.statusBadge, background:parseFloat(margin)>=20?'rgba(16,185,129,0.15)':'rgba(245,158,11,0.15)', color:parseFloat(margin)>=20?'#10b981':'#f59e0b' }}>{margin}%</span></td>
                    </tr>
                  );
                })}
                {sales.length === 0 && <tr><td colSpan={7} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No sales data yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── SUPPLIERS REPORT ── */}
      {activeTab === 'suppliers' && (
        <div>
          <div style={s.chartCard}>
            <h3 style={s.chartTitle}>Supplier Performance</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={suppliers.slice(0,10)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155"/>
                <XAxis dataKey="name" tick={{ fill:'#94a3b8', fontSize:10 }}/>
                <YAxis tick={{ fill:'#94a3b8', fontSize:10 }}/>
                <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }}/>
                <Legend/>
                <Bar dataKey="total_orders" fill="#3b82f6" name="Total Orders"  radius={[4,4,0,0]}/>
                <Bar dataKey="delivered"    fill="#10b981" name="Delivered"     radius={[4,4,0,0]}/>
                <Bar dataKey="pending"      fill="#f59e0b" name="Pending"       radius={[4,4,0,0]}/>
                <Bar dataKey="cancelled"    fill="#ef4444" name="Cancelled"     radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={s.tableCard}>
            <h3 style={s.chartTitle}>Supplier Summary</h3>
            <table style={s.table}>
              <thead><tr>
                {['Supplier','Total Orders','Delivered','Pending','Cancelled','Total Spent','Rating'].map(h =>
                  <th key={h} style={s.th}>{h}</th>
                )}
              </tr></thead>
              <tbody>
                {suppliers.map((sup,i) => (
                  <tr key={i} style={s.tr}>
                    <td style={{ ...s.td, fontWeight:600 }}>{sup.name}</td>
                    <td style={s.td}>{sup.total_orders || 0}</td>
                    <td style={{ ...s.td, color:'#10b981' }}>{sup.delivered || 0}</td>
                    <td style={{ ...s.td, color:'#f59e0b' }}>{sup.pending   || 0}</td>
                    <td style={{ ...s.td, color:'#ef4444' }}>{sup.cancelled || 0}</td>
                    <td style={{ ...s.td, color:'#3b82f6' }}>{fmt(sup.total_spent)}</td>
                    <td style={s.td}>
                      <span style={{ color:'#f59e0b' }}>{'★'.repeat(Math.round(sup.rating||0))}</span>
                      <span style={{ color:'#334155' }}>{'★'.repeat(5-Math.round(sup.rating||0))}</span>
                      <span style={{ color:'#64748b', fontSize:11, marginLeft:4 }}>{Number(sup.rating||0).toFixed(1)}</span>
                    </td>
                  </tr>
                ))}
                {suppliers.length === 0 && <tr><td colSpan={7} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No supplier data</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── CUSTOMERS REPORT ── */}
      {activeTab === 'customers' && (
        <div>
          <div style={s.chartCard}>
            <h3 style={s.chartTitle}>Top Customers by Spending</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={customers.slice(0,10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false}/>
                <XAxis type="number" tick={{ fill:'#94a3b8', fontSize:10 }} tickFormatter={fmtK}/>
                <YAxis type="category" dataKey="name" tick={{ fill:'#94a3b8', fontSize:10 }} width={100}/>
                <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }} formatter={v => fmt(v)}/>
                <Bar dataKey="total_spent" fill="#8b5cf6" radius={[0,4,4,0]} name="Total Spent">
                  {customers.slice(0,10).map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={s.tableCard}>
            <h3 style={s.chartTitle}>Customer Summary</h3>
            <table style={s.table}>
              <thead><tr>
                {['Name','Email','Type','Orders','Total Spent','Avg Order','Last Order'].map(h =>
                  <th key={h} style={s.th}>{h}</th>
                )}
              </tr></thead>
              <tbody>
                {customers.map((c,i) => (
                  <tr key={i} style={s.tr}>
                    <td style={{ ...s.td, fontWeight:600 }}>{c.name}</td>
                    <td style={{ ...s.td, color:'#64748b', fontSize:12 }}>{c.email || '—'}</td>
                    <td style={s.td}><span style={{ ...s.catBadge, background:c.customer_type==='wholesale'?'rgba(139,92,246,0.15)':'rgba(16,185,129,0.15)', color:c.customer_type==='wholesale'?'#a78bfa':'#34d399' }}>{c.customer_type}</span></td>
                    <td style={s.td}>{c.order_count || 0}</td>
                    <td style={{ ...s.td, color:'#10b981', fontWeight:600 }}>{fmt(c.total_spent)}</td>
                    <td style={s.td}>{fmt(c.avg_order_value)}</td>
                    <td style={{ ...s.td, color:'#64748b', fontSize:12 }}>{c.last_order_date ? new Date(c.last_order_date).toLocaleDateString() : '—'}</td>
                  </tr>
                ))}
                {customers.length === 0 && <tr><td colSpan={7} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No customer data</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── SHIPMENTS REPORT ── */}
      {activeTab === 'shipments' && (
        <div>
          <div style={s.chartsRow}>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Shipments by Status</h3>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={shipStatus} cx="50%" cy="50%" outerRadius={100} dataKey="value"
                    label={({name,value}) => `${name}(${value})`} labelLine={false}>
                    {shipStatus.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                  </Pie>
                  <Tooltip contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8 }}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Shipment Summary</h3>
              <div style={{ display:'flex', flexDirection:'column', gap:12, marginTop:8 }}>
                {[
                  ['Total Shipments', shipments.length,                                         '#3b82f6'],
                  ['Delivered',       shipments.filter(s=>s.status==='Delivered').length,        '#10b981'],
                  ['In Transit',      shipments.filter(s=>s.status==='In_Transit').length,       '#8b5cf6'],
                  ['Delayed',         shipments.filter(s=>s.status==='Delayed').length,          '#ef4444'],
                  ['Processing',      shipments.filter(s=>s.status==='Processing').length,       '#f59e0b'],
                ].map(([l,v,c]) => (
                  <div key={l} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 14px', background:'#0f172a', borderRadius:8, border:'1px solid #334155' }}>
                    <span style={{ color:'#94a3b8', fontSize:13 }}>{l}</span>
                    <span style={{ color:c, fontWeight:700, fontSize:16 }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div style={s.tableCard}>
            <h3 style={s.chartTitle}>All Shipments</h3>
            <div style={{ overflowX:'auto' }}>
              <table style={s.table}>
                <thead><tr>
                  {['ID','Tracking','Product','Supplier','From','To','Status','Shipped','ETA'].map(h =>
                    <th key={h} style={s.th}>{h}</th>
                  )}
                </tr></thead>
                <tbody>
                  {shipments.map((sh,i) => (
                    <tr key={i} style={s.tr}>
                      <td style={{ ...s.td, color:'#64748b' }}>#{sh.id}</td>
                      <td style={{ ...s.td, fontFamily:'monospace', color:'#60a5fa', fontSize:11 }}>{sh.tracking_number || '—'}</td>
                      <td style={s.td}>{sh.product_name}</td>
                      <td style={{ ...s.td, color:'#94a3b8' }}>{sh.supplier_name || '—'}</td>
                      <td style={s.td}>{sh.from_city}</td>
                      <td style={s.td}>{sh.to_city}</td>
                      <td style={s.td}><span style={{ ...s.statusBadge, background:(sh.status==='Delivered'?'rgba(16,185,129,':'rgba(59,130,246,')+'0.15)', color:sh.status==='Delivered'?'#10b981':'#60a5fa' }}>{sh.status?.replace('_',' ')}</span></td>
                      <td style={{ ...s.td, fontSize:12, color:'#64748b' }}>{sh.shipped_date ? new Date(sh.shipped_date).toLocaleDateString() : '—'}</td>
                      <td style={{ ...s.td, fontSize:12, color:'#64748b' }}>{sh.estimated_delivery ? new Date(sh.estimated_delivery).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))}
                  {shipments.length === 0 && <tr><td colSpan={9} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No shipment data</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page:{fontFamily:'Inter,sans-serif'},
  loading:{color:'#64748b',textAlign:'center',paddingTop:80},
  header:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20},
  h1:{fontSize:22,fontWeight:700,color:'#f1f5f9',margin:0},
  exportBtn: color => ({
    padding:'8px 16px', borderRadius:8, border:'none',
    background:color, color:'#fff', fontSize:12,
    fontWeight:600, cursor:'pointer',
  }),
  kpiRow:{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:12,marginBottom:24},
  kpiCard:{background:'#1e293b',borderRadius:12,padding:16,border:'1px solid #334155',textAlign:'center'},
  kpiLabel:{fontSize:11,color:'#64748b',marginTop:4},
  tabs:{display:'flex',gap:6,marginBottom:20,borderBottom:'1px solid #334155',flexWrap:'wrap'},
  tab:{padding:'10px 16px',borderRadius:'8px 8px 0 0',border:'1px solid transparent',background:'transparent',color:'#64748b',fontSize:12,cursor:'pointer',position:'relative',bottom:-1},
  tabActive:{background:'#1e293b',border:'1px solid #334155',borderBottomColor:'#1e293b',color:'#f1f5f9',fontWeight:600},
  chartsRow:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:20},
  chartCard:{background:'#1e293b',borderRadius:12,padding:20,border:'1px solid #334155',marginBottom:20},
  chartTitle:{fontSize:15,fontWeight:600,color:'#f1f5f9',margin:'0 0 16px'},
  tableCard:{background:'#1e293b',borderRadius:12,padding:20,border:'1px solid #334155',marginBottom:20},
  table:{width:'100%',borderCollapse:'collapse'},
  th:{padding:'10px 12px',textAlign:'left',fontSize:11,color:'#64748b',fontWeight:600,borderBottom:'1px solid #334155',whiteSpace:'nowrap'},
  tr:{borderBottom:'1px solid rgba(51,65,85,0.5)'},
  td:{padding:'9px 12px',fontSize:12,color:'#cbd5e1'},
  catBadge:{padding:'2px 8px',borderRadius:10,fontSize:11,fontWeight:600,background:'rgba(59,130,246,0.15)',color:'#60a5fa'},
  statusBadge:{padding:'2px 8px',borderRadius:10,fontSize:11,fontWeight:600},
};

