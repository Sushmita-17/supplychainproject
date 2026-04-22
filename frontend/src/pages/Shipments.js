// src/pages/Shipments.js
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

const STATUS_COLORS = {
  Processing:       '#f59e0b',
  Picked_Up:        '#3b82f6',
  In_Transit:       '#8b5cf6',
  Out_for_Delivery: '#06b6d4',
  Delivered:        '#10b981',
  Delayed:          '#ef4444',
  Cancelled:        '#64748b',
};

const STATUS_ICONS = {
  Processing:'⏳', Picked_Up:'📦', In_Transit:'🚚',
  Out_for_Delivery:'🏃', Delivered:'✅', Delayed:'⚠️', Cancelled:'❌',
};

// Nepal cities with SVG map coordinates
const CITY_SVG = {
  Kathmandu:  { x: 520, y: 165 },
  Pokhara:    { x: 390, y: 148 },
  Biratnagar: { x: 680, y: 210 },
  Birgunj:    { x: 500, y: 205 },
  Butwal:     { x: 420, y: 185 },
  Dharan:     { x: 665, y: 200 },
  Bharatpur:  { x: 480, y: 178 },
  Janakpur:   { x: 575, y: 208 },
  Hetauda:    { x: 510, y: 185 },
  Nepalgunj:  { x: 280, y: 185 },
  Dhangadhi:  { x: 155, y: 158 },
  Itahari:    { x: 668, y: 205 },
};

