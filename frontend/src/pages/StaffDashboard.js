import { AlertTriangle, ArrowRight, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, formatMoney } from '../config/brand';
import API from '../utils/api';

const PO_BADGE = {
  Pending: { bg: '#fff5e8', color: '#b45309', border: '#f2d3a7' },
  Confirmed: { bg: '#edf5fa', color: '#0f5a8a', border: '#c4dced' },
  Shipped: { bg: '#f1f5f9', color: '#314152', border: '#d8dee6' },
  Delivered: { bg: '#ecf7f5', color: '#0f766e', border: '#bde0da' },
  Cancelled: { bg: '#fef2f1', color: '#b42318', border: '#f0b8b5' },
};

const SHIP_BADGE = {
  Processing: { bg: '#fff5e8', color: '#b45309' },
  Picked_Up: { bg: '#edf5fa', color: '#0f5a8a' },
  In_Transit: { bg: '#edf5fa', color: '#0f5a8a' },
  Out_for_Delivery: { bg: '#ecf7f5', color: '#0f766e' },
  Delivered: { bg: '#ecf7f5', color: '#0f766e' },
  Delayed: { bg: '#fef2f1', color: '#b42318' },
  Cancelled: { bg: '#f1f5f9', color: '#516172' },
};

export default function StaffDashboard() {
  const [data, setData] = useState(null);
  const [purchases, setPurchases] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [actions, setActions] = useState([]);

  const loadWorkbench = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [dashRes, poRes, shipRes, actionRes] = await Promise.allSettled([
        API.get('/dashboard'),
        API.get('/purchases'),
        API.get('/shipments'),
        API.get('/dashboard/action-inbox'),
      ]);

      if (dashRes.status === 'fulfilled') {
        setData(dashRes.value.data);
      } else {
        setError(dashRes.reason?.response?.data?.error || 'Could not load operations data.');
        setData({
          inventory: { total_products: 0, low_stock_count: 0 },
          sales_today: { revenue: 0, orders: 0 },
          pending_orders: 0,
          recent_sales: [],
          low_stock_items: [],
        });
      }

      setPurchases(poRes.status === 'fulfilled' ? (poRes.value.data.items || []) : []);
      setShipments(shipRes.status === 'fulfilled' ? (shipRes.value.data.items || []) : []);
      setActions(actionRes.status === 'fulfilled' ? (actionRes.value.data.items || []) : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWorkbench(false);
  }, [loadWorkbench]);

  if (loading) {
    return <div className="scm-page"><div style={s.loading}>Loading operations desk...</div></div>;
  }

  const inventory = data?.inventory || {};
  const salesToday = data?.sales_today || {};
  const lowStockItems = data?.low_stock_items || [];
  const recentSales = data?.recent_sales || [];
  const openPOs = purchases.filter((p) => p.status !== 'Delivered' && p.status !== 'Cancelled');
  const activeShipments = shipments.filter((sh) => sh.status !== 'Delivered' && sh.status !== 'Cancelled');
  const delayedCount = shipments.filter((sh) => sh.status === 'Delayed').length;

  return (
    <div className="scm-page">
      <div className="scm-header">
        <div>
          <h1 className="scm-title">Operations Desk</h1>
          <p className="scm-subtitle">Daily godown checks, purchase order receiving, sales entry, and corridor dispatch</p>
        </div>
        <div style={s.actions}>
          <button type="button" className="scm-btn-secondary" onClick={() => loadWorkbench(true)} disabled={refreshing}>
            <RefreshCw size={13} />
            <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>
          <Link to="/purchases" className="scm-btn-secondary"><Plus size={13} /><span>New PO</span></Link>
          <Link to="/sales" className="scm-btn-primary"><Plus size={13} /><span>Record Order</span></Link>
        </div>
      </div>

      {error && (
        <div style={s.errorBanner}>
          <AlertTriangle size={14} />
          <span>{error}</span>
        </div>
      )}

      {/* Operational Worklist Tiles */}
      <section style={s.worklistGrid}>
        <Link to="/sales" style={s.wlCard}>
          <div style={s.wlLabel}>Orders Today</div>
          <div className="tabular" style={s.wlValue}>{salesToday.orders || 0}</div>
          <div style={s.wlMeta}>{formatMoney(salesToday.revenue)} posted</div>
        </Link>

        <Link to="/inventory?low_stock=true" style={s.wlCard}>
          <div style={s.wlLabel}>Low Stock Alerts</div>
          <div className="tabular" style={{ ...s.wlValue, color: Number(inventory.low_stock_count) > 0 ? '#b42318' : '#0f766e' }}>
            {inventory.low_stock_count || 0}
          </div>
          <div style={s.wlMeta}>of {inventory.total_products || 0} active SKUs</div>
        </Link>

        <Link to="/purchases" style={s.wlCard}>
          <div style={s.wlLabel}>Open Purchase Orders</div>
          <div className="tabular" style={{ ...s.wlValue, color: openPOs.length > 0 ? '#0f5a8a' : '#10202e' }}>
            {openPOs.length || Number(data?.pending_orders || 0)}
          </div>
          <div style={s.wlMeta}>Awaiting receipt or update</div>
        </Link>

        <Link to="/shipments" style={s.wlCard}>
          <div style={s.wlLabel}>Active Shipments</div>
          <div className="tabular" style={s.wlValue}>{activeShipments.length}</div>
          <div style={s.wlMeta}>
            {delayedCount > 0 ? <span style={{ color: '#b42318', fontWeight: 600 }}>{delayedCount} delayed</span> : 'In transit across hubs'}
          </div>
        </Link>
      </section>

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
                }}>{action.priority}</span>
                <strong style={s.actionCardTitle}>{action.title}</strong>
                <span style={s.actionCardDetail}>{action.detail}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Queues */}
      <section style={s.twoCol}>
        <div className="scm-panel">
          <div style={s.panelHeader}>
            <div>
              <h2 style={s.panelTitle}>Replenishment Queue</h2>
              <div style={s.panelSub}>Items at or below reorder threshold</div>
            </div>
            <Link to="/inventory?low_stock=true" style={s.panelLink}>Inventory <ArrowRight size={12} /></Link>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Item</th>
                  <th style={s.th}>Category</th>
                  <th style={{ ...s.th, textAlign: 'right' }}>Stock</th>
                  <th style={{ ...s.th, textAlign: 'right' }}>Reorder</th>
                  <th style={s.th}>Priority</th>
                </tr>
              </thead>
              <tbody>
                {lowStockItems.slice(0, 7).map((item) => {
                  const qty = Number(item.stock_quantity || 0);
                  const priority = qty === 0
                    ? { label: 'Out of Stock', bg: '#fef2f1', color: '#b42318', border: '#f0b8b5' }
                    : qty <= Math.max(2, Number(item.reorder_point || 0) / 2)
                      ? { label: 'Critical', bg: '#fff5e8', color: '#b45309', border: '#f2d3a7' }
                      : { label: 'Low', bg: '#f1f5f9', color: '#435364', border: '#d8dee6' };
                  return (
                    <tr key={item.id} style={s.tr}>
                      <td style={s.td}>
                        <div style={{ fontWeight: 600, color: '#10202e' }}>{item.name}</div>
                        <div className="mono" style={{ fontSize: 10.5, color: '#667788' }}>{item.sku || `MAT-${item.id}`}</div>
                      </td>
                      <td style={s.td}>{item.category || '—'}</td>
                      <td className="tabular" style={{ ...s.td, textAlign: 'right', fontWeight: 700, color: qty === 0 ? '#b42318' : '#10202e' }}>{qty}</td>
                      <td className="tabular" style={{ ...s.td, textAlign: 'right', color: '#667788' }}>{item.reorder_point}</td>
                      <td style={s.td}><span style={{ ...s.badge, background: priority.bg, color: priority.color, borderColor: priority.border }}>{priority.label}</span></td>
                    </tr>
                  );
                })}
                {lowStockItems.length === 0 && <tr><td colSpan={5} style={s.tdEmpty}>No replenishment tasks pending.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="scm-panel">
          <div style={s.panelHeader}>
            <div>
              <h2 style={s.panelTitle}>Purchase Order Worklist</h2>
              <div style={s.panelSub}>Orders for supplier follow-up &amp; receiving</div>
            </div>
            <Link to="/purchases" style={s.panelLink}>All POs <ArrowRight size={12} /></Link>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>PO No.</th>
                  <th style={s.th}>Material / Supplier</th>
                  <th style={{ ...s.th, textAlign: 'right' }}>Qty</th>
                  <th style={s.th}>Status</th>
                  <th style={s.th}>Date</th>
                </tr>
              </thead>
              <tbody>
                {(openPOs.length > 0 ? openPOs : purchases).slice(0, 7).map((po) => {
                  const st = PO_BADGE[po.status] || { bg: '#f1f5f9', color: '#435364', border: '#d8dee6' };
                  return (
                    <tr key={po.id} style={s.tr}>
                      <td className="mono" style={{ ...s.td, fontSize: 11.5, color: '#0f5a8a', fontWeight: 600 }}>PO-{String(po.id).padStart(4, '0')}</td>
                      <td style={s.td}>
                        <div style={{ fontWeight: 600, color: '#10202e' }}>{po.product_name || `Item #${po.product_id || po.id}`}</div>
                        <div style={{ fontSize: 11, color: '#667788' }}>{po.supplier_name || 'Unassigned'}</div>
                      </td>
                      <td className="tabular" style={{ ...s.td, textAlign: 'right' }}>{po.quantity ?? '—'}</td>
                      <td style={s.td}><span style={{ ...s.badge, background: st.bg, color: st.color, borderColor: st.border }}>{po.status || 'Pending'}</span></td>
                      <td className="mono" style={{ ...s.td, fontSize: 11 }}>{formatDate(po.order_date)}</td>
                    </tr>
                  );
                })}
                {purchases.length === 0 && <tr><td colSpan={5} style={s.tdEmpty}>No purchase orders found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section style={s.twoCol}>
        <div className="scm-panel">
          <div style={s.panelHeader}>
            <div>
              <h2 style={s.panelTitle}>Recent Sales Orders</h2>
              <div style={s.panelSub}>Latest posted entries</div>
            </div>
            <Link to="/sales" style={s.panelLink}>Orders <ArrowRight size={12} /></Link>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Ref</th>
                  <th style={s.th}>Product</th>
                  <th style={{ ...s.th, textAlign: 'right' }}>Qty</th>
                  <th style={{ ...s.th, textAlign: 'right' }}>Total</th>
                  <th style={s.th}>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.slice(0, 6).map((sale) => (
                  <tr key={sale.id} style={s.tr}>
                    <td className="mono" style={{ ...s.td, fontSize: 11.5, color: '#516172' }}>SO-{String(sale.id).padStart(4, '0')}</td>
                    <td style={{ ...s.td, fontWeight: 500, color: '#10202e' }}>{sale.product_name || '—'}</td>
                    <td className="tabular" style={{ ...s.td, textAlign: 'right' }}>{sale.quantity}</td>
                    <td className="tabular" style={{ ...s.td, textAlign: 'right', fontWeight: 600 }}>{formatMoney(sale.total_amount)}</td>
                    <td className="mono" style={{ ...s.td, fontSize: 11 }}>{formatDate(sale.sale_date)}</td>
                  </tr>
                ))}
                {recentSales.length === 0 && <tr><td colSpan={5} style={s.tdEmpty}>No sales orders recorded yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="scm-panel">
          <div style={s.panelHeader}>
            <div>
              <h2 style={s.panelTitle}>Corridor Dispatch Tracking</h2>
              <div style={s.panelSub}>Active shipments across Nepal hubs</div>
            </div>
            <Link to="/shipments" style={s.panelLink}>Track Map <ArrowRight size={12} /></Link>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Tracking No.</th>
                  <th style={s.th}>Route</th>
                  <th style={s.th}>Carrier</th>
                  <th style={s.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {(activeShipments.length > 0 ? activeShipments : shipments).slice(0, 6).map((sh) => {
                  const st = SHIP_BADGE[sh.status] || { bg: '#f1f5f9', color: '#435364' };
                  return (
                    <tr key={sh.id} style={s.tr}>
                      <td className="mono" style={{ ...s.td, fontSize: 11.5, fontWeight: 600, color: '#10202e' }}>{sh.tracking_number || `SHP-${sh.id}`}</td>
                      <td style={s.td}>{sh.from_city || '—'} → {sh.to_city || '—'}</td>
                      <td style={{ ...s.td, color: '#516172' }}>{sh.carrier || 'Standard'}</td>
                      <td style={s.td}><span style={{ ...s.shipTag, background: st.bg, color: st.color }}>{(sh.status || 'Processing').replace(/_/g, ' ')}</span></td>
                    </tr>
                  );
                })}
                {shipments.length === 0 && <tr><td colSpan={4} style={s.tdEmpty}>No active shipments scheduled.</td></tr>}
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
  worklistGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 16 },
  wlCard: { display: 'flex', flexDirection: 'column', background: '#ffffff', border: '1px solid #d8dee6', borderLeft: '3px solid #0f5a8a', borderRadius: 3, padding: '14px 16px' },
  wlLabel: { fontSize: 11, fontWeight: 700, color: '#516172', textTransform: 'uppercase', letterSpacing: '0.04em' },
  wlValue: { fontSize: 26, fontWeight: 700, color: '#10202e', lineHeight: 1.15, margin: '6px 0 4px' },
  wlMeta: { fontSize: 11, color: '#667788' },
  actionInbox: { background:'#ffffff', border:'1px solid #d8dee6', borderRadius:3, padding:14, marginBottom:14 },
  actionInboxHeader: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 },
  actionInboxTitle: { fontSize:13, color:'#10202e' },
  actionInboxCount: { fontSize:11, color:'#667788' },
  actionInboxGrid: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))', gap:8 },
  actionCard: { display:'flex', flexDirection:'column', gap:5, padding:'10px 12px', border:'1px solid #e2e8f0', borderRadius:3, background:'#f8fafb', textDecoration:'none', color:'#10202e' },
  actionPriority: { alignSelf:'flex-start', color:'#fff', borderRadius:2, padding:'2px 6px', fontSize:9, fontWeight:800, textTransform:'uppercase' },
  actionCardTitle: { fontSize:12, lineHeight:1.35 },
  actionCardDetail: { fontSize:10.5, color:'#667788' },
  twoCol: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(430px, 1fr))', gap: 14, marginBottom: 14 },
  panelHeader: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, padding: '13px 16px', borderBottom: '1px solid #e9edf2' },
  panelTitle: { fontSize: 13, fontWeight: 700, color: '#10202e', margin: 0 },
  panelSub: { fontSize: 11, color: '#667788', marginTop: 2 },
  panelLink: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: '#0f5a8a', whiteSpace: 'nowrap' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '8px 14px', fontSize: 11, fontWeight: 600, color: '#516172', background: '#f4f6f8', borderBottom: '1px solid #d8dee6', whiteSpace: 'nowrap' },
  tr: { borderBottom: '1px solid #edf0f4' },
  td: { padding: '9px 14px', fontSize: 12, color: '#314152', verticalAlign: 'middle' },
  tdEmpty: { padding: '22px 14px', textAlign: 'center', fontSize: 12, color: '#667788' },
  badge: { display: 'inline-block', padding: '2px 7px', borderRadius: 2, border: '1px solid transparent', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', whiteSpace: 'nowrap' },
  shipTag: { display: 'inline-block', padding: '2px 7px', borderRadius: 2, fontSize: 10, fontWeight: 600, whiteSpace: 'nowrap' },
};
