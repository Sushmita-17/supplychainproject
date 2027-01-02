// src/pages/Shipments.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Clock, Package, Truck, Compass, CheckCircle, AlertTriangle, XCircle, Map, RadioTower } from 'lucide-react';

const TRUCK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>`;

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
  Processing: <Clock size={12} style={{ marginRight: 4 }} />,
  Picked_Up: <Package size={12} style={{ marginRight: 4 }} />,
  In_Transit: <Truck size={12} style={{ marginRight: 4 }} />,
  Out_for_Delivery: <Compass size={12} style={{ marginRight: 4 }} />,
  Delivered: <CheckCircle size={12} style={{ marginRight: 4 }} />,
  Delayed: <AlertTriangle size={12} style={{ marginRight: 4 }} />,
  Cancelled: <XCircle size={12} style={{ marginRight: 4 }} />,
};

const CITY_COORDS = {
  Kathmandu:  [27.7172, 85.3240],
  Pokhara:    [28.2096, 83.9856],
  Biratnagar: [26.4525, 87.2718],
  Birgunj:    [27.0125, 84.8778],
  Butwal:     [27.7006, 83.4484],
  Dharan:     [26.8125, 87.2833],
  Bharatpur:  [27.6833, 84.4333],
  Janakpur:   [26.7271, 85.9231],
  Hetauda:    [27.4264, 85.0333],
  Nepalgunj:  [28.0500, 81.6167],
  Dhangadhi:  [28.6845, 80.6083],
  Itahari:    [26.6644, 87.2718],
};

const createCityIcon = (cityName) => L.divIcon({
  className: 'custom-city-icon',
  html: `<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none;">
           <div style="width: 8px; height: 8px; border-radius: 50%; background: #3b82f6; border: 1.5px solid #fff; box-shadow: 0 0 6px #3b82f6;"></div>
           <span style="font-family: 'Inter', sans-serif; font-size: 10px; font-weight: 700; color: #cbd5e1; text-shadow: 1px 1px 2px #000; margin-top: 2px; white-space: nowrap;">${cityName}</span>
         </div>`,
  iconSize: [60, 25],
  iconAnchor: [30, 4]
});

const createShipmentIcon = (color) => L.divIcon({
  className: 'custom-shipment-icon',
  html: `<div style="width: 22px; height: 22px; border-radius: 50%; background: ${color}; border: 1.5px solid #fff; box-shadow: 0 0 8px ${color}; display: flex; align-items: center; justify-content: center;">${TRUCK_SVG}</div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11]
});