export default function Shipments() {
  const { user } = useAuth();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('list');
  const [selected, setSelected] = useState(null);
  const [liveData, setLiveData] = useState(null);
  const [animOffset, setAnimOffset] = useState(0);

  const userRole = user?.role?.toLowerCase();
  const isAdmin = userRole === 'admin';
  const isStaff = userRole === 'staff';
  const isSupplier = userRole === 'supplier';
  const isCustomer = userRole === 'customer';
  
  // Only Admin and Staff can edit/create
  const canEdit = isAdmin || isStaff;
  // Supplier and Customer can only view
  const canOnlyView = isSupplier || isCustomer;

  useEffect(() => {
    loadShipments();
    const interval = setInterval(() => {
      setAnimOffset(p => (p + 1) % 100);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  const loadShipments = async () => {
    setLoading(true);
    try {
      const res = await API.get('/shipments');
      setShipments(res.data.items || []);
      
      const live = await API.get('/shipments/live-tracking').catch(() => ({ data: { shipments: [], cities: {} } }));
      setLiveData(live.data);
    } catch (error) {
      console.error('Error loading shipments:', error);
    } finally {
      setLoading(false);
    }
  };

  const getShipmentPos = (sh) => {
    const from = CITY_SVG[sh.from_city] || CITY_SVG['Kathmandu'];
    const to   = CITY_SVG[sh.to_city]   || CITY_SVG['Kathmandu'];
    const t    = (sh.progress || 0) / 100;
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
    };
  };

  const liveShipments = liveData?.shipments || [];

  return (
    <div style={s.page}>
      {/* Header - No Create Button for Supplier/Customer */}
      <div style={s.header}>
        <h1 style={s.h1}>🚚 Track Shipments</h1>
        {canEdit && (
          <button onClick={() => {/* admin/staff create */}} style={s.btnP}>+ New Shipment</button>
        )}
      </div>

      {/* Stats - Read Only */}
      <div style={s.statsRow}>
        {[
          ['Total', shipments.length, '#3b82f6'],
          ['In Transit', shipments.filter(s=>s.status==='In_Transit').length, '#8b5cf6'],
          ['Out for Delivery', shipments.filter(s=>s.status==='Out_for_Delivery').length, '#06b6d4'],
          ['Delivered', shipments.filter(s=>s.status==='Delivered').length, '#10b981'],
        ].map(([l,v,c]) => (
          <div key={l} style={{ ...s.statCard, borderTop:`3px solid ${c}` }}>
            <div style={{ color:c, fontSize:20, fontWeight:700 }}>{v}</div>
            <div style={s.statLabel}>{l}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={s.tabs}>
        {[['list','📋 Shipments'],['map','🗺️ Nepal Map'],['tracking','📡 Live Tracking']].map(([id,label]) => (
          <button key={id} onClick={() => setActiveTab(id)}
            style={{ ...s.tab, ...(activeTab===id ? s.tabActive : {}) }}>
            {label}
          </button>
        ))}
      </div>

      {/* ── LIST TAB (Read Only - No Actions for Supplier/Customer) ── */}
      {activeTab === 'list' && (
        <div style={s.tableWrap}>
          {loading ? <div style={s.loading}>Loading...</div> : (
            <table style={s.table}>
              <thead>
                <tr>
                  {['ID','Tracking','Product','From','To','Status','Shipped Date','ETA'].map(h =>
                    <th key={h} style={s.th}>{h}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {shipments.map(sh => (
                  <tr key={sh.id} style={s.tr} onClick={() => setSelected(sh)}>
                    <td style={{ ...s.td, color:'#64748b' }}>#{sh.id}</td>
                    <td style={{ ...s.td, fontFamily:'monospace', color:'#60a5fa' }}>{sh.tracking_number || '—'}</td>
                    <td style={s.td}>{sh.product_name}</td>
                    <td style={s.td}>{sh.from_city}</td>
                    <td style={s.td}>{sh.to_city}</td>
                    <td style={s.td}>
                      <span style={{ ...s.sBadge, background:(STATUS_COLORS[sh.status]||'#64748b')+'22', color:STATUS_COLORS[sh.status]||'#64748b' }}>
                        {STATUS_ICONS[sh.status]} {sh.status?.replace('_',' ')}
                      </span>
                    </td>
                    <td style={{ ...s.td, color:'#64748b', fontSize:12 }}>{sh.shipped_date ? new Date(sh.shipped_date).toLocaleDateString() : '—'}</td>
                    <td style={{ ...s.td, color:'#64748b', fontSize:12 }}>{sh.estimated_delivery ? new Date(sh.estimated_delivery).toLocaleDateString() : '—'}</td>
                  </tr>
                ))}
                {shipments.length === 0 && (
                  <tr><td colSpan={8} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No shipments found</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── MAP TAB (View Only) ── */}
      {activeTab === 'map' && (
        <div style={s.mapCard}>
          <div style={s.mapHeader}>
            <h3 style={s.mapTitle}>🗺️ Nepal Shipment Map</h3>
          </div>
          <div style={s.mapWrap}>
            <svg viewBox="0 0 800 300" style={s.svg}>
              <rect width="800" height="300" fill="#0f172a" rx="12"/>
              <path d="M 80 120 L 120 100 L 180 95 L 240 105 L 300 100 L 360 110 L 420 105 L 480 108 L 540 100 L 600 108 L 650 105 L 700 115 L 730 125 L 740 145 L 720 165 L 680 175 L 640 185 L 600 190 L 560 195 L 520 188 L 480 195 L 440 200 L 400 195 L 360 200 L 320 205 L 280 200 L 240 205 L 200 198 L 160 190 L 120 180 L 90 165 L 75 145 Z"
                fill="#1e3a5f" stroke="#2d6a9f" strokeWidth="1.5" opacity="0.8"/>
              
              {/* City dots */}
              {Object.entries(CITY_SVG).map(([city, pos]) => (
                <g key={city}>
                  <circle cx={pos.x} cy={pos.y} r="5" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5"/>
                  <circle cx={pos.x} cy={pos.y} r="2.5" fill="#60a5fa"/>
                  <text x={pos.x} y={pos.y - 9} fill="#94a3b8" fontSize="8.5" textAnchor="middle">{city}</text>
                </g>
              ))}

              {/* Live shipment moving dots */}
              {liveShipments.map((sh, i) => {
                const pos = getShipmentPos(sh);
                const color = STATUS_COLORS[sh.status] || '#f59e0b';
                return (
                  <g key={`live-${i}`}>
                    <circle cx={pos.x} cy={pos.y} r="5" fill={color} opacity="0.9"/>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {/* ── LIVE TRACKING TAB (View Only) ── */}
      {activeTab === 'tracking' && (
        <div>
          {liveShipments.length === 0 ? (
            <div style={s.noLive}>
              <div style={{ fontSize:48, marginBottom:12 }}>📡</div>
              <div style={{ color:'#64748b' }}>No active shipments to track</div>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {liveShipments.map(sh => (
                <div key={sh.id} style={s.trackCard}>
                  <div style={s.trackHeader}>
                    <div>
                      <div style={s.trackId}>Shipment #{sh.id} — {sh.tracking_number || 'No tracking number'}</div>
                      <div style={s.trackProduct}>{sh.product_name} · Qty: {sh.quantity}</div>
                    </div>
                    <span style={{ ...s.sBadge, background:(STATUS_COLORS[sh.status]||'#64748b')+'22', color:STATUS_COLORS[sh.status]||'#64748b' }}>
                      {STATUS_ICONS[sh.status]} {sh.status?.replace('_',' ')}
                    </span>
                  </div>

                  {/* Route progress */}
                  <div style={s.routeRow}>
                    <div style={s.routeCity}>
                      <div style={s.cityDot}/>
                      <span style={{ color:'#60a5fa', fontWeight:600 }}>{sh.from_city}</span>
                    </div>
                    <div style={s.routeLine}>
                      <div style={{ ...s.routeFill, width:`${sh.progress}%`, background: STATUS_COLORS[sh.status] }}/>
                    </div>
                    <div style={s.routeCity}>
                      <div style={{ ...s.cityDot, background:'#10b981' }}/>
                      <span style={{ color:'#10b981', fontWeight:600 }}>{sh.to_city}</span>
                    </div>
                  </div>

                  {/* Steps */}
                  <div style={s.steps}>
                    {[
                      ['Processing', 'Order Placed'],
                      ['Picked_Up', 'Picked Up'],
                      ['In_Transit', 'In Transit'],
                      ['Out_for_Delivery', 'Out for Delivery'],
                      ['Delivered', 'Delivered'],
                    ].map(([key, label], idx) => {
                      const order = ['Processing','Picked_Up','In_Transit','Out_for_Delivery','Delivered'];
                      const curIdx = order.indexOf(sh.status);
                      const done = idx <= curIdx;
                      const active = idx === curIdx;
                      return (
                        <div key={key} style={s.step}>
                          <div style={{ ...s.stepDot, background: done ? STATUS_COLORS[sh.status] : '#334155', border: active ? `2px solid ${STATUS_COLORS[sh.status]}` : 'none' }}>
                            {done ? '✓' : idx + 1}
                          </div>
                          <span style={{ fontSize:10, color: done ? '#f1f5f9' : '#475569' }}>{label}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div style={s.trackFooter}>
                    <span>📅 Shipped: {sh.shipped_date ? new Date(sh.shipped_date).toLocaleDateString() : 'TBD'}</span>
                    <span>🎯 ETA: {sh.estimated_delivery ? new Date(sh.estimated_delivery).toLocaleDateString() : 'TBD'}</span>
                    <span>🏭 Supplier: {sh.supplier_name || 'N/A'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const s = {
  page: { fontFamily:'Inter,sans-serif', padding:'24px', background:'#0f172a', minHeight:'100vh' },
  header: { display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 },
  h1: { fontSize:24, fontWeight:700, color:'#f1f5f9', margin:0 },
  btnP: { padding:'9px 16px', borderRadius:8, border:'none', background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', color:'#fff', fontSize:13, fontWeight:600, cursor:'pointer' },
  statsRow: { display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 },
  statCard: { background:'#1e293b', borderRadius:10, padding:14, border:'1px solid #334155' },
  statLabel: { fontSize:11, color:'#64748b', marginTop:3 },
  tabs: { display:'flex', gap:6, marginBottom:20, borderBottom:'1px solid #334155' },
  tab: { padding:'10px 18px', borderRadius:'8px 8px 0 0', background:'transparent', color:'#64748b', fontSize:13, cursor:'pointer', border:'none' },
  tabActive: { background:'#1e293b', border:'1px solid #334155', borderBottomColor:'#1e293b', color:'#f1f5f9', fontWeight:600 },
  tableWrap: { background:'#1e293b', borderRadius:12, border:'1px solid #334155', overflow:'auto' },
  loading: { color:'#64748b', textAlign:'center', padding:40 },
  table: { width:'100%', borderCollapse:'collapse', minWidth:800 },
  th: { padding:'11px 12px', textAlign:'left', fontSize:11, color:'#64748b', fontWeight:600, borderBottom:'1px solid #334155' },
  tr: { borderBottom:'1px solid rgba(51,65,85,0.5)', cursor:'pointer' },
  td: { padding:'10px 12px', fontSize:12, color:'#cbd5e1' },
  sBadge: { padding:'3px 8px', borderRadius:10, fontSize:11, fontWeight:600 },
  mapCard: { background:'#1e293b', borderRadius:12, border:'1px solid #334155', padding:20 },
  mapHeader: { display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 },
  mapTitle: { fontSize:15, fontWeight:600, color:'#f1f5f9', margin:0 },
  mapWrap: { borderRadius:10, overflow:'hidden', border:'1px solid #334155' },
  svg: { width:'100%', display:'block' },
  noLive: { textAlign:'center', padding:'40px 20px', background:'#1e293b', borderRadius:12, border:'1px solid #334155', color:'#64748b' },
  trackCard: { background:'#1e293b', borderRadius:12, border:'1px solid #334155', padding:20 },
  trackHeader: { display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:16 },
  trackId: { fontSize:14, fontWeight:700, color:'#f1f5f9' },
  trackProduct: { fontSize:12, color:'#64748b', marginTop:3 },
  routeRow: { display:'flex', alignItems:'center', gap:12, marginBottom:16 },
  routeCity: { display:'flex', flexDirection:'column', alignItems:'center', gap:3, minWidth:80 },
  cityDot: { width:12, height:12, borderRadius:'50%', background:'#3b82f6' },
  routeLine: { flex:1, height:6, background:'#334155', borderRadius:10, overflow:'hidden' },
  routeFill: { height:'100%', borderRadius:10 },
  steps: { display:'flex', justifyContent:'space-between', marginBottom:14 },
  step: { display:'flex', flexDirection:'column', alignItems:'center', gap:4, flex:1 },
  stepDot: { width:22, height:22, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:'#fff', fontWeight:700 },
  trackFooter: { display:'flex', alignItems:'center', gap:16, flexWrap:'wrap', paddingTop:12, borderTop:'1px solid #334155', fontSize:12, color:'#64748b' },
};