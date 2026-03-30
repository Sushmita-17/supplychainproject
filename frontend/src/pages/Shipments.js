// src/pages/Shipments.js
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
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

// Nepal cities with SVG map coordinates (scaled to 800x400 viewBox)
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
  const [shipments, setShipments]     = useState([]);
  const [liveData, setLiveData]       = useState(null);
  const [loading, setLoading]         = useState(true);
  const [activeTab, setActiveTab]     = useState('list');
  const [selected, setSelected]       = useState(null);
  const [showModal, setShowModal]     = useState(false);
  const [purchases, setPurchases]     = useState([]);
  const [form, setForm]               = useState({ purchase_id:'', tracking_number:'', carrier:'', from_city:'Kathmandu', to_city:'Kathmandu', status:'Processing', shipped_date:'', estimated_delivery:'' });
  const [saving, setSaving]           = useState(false);
  const animRef                       = useRef(null);
  const [animOffset, setAnimOffset]   = useState(0);

  const load = async () => {
    setLoading(true);
    const [sh, pu, live] = await Promise.all([
      API.get('/shipments'),
      API.get('/purchases'),
      API.get('/shipments/live-tracking').catch(() => ({ data: { shipments:[], cities:{} } })),
    ]);
    setShipments(sh.data.items || []);
    setPurchases(pu.data.items || []);
    setLiveData(live.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Animate moving dots on map
  useEffect(() => {
    animRef.current = setInterval(() => {
      setAnimOffset(p => (p + 1) % 100);
    }, 100);
    return () => clearInterval(animRef.current);
  }, []);

  const submit = async e => {
    e.preventDefault(); setSaving(true);
    try {
      await API.post('/shipments', form);
      toast.success('Shipment created!');
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setSaving(false); }
  };

  const updateStatus = async (id, status) => {
    await API.put(`/shipments/${id}`, { status });
    toast.success('Status updated'); load();
  };

  const cities = Object.keys(CITY_SVG);
  const liveShipments = liveData?.shipments || [];

  // Get SVG position for a shipment's current progress
  const getShipmentPos = (sh) => {
    const from = CITY_SVG[sh.from_city] || CITY_SVG['Kathmandu'];
    const to   = CITY_SVG[sh.to_city]   || CITY_SVG['Kathmandu'];
    const t    = (sh.progress || 0) / 100;
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
    };
  };

  return (
    <div style={s.page}>
      {/* Header */}
      <div style={s.header}>
        <h1 style={s.h1}>🚚 Shipment Tracking</h1>
        <button onClick={() => setShowModal(true)} style={s.btnP}>+ New Shipment</button>
      </div>

      {/* Stats */}
      <div style={s.statsRow}>
        {[
          ['Total',          shipments.length,                                               '#3b82f6'],
          ['In Transit',     shipments.filter(s=>s.status==='In_Transit').length,            '#8b5cf6'],
          ['Out for Delivery',shipments.filter(s=>s.status==='Out_for_Delivery').length,     '#06b6d4'],
          ['Delivered',      shipments.filter(s=>s.status==='Delivered').length,             '#10b981'],
          ['Delayed',        shipments.filter(s=>s.status==='Delayed').length,               '#ef4444'],
          ['Live Tracking',  liveShipments.length,                                           '#f59e0b'],
        ].map(([l,v,c]) => (
          <div key={l} style={{ ...s.statCard, borderTop:`3px solid ${c}` }}>
            <div style={{ color:c, fontSize:20, fontWeight:700 }}>{v}</div>
            <div style={s.statLabel}>{l}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={s.tabs}>
        {[['list','📋 All Shipments'],['map','🗺️ Nepal Live Map'],['tracking','📡 Live Tracking']].map(([id,label]) => (
          <button key={id} onClick={() => setActiveTab(id)}
            style={{ ...s.tab, ...(activeTab===id ? s.tabActive : {}) }}>
            {label}
            {id==='tracking' && liveShipments.length > 0 &&
              <span style={s.liveBadge}>{liveShipments.length} LIVE</span>}
          </button>
        ))}
      </div>

      {/* ── LIST TAB ── */}
      {activeTab === 'list' && (
        <div style={s.tableWrap}>
          {loading ? <div style={s.loading}>Loading...</div> : (
            <table style={s.table}>
              <thead><tr>
                {['ID','Tracking','Product','Supplier','From','To','Status','Shipped','ETA','Actions'].map(h =>
                  <th key={h} style={s.th}>{h}</th>
                )}
              </tr></thead>
              <tbody>
                {shipments.map(sh => (
                  <tr key={sh.id} style={s.tr} onClick={() => setSelected(sh)}>
                    <td style={{ ...s.td, color:'#64748b' }}>#{sh.id}</td>
                    <td style={{ ...s.td, fontFamily:'monospace', color:'#60a5fa' }}>{sh.tracking_number || '—'}</td>
                    <td style={s.td}>{sh.product_name}</td>
                    <td style={{ ...s.td, color:'#94a3b8' }}>{sh.supplier_name || '—'}</td>
                    <td style={s.td}>{sh.from_city}</td>
                    <td style={s.td}>{sh.to_city}</td>
                    <td style={s.td}>
                      <span style={{ ...s.sBadge, background:(STATUS_COLORS[sh.status]||'#64748b')+'22', color:STATUS_COLORS[sh.status]||'#64748b' }}>
                        {STATUS_ICONS[sh.status]} {sh.status?.replace('_',' ')}
                      </span>
                    </td>
                    <td style={{ ...s.td, color:'#64748b', fontSize:12 }}>{sh.shipped_date ? new Date(sh.shipped_date).toLocaleDateString() : '—'}</td>
                    <td style={{ ...s.td, color:'#64748b', fontSize:12 }}>{sh.estimated_delivery ? new Date(sh.estimated_delivery).toLocaleDateString() : '—'}</td>
                    <td style={s.td} onClick={e => e.stopPropagation()}>
                      <select value={sh.status} onChange={e => updateStatus(sh.id, e.target.value)} style={s.sel}>
                        {['Processing','Picked_Up','In_Transit','Out_for_Delivery','Delivered','Delayed','Cancelled'].map(st =>
                          <option key={st}>{st}</option>
                        )}
                      </select>
                    </td>
                  </tr>
                ))}
                {shipments.length === 0 &&
                  <tr><td colSpan={10} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No shipments yet</td></tr>
                }
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── NEPAL MAP TAB ── */}
      {activeTab === 'map' && (
        <div style={s.mapCard}>
          <div style={s.mapHeader}>
            <h3 style={s.mapTitle}>🗺️ Nepal Shipment Map — Live Tracking</h3>
            <div style={s.mapLegend}>
              {Object.entries(STATUS_COLORS).slice(0,5).map(([st,c]) => (
                <div key={st} style={s.legendItem}>
                  <div style={{ width:10, height:10, borderRadius:'50%', background:c }}/>
                  <span style={{ fontSize:11, color:'#94a3b8' }}>{st.replace('_',' ')}</span>
                </div>
              ))}
            </div>
          </div>

          {/* SVG Nepal Map */}
          <div style={s.mapWrap}>
            <svg viewBox="0 0 800 300" style={s.svg} xmlns="http://www.w3.org/2000/svg">
              {/* Nepal outline shape */}
              <defs>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                  <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
              </defs>

              {/* Background */}
              <rect width="800" height="300" fill="#0f172a" rx="12"/>

              {/* Nepal rough border shape */}
              <path d="M 80 120 L 120 100 L 180 95 L 240 105 L 300 100 L 360 110 L 420 105 L 480 108 L 540 100 L 600 108 L 650 105 L 700 115 L 730 125 L 740 145 L 720 165 L 680 175 L 640 185 L 600 190 L 560 195 L 520 188 L 480 195 L 440 200 L 400 195 L 360 200 L 320 205 L 280 200 L 240 205 L 200 198 L 160 190 L 120 180 L 90 165 L 75 145 Z"
                fill="#1e3a5f" stroke="#2d6a9f" strokeWidth="1.5" opacity="0.8"/>

              {/* Mountain ranges decoration */}
              <path d="M 350 108 L 370 90 L 390 108 M 420 105 L 445 82 L 470 105 M 500 100 L 525 78 L 550 100"
                fill="none" stroke="#4a9eff" strokeWidth="1" opacity="0.4"/>

              {/* Province borders */}
              <path d="M 200 95 L 200 205 M 310 100 L 310 200 M 430 105 L 430 195 M 560 100 L 560 195 M 650 105 L 650 185"
                stroke="#334155" strokeWidth="0.8" strokeDasharray="4,3" opacity="0.6"/>

              {/* Province labels */}
              {[
                { x:135, y:230, label:'Sudur' },
                { x:255, y:230, label:'Karnali' },
                { x:370, y:230, label:'Lumbini' },
                { x:490, y:230, label:'Gandaki' },
                { x:600, y:230, label:'Bagmati' },
                { x:690, y:230, label:'Koshi' },
              ].map(p => (
                <text key={p.label} x={p.x} y={p.y} fill="#334155" fontSize="9" textAnchor="middle">{p.label}</text>
              ))}

              {/* Route lines for live shipments */}
              {liveShipments.map((sh, i) => {
                const from = CITY_SVG[sh.from_city] || CITY_SVG['Kathmandu'];
                const to   = CITY_SVG[sh.to_city]   || CITY_SVG['Kathmandu'];
                const color = STATUS_COLORS[sh.status] || '#64748b';
                return (
                  <g key={`route-${i}`}>
                    <line x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                      stroke={color} strokeWidth="1.5" strokeDasharray="5,3" opacity="0.5"/>
                  </g>
                );
              })}

              {/* All shipment route lines (faint) */}
              {shipments.slice(0,10).map((sh, i) => {
                const from = CITY_SVG[sh.from_city] || CITY_SVG['Kathmandu'];
                const to   = CITY_SVG[sh.to_city]   || CITY_SVG['Kathmandu'];
                return (
                  <line key={`sroute-${i}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                    stroke="#334155" strokeWidth="1" strokeDasharray="3,4" opacity="0.3"/>
                );
              })}

              {/* City dots */}
              {Object.entries(CITY_SVG).map(([city, pos]) => (
                <g key={city}>
                  <circle cx={pos.x} cy={pos.y} r="5" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5"/>
                  <circle cx={pos.x} cy={pos.y} r="2.5" fill="#60a5fa"/>
                  <text x={pos.x} y={pos.y - 9} fill="#94a3b8" fontSize="8.5" textAnchor="middle"
                    style={{ fontFamily:'Inter,sans-serif' }}>{city}</text>
                </g>
              ))}

              {/* Live shipment moving dots */}
              {liveShipments.map((sh, i) => {
                const pos   = getShipmentPos(sh);
                const color = STATUS_COLORS[sh.status] || '#f59e0b';
                const pulse = Math.sin((animOffset + i * 20) * 0.1) * 2;
                return (
                  <g key={`live-${i}`} filter="url(#glow)">
                    <circle cx={pos.x} cy={pos.y} r={7 + pulse} fill={color} opacity="0.2"/>
                    <circle cx={pos.x} cy={pos.y} r="5" fill={color} opacity="0.9"/>
                    <text x={pos.x} y={pos.y - 12} fill={color} fontSize="9" textAnchor="middle" fontWeight="600">
                      {STATUS_ICONS[sh.status]} #{sh.id}
                    </text>
                  </g>
                );
              })}

              {/* Kathmandu star marker */}
              <text x={CITY_SVG.Kathmandu.x + 8} y={CITY_SVG.Kathmandu.y + 4} fontSize="10">⭐</text>
            </svg>
          </div>

          {/* Active shipments below map */}
          {liveShipments.length > 0 ? (
            <div style={s.liveList}>
              <h4 style={{ color:'#f1f5f9', fontSize:13, marginBottom:10 }}>🔴 Active Shipments on Map</h4>
              <div style={s.liveGrid}>
                {liveShipments.map(sh => (
                  <div key={sh.id} style={{ ...s.liveCard, borderLeft:`3px solid ${STATUS_COLORS[sh.status]||'#64748b'}` }}>
                    <div style={s.liveTop}>
                      <span style={{ color: STATUS_COLORS[sh.status], fontWeight:700, fontSize:13 }}>
                        {STATUS_ICONS[sh.status]} #{sh.id}
                      </span>
                      <span style={{ ...s.sBadge, background:(STATUS_COLORS[sh.status]||'#64748b')+'22', color:STATUS_COLORS[sh.status]||'#64748b', fontSize:10 }}>
                        {sh.status?.replace('_',' ')}
                      </span>
                    </div>
                    <div style={{ fontSize:12, color:'#94a3b8', margin:'4px 0' }}>{sh.product_name}</div>
                    <div style={s.liveRoute}>
                      <span style={{ color:'#60a5fa' }}>{sh.from_city}</span>
                      <span style={{ color:'#334155', margin:'0 6px' }}>→</span>
                      <span style={{ color:'#10b981' }}>{sh.to_city}</span>
                    </div>
                    {/* Progress bar */}
                    <div style={s.progressWrap}>
                      <div style={{ ...s.progressBar, width:`${sh.progress}%`, background: STATUS_COLORS[sh.status] }}/>
                    </div>
                    <div style={{ fontSize:10, color:'#64748b', marginTop:3 }}>{sh.progress}% complete</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={s.noLive}>
              <div style={{ fontSize:40, marginBottom:8 }}>🗺️</div>
              <div style={{ color:'#64748b' }}>No active shipments in transit right now.</div>
              <div style={{ color:'#475569', fontSize:12, marginTop:4 }}>Create shipments with Pending/In_Transit status to see them on the map.</div>
            </div>
          )}
        </div>
      )}

      {/* ── LIVE TRACKING TAB ── */}
      {activeTab === 'tracking' && (
        <div>
          {liveShipments.length === 0 ? (
            <div style={{ ...s.noLive, background:'#1e293b', borderRadius:12, border:'1px solid #334155', padding:40 }}>
              <div style={{ fontSize:48, marginBottom:12 }}>📡</div>
              <div style={{ color:'#64748b', fontSize:15 }}>No active shipments to track</div>
              <div style={{ color:'#475569', fontSize:12, marginTop:6 }}>Shipments with Processing, In_Transit, or Out_for_Delivery status will appear here</div>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {liveShipments.map(sh => (
                <div key={sh.id} style={s.trackCard}>
                  <div style={s.trackHeader}>
                    <div>
                      <div style={s.trackId}>Shipment #{sh.id} — {sh.tracking_number || 'No tracking number'}</div>
                      <div style={s.trackProduct}>{sh.product_name} · Qty: {sh.quantity} · {sh.carrier || 'Unknown carrier'}</div>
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
                      <span style={{ color:'#64748b', fontSize:11 }}>Origin</span>
                    </div>
                    <div style={s.routeLine}>
                      <div style={{ ...s.routeFill, width:`${sh.progress}%`, background: STATUS_COLORS[sh.status] }}/>
                      <div style={s.truckIcon}>🚚</div>
                    </div>
                    <div style={s.routeCity}>
                      <div style={{ ...s.cityDot, background:'#10b981' }}/>
                      <span style={{ color:'#10b981', fontWeight:600 }}>{sh.to_city}</span>
                      <span style={{ color:'#64748b', fontSize:11 }}>Destination</span>
                    </div>
                  </div>

                  {/* Steps */}
                  <div style={s.steps}>
                    {[
                      ['Processing',       'Order Placed'],
                      ['Picked_Up',        'Picked Up'],
                      ['In_Transit',       'In Transit'],
                      ['Out_for_Delivery', 'Out for Delivery'],
                      ['Delivered',        'Delivered'],
                    ].map(([key, label], idx) => {
                      const order  = ['Processing','Picked_Up','In_Transit','Out_for_Delivery','Delivered'];
                      const curIdx = order.indexOf(sh.status);
                      const done   = idx <= curIdx;
                      const active = idx === curIdx;
                      return (
                        <div key={key} style={s.step}>
                          <div style={{ ...s.stepDot, background: done ? STATUS_COLORS[sh.status] : '#334155', border: active ? `2px solid ${STATUS_COLORS[sh.status]}` : 'none', boxShadow: active ? `0 0 10px ${STATUS_COLORS[sh.status]}` : 'none' }}>
                            {done ? '✓' : ''}
                          </div>
                          <span style={{ fontSize:11, color: done ? '#f1f5f9' : '#475569', marginTop:4 }}>{label}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div style={s.trackFooter}>
                    <span style={{ color:'#64748b', fontSize:12 }}>📅 Shipped: {sh.shipped_date ? new Date(sh.shipped_date).toLocaleDateString() : 'TBD'}</span>
                    <span style={{ color:'#64748b', fontSize:12 }}>🎯 ETA: {sh.estimated_delivery ? new Date(sh.estimated_delivery).toLocaleDateString() : 'TBD'}</span>
                    <span style={{ color:'#64748b', fontSize:12 }}>🏭 Supplier: {sh.supplier_name || 'N/A'}</span>
                    <select value={sh.status} onChange={e => updateStatus(sh.id, e.target.value)} style={s.sel}>
                      {['Processing','Picked_Up','In_Transit','Out_for_Delivery','Delivered','Delayed','Cancelled'].map(st =>
                        <option key={st}>{st}</option>
                      )}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── NEW SHIPMENT MODAL ── */}
      {showModal && (
        <div style={s.overlay} onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>New Shipment</h3>
              <button onClick={() => setShowModal(false)} style={s.cb}>✕</button>
            </div>
            <form onSubmit={submit} style={s.mf}>
              <div style={s.field}>
                <label style={s.label}>Purchase Order *</label>
                <select style={s.input} required value={form.purchase_id}
                  onChange={e => setForm({...form, purchase_id:e.target.value})}>
                  <option value="">Select purchase order...</option>
                  {purchases.map(p => <option key={p.id} value={p.id}>PO #{p.id} — {p.product_name} ({p.status})</option>)}
                </select>
              </div>
              <div style={s.fgrid}>
                <div style={s.field}>
                  <label style={s.label}>Tracking Number</label>
                  <input style={s.input} value={form.tracking_number}
                    onChange={e => setForm({...form, tracking_number:e.target.value})} placeholder="e.g. TRK-001"/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Carrier</label>
                  <input style={s.input} value={form.carrier}
                    onChange={e => setForm({...form, carrier:e.target.value})} placeholder="e.g. Nepal Post"/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>From City</label>
                  <select style={s.input} value={form.from_city}
                    onChange={e => setForm({...form, from_city:e.target.value})}>
                    {cities.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div style={s.field}>
                  <label style={s.label}>To City</label>
                  <select style={s.input} value={form.to_city}
                    onChange={e => setForm({...form, to_city:e.target.value})}>
                    {cities.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Shipped Date</label>
                  <input style={s.input} type="date" value={form.shipped_date}
                    onChange={e => setForm({...form, shipped_date:e.target.value})}/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Estimated Delivery</label>
                  <input style={s.input} type="date" value={form.estimated_delivery}
                    onChange={e => setForm({...form, estimated_delivery:e.target.value})}/>
                </div>
              </div>
              <div style={s.field}>
                <label style={s.label}>Initial Status</label>
                <select style={s.input} value={form.status}
                  onChange={e => setForm({...form, status:e.target.value})}>
                  {['Processing','Picked_Up','In_Transit','Out_for_Delivery'].map(st =>
                    <option key={st}>{st}</option>
                  )}
                </select>
              </div>
              <div style={s.mfoot}>
                <button type="button" onClick={() => setShowModal(false)} style={s.cancelBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={s.saveBtn}>
                  {saving ? 'Creating...' : 'Create Shipment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page:{fontFamily:'Inter,sans-serif'},
  header:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20},
  h1:{fontSize:22,fontWeight:700,color:'#f1f5f9',margin:0},
  btnP:{padding:'9px 16px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer'},
  statsRow:{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:10,marginBottom:20},
  statCard:{background:'#1e293b',borderRadius:10,padding:14,border:'1px solid #334155'},
  statLabel:{fontSize:11,color:'#64748b',marginTop:3},
  tabs:{display:'flex',gap:6,marginBottom:20,borderBottom:'1px solid #334155'},
  tab:{padding:'10px 18px',borderRadius:'8px 8px 0 0',border:'1px solid transparent',background:'transparent',color:'#64748b',fontSize:13,cursor:'pointer',display:'flex',alignItems:'center',gap:8,position:'relative',bottom:-1},
  tabActive:{background:'#1e293b',border:'1px solid #334155',borderBottomColor:'#1e293b',color:'#f1f5f9',fontWeight:600},
  liveBadge:{background:'#ef4444',color:'#fff',borderRadius:10,padding:'1px 7px',fontSize:10,fontWeight:700,animation:'pulse 1.5s infinite'},
  tableWrap:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',overflow:'auto'},
  loading:{color:'#64748b',textAlign:'center',padding:40},
  table:{width:'100%',borderCollapse:'collapse',minWidth:1000},
  th:{padding:'11px 12px',textAlign:'left',fontSize:11,color:'#64748b',fontWeight:600,borderBottom:'1px solid #334155',whiteSpace:'nowrap'},
  tr:{borderBottom:'1px solid rgba(51,65,85,0.5)',cursor:'pointer'},
  td:{padding:'10px 12px',fontSize:12,color:'#cbd5e1'},
  sBadge:{padding:'3px 8px',borderRadius:10,fontSize:11,fontWeight:600},
  sel:{padding:'4px 7px',borderRadius:6,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:11,outline:'none'},
  mapCard:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',padding:20},
  mapHeader:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16},
  mapTitle:{fontSize:15,fontWeight:600,color:'#f1f5f9',margin:0},
  mapLegend:{display:'flex',gap:12,flexWrap:'wrap'},
  legendItem:{display:'flex',alignItems:'center',gap:5},
  mapWrap:{borderRadius:10,overflow:'hidden',border:'1px solid #334155',marginBottom:16},
  svg:{width:'100%',display:'block'},
  liveList:{borderTop:'1px solid #334155',paddingTop:16},
  liveGrid:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:12},
  liveCard:{background:'#0f172a',borderRadius:10,padding:14,border:'1px solid #334155'},
  liveTop:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:4},
  liveRoute:{display:'flex',alignItems:'center',fontSize:13,marginBottom:6},
  progressWrap:{background:'#334155',borderRadius:10,height:5,overflow:'hidden'},
  progressBar:{height:'100%',borderRadius:10,transition:'width 0.3s'},
  noLive:{textAlign:'center',padding:'40px 20px',color:'#64748b'},
  trackCard:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',padding:20},
  trackHeader:{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:16},
  trackId:{fontSize:14,fontWeight:700,color:'#f1f5f9'},
  trackProduct:{fontSize:12,color:'#64748b',marginTop:3},
  routeRow:{display:'flex',alignItems:'center',gap:12,marginBottom:16},
  routeCity:{display:'flex',flexDirection:'column',alignItems:'center',gap:3,minWidth:80},
  cityDot:{width:12,height:12,borderRadius:'50%',background:'#3b82f6'},
  routeLine:{flex:1,height:6,background:'#334155',borderRadius:10,position:'relative',overflow:'visible'},
  routeFill:{height:'100%',borderRadius:10,transition:'width 0.5s'},
  truckIcon:{position:'absolute',top:-10,fontSize:20,transition:'left 0.5s'},
  steps:{display:'flex',justifyContent:'space-between',marginBottom:14},
  step:{display:'flex',flexDirection:'column',alignItems:'center',gap:4,flex:1},
  stepDot:{width:22,height:22,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,color:'#fff',fontWeight:700},
  trackFooter:{display:'flex',alignItems:'center',gap:16,flexWrap:'wrap',paddingTop:12,borderTop:'1px solid #334155'},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000},
  modal:{background:'#1e293b',borderRadius:16,border:'1px solid #334155',width:'100%',maxWidth:540,maxHeight:'90vh',overflowY:'auto'},
  mh:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 24px',borderBottom:'1px solid #334155'},
  mt:{fontSize:17,fontWeight:700,color:'#f1f5f9',margin:0},
  cb:{background:'transparent',border:'none',color:'#64748b',cursor:'pointer',fontSize:18},
  mf:{padding:24,display:'flex',flexDirection:'column',gap:14},
  fgrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14},
  field:{display:'flex',flexDirection:'column',gap:5},
  label:{fontSize:12,fontWeight:500,color:'#94a3b8'},
  input:{padding:'9px 12px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none'},
  mfoot:{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:8},
  cancelBtn:{padding:'9px 20px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:13},
  saveBtn:{padding:'9px 20px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',cursor:'pointer',fontSize:13,fontWeight:600},
};