export default function Shipments() {
  const { user } = useAuth();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('list');
  const [liveData, setLiveData] = useState(null);
  const [couriers, setCouriers] = useState([]);
  const [sla, setSla] = useState({ items:[], summary:{ on_time:0, at_risk:0, breached:0, delivered:0 } });

  const userRole = user?.role?.toLowerCase();
  const isAdmin = userRole === 'admin';
  const isStaff = userRole === 'staff';
  
  // Only Admin and Staff can edit/create
  const canEdit = isAdmin || isStaff;

  useEffect(() => {
    loadShipments();
    if (canEdit) {
      API.get('/shipments/couriers').then(r => setCouriers(r.data.items || [])).catch(() => {});
      API.get('/shipments/sla').then(r => setSla(r.data)).catch(() => {});
    }
  }, [canEdit]);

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

  const getShipmentLatLng = (sh) => {
    const from = CITY_COORDS[sh.from_city] || CITY_COORDS['Kathmandu'];
    const to   = CITY_COORDS[sh.to_city]   || CITY_COORDS['Kathmandu'];
    const t    = (sh.progress || 0) / 100;
    return [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t
    ];
  };

  const liveShipments = liveData?.shipments || [];

  return (
    <div style={s.page}>
      {/* Header - No Create Button for Supplier/Customer */}
      <div style={s.header}>
        <h1 style={{ ...s.h1, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Truck size={24} color="#0f172a" /> Track Shipments
        </h1>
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

      {canEdit && (
        <div style={s.slaPanel}>
          <strong style={s.slaTitle}>Shipment SLA</strong>
          <div style={s.slaGrid}>
            <span>On time: <strong>{sla.summary.on_time}</strong></span>
            <span>At risk: <strong>{sla.summary.at_risk}</strong></span>
            <span>Breached: <strong>{sla.summary.breached}</strong></span>
            <span>Delivered: <strong>{sla.summary.delivered}</strong></span>
            <span>Couriers: <strong>{couriers.length}</strong></span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div style={s.tabs}>
        {[
          { id: 'list', label: 'Shipments', icon: Clock },
          { id: 'map', label: 'Nepal Map', icon: Map },
          { id: 'tracking', label: 'Live Tracking', icon: RadioTower }
        ].map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            style={{ ...s.tab, ...(activeTab===id ? s.tabActive : {}) }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Icon size={14} />
              {label}
            </span>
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
                  <tr key={sh.id} style={s.tr}>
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
            <h3 style={{ ...s.mapTitle, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Map size={20} color="#2563eb" />
              Nepal Shipment Map (Interactive Leaflet Map)
            </h3>
          </div>
          <div style={{ ...s.mapWrap, height: '480px', position: 'relative', zIndex: 1 }}>
            <MapContainer
              center={[28.3949, 84.1240]}
              zoom={7}
              style={{ width: '100%', height: '100%', background: '#0f172a' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              />
              
              {Object.entries(CITY_COORDS).map(([city, coords]) => (
                <Marker
                  key={city}
                  position={coords}
                  icon={createCityIcon(city)}
                />
              ))}

              {liveShipments.map((sh, i) => {
                const fromCoords = CITY_COORDS[sh.from_city] || CITY_COORDS['Kathmandu'];
                const toCoords = CITY_COORDS[sh.to_city] || CITY_COORDS['Kathmandu'];
                const currentLatLng = getShipmentLatLng(sh);
                const color = STATUS_COLORS[sh.status] || '#f59e0b';
                
                return (
                  <React.Fragment key={`live-map-wrapper-${i}`}>
                    <Polyline
                      positions={[fromCoords, toCoords]}
                      color={color}
                      weight={2}
                      opacity={0.5}
                      dashArray="5, 8"
                    />
                    <Marker
                      position={currentLatLng}
                      icon={createShipmentIcon(color)}
                    >
                      <Popup>
                        <div style={{ color: '#000', fontSize: '12px', fontFamily: 'Inter, sans-serif' }}>
                          <strong style={{ fontSize: '13px' }}>PO #{sh.id}</strong><br />
                          <strong>Product:</strong> {sh.product_name}<br />
                          <strong>Route:</strong> {sh.from_city} &rarr; {sh.to_city}<br />
                          <strong>Status:</strong> <span style={{ color: color, fontWeight: 700 }}>{sh.status?.replace('_',' ')}</span><br />
                          <strong>Progress:</strong> {sh.progress}%
                        </div>
                      </Popup>
                    </Marker>
                  </React.Fragment>
                );
              })}
            </MapContainer>
          </div>
        </div>
      )}

      {/* ── LIVE TRACKING TAB (View Only) ── */}
      {activeTab === 'tracking' && (
        <div>
          {liveShipments.length === 0 ? (
            <div style={s.noLive}>
              <div style={{ marginBottom:12 }}><RadioTower size={48} color="#64748b" /></div>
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
                            {done ? 'check' : idx + 1}
                          </div>
                          <span style={{ fontSize:10, color: done ? '#f1f5f9' : '#475569' }}>{label}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div style={s.trackFooter}>
                    <span>Shipped: {new Date(sh.created_at).toLocaleDateString() || 'TBD'}</span>
                    <span>Target: {sh.estimated_delivery ? new Date(sh.estimated_delivery).toLocaleDateString() : 'TBD'}</span>
                    <span>Supplier: {sh.supplier_name || 'N/A'}</span>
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
  slaPanel: { background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:'12px 14px', marginBottom:16 },
  slaTitle: { fontSize:12, color:'#f1f5f9' },
  slaGrid: { display:'flex', gap:18, flexWrap:'wrap', marginTop:8, fontSize:12, color:'#94a3b8' },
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


