import {
  AlertTriangle, BarChart3, Bell, Box, ChevronDown, CreditCard,
  FileText, LayoutDashboard, LogOut, Menu, MessageCircle,
  MessageSquare, Package, Receipt, Settings, Ship, ShoppingCart,
  TrendingUp, Truck, UserCheck, Users, X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

const navItems = [
  { path: '/',              icon: LayoutDashboard, label: 'Dashboard',       roles: ['admin','staff','supplier'] },
  { path: '/inventory',     icon: Package,         label: 'Inventory',       roles: ['admin','staff','supplier','customer'], children: [
    { path: '/inventory/Bed',   label: '🛏 Beds'   },
    { path: '/inventory/Chair', label: '🪑 Chairs' },
    { path: '/inventory/Sofa',  label: '🛋 Sofas'  },
    { path: '/inventory/Table', label: '🪵 Tables' },
    { path: '/inventory/Desk',  label: '🖥 Desks'  },
  ]},
  { path: '/sales',         icon: ShoppingCart, label: 'Sales',             roles: ['admin','staff','customer'] },
  { path: '/purchases',     icon: Box,          label: 'Purchases',         roles: ['admin','staff','supplier'] },
  { path: '/suppliers',     icon: Truck,        label: 'Suppliers',         roles: ['admin','staff'] },
  { path: '/customers',     icon: UserCheck,    label: 'Customers',         roles: ['admin','staff'] },
  { path: '/finance',       icon: BarChart3,    label: 'Finance',           roles: ['admin','staff'] },
  { path: '/forecast',      icon: TrendingUp,   label: 'Demand Forecast',   roles: ['admin','staff'] },
  { path: '/shipments',     icon: Ship,         label: 'Shipments',         roles: ['admin','staff','supplier','customer'] },
  { path: '/payments',      icon: CreditCard,   label: 'Payments',          roles: ['admin','staff','supplier','customer'] },
  { path: '/invoices',      icon: Receipt,      label: 'Invoices',          roles: ['admin','staff','supplier','customer'] },
  { path: '/chat',          icon: MessageCircle,label: 'Chat',              roles: ['admin','staff','supplier','customer'] },
  { path: '/notifications', icon: Bell,         label: 'Notifications',     roles: ['admin','staff','supplier','customer'] },
  { path: '/reports',       icon: FileText,     label: 'Reports',           roles: ['admin','staff'] },
  { path: '/feedback',      icon: MessageSquare,label: 'Feedback',          roles: ['admin','staff','supplier','customer'] },
  { path: '/settings',      icon: Settings,     label: 'Settings',          roles: ['admin','staff','supplier','customer'] },
  { path: '/users',         icon: Users,        label: 'Users',             roles: ['admin'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen,     setSidebarOpen]     = useState(true);
  const [expandedItem,    setExpandedItem]    = useState('/inventory');
  const [unreadCount,     setUnreadCount]     = useState(0);
  const [lowStockCount,   setLowStockCount]   = useState(0);
  const [pendingPayments, setPendingPayments] = useState(0);
  const [unreadChat,      setUnreadChat]      = useState(0);

  useEffect(() => {
    const fetchAlerts = () => {
      API.get('/notifications').then(r => {
        const items = r.data.items || r.data || [];
        setUnreadCount(items.filter(n => !n.is_read).length);
      }).catch(() => {});
      API.get('/inventory/stats').then(r => {
        setLowStockCount(r.data.low_stock || 0);
      }).catch(() => {});
      API.get('/payments/stats').then(r => {
        setPendingPayments(r.data.pending_amount > 0 ? 1 : 0);
      }).catch(() => {});
      API.get('/chat/unread').then(r => {
        setUnreadChat(r.data.count || 0);
      }).catch(() => {});
    };
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };

  const canAccess = (item) => {
    if (!item.roles) return true;
    return item.roles.includes(user?.role);
  };

  return (
    <div style={s.root}>
      <aside style={{ ...s.sidebar, width: sidebarOpen ? 260 : 72 }}>
        <div style={s.logoArea}>
          <div style={s.logoIcon}>⛓</div>
          {sidebarOpen && (
            <div>
              <div style={s.logoText}>SupplyChain</div>
              <div style={s.logoSub}>Optimizer</div>
            </div>
          )}
        </div>

        <nav style={s.nav}>
          {navItems.map(item => {
            if (!canAccess(item)) return null;
            const hasChildren = item.children?.length > 0;
            const isExpanded  = expandedItem === item.path;

            return (
              <div key={item.path}>
                {hasChildren ? (
                  <button style={s.navBtn}
                    onClick={() => setExpandedItem(isExpanded ? null : item.path)}>
                    <item.icon size={20} style={s.navIcon}/>
                    {sidebarOpen && (
                      <>
                        <span style={s.navLabel}>{item.label}</span>
                        <ChevronDown size={14} style={{
                          marginLeft:'auto',
                          transform: isExpanded ? 'rotate(180deg)' : 'none',
                          transition:'0.2s'
                        }}/>
                      </>
                    )}
                  </button>
                ) : (
                  <NavLink to={item.path} end={item.path === '/'}
                    style={({ isActive }) => ({
                      ...s.navLink,
                      background: isActive ? 'rgba(59,130,246,0.15)' : 'transparent',
                      color:      isActive ? '#60a5fa' : '#94a3b8',
                    })}>
                    <item.icon size={20} style={s.navIcon}/>
                    {sidebarOpen && <span style={s.navLabel}>{item.label}</span>}
                    {item.path === '/notifications' && unreadCount > 0 && (
                      <span style={s.badge}>{unreadCount}</span>
                    )}
                    {item.path === '/payments' && pendingPayments > 0 && (
                      <span style={{ ...s.badge, background:'#f59e0b' }}>!</span>
                    )}
                    {item.path === '/chat' && unreadChat > 0 && (
                      <span style={{ ...s.badge, background:'#10b981' }}>{unreadChat}</span>
                    )}
                  </NavLink>
                )}

                {hasChildren && isExpanded && sidebarOpen && (
                  <div style={s.subNav}>
                    <NavLink to={item.path} end
                      style={({ isActive }) => ({ ...s.subLink, color: isActive ? '#60a5fa' : '#64748b' })}>
                      All Products
                    </NavLink>
                    {item.children.map(child => (
                      <NavLink key={child.path} to={child.path}
                        style={({ isActive }) => ({ ...s.subLink, color: isActive ? '#60a5fa' : '#64748b' })}>
                        {child.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {lowStockCount > 0 && sidebarOpen && (
          <div style={s.alertBox}>
            <AlertTriangle size={16} color="#fbbf24"/>
            <span style={{ fontSize:12, color:'#fbbf24' }}>{lowStockCount} Low Stock Items</span>
          </div>
        )}

        <div style={s.userArea}>
          <div style={s.userAvatar}>{user?.username?.[0]?.toUpperCase()}</div>
          {sidebarOpen && (
            <div style={{ flex:1, minWidth:0 }}>
              <div style={s.userName}>{user?.username}</div>
              <div style={s.userRole}>{user?.role}</div>
            </div>
          )}
          {sidebarOpen && (
            <NavLink to="/settings" style={{ color:'#64748b', display:'flex', alignItems:'center', marginRight:4 }} title="Settings">
              <Settings size={16}/>
            </NavLink>
          )}
          <button onClick={handleLogout} style={s.logoutBtn} title="Logout">
            <LogOut size={16}/>
          </button>
        </div>
      </aside>

      <div style={s.main}>
        <header style={s.topbar}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={s.menuBtn}>
            {sidebarOpen ? <X size={20}/> : <Menu size={20}/>}
          </button>
          <div style={s.topbarRight}>
            <NavLink to="/feedback" style={s.topbarLink} title="Feedback">
              <MessageSquare size={18}/>
            </NavLink>
            <NavLink to="/chat" style={s.topbarLink} title="Chat">
              <MessageCircle size={18}/>
              {unreadChat > 0 && (
                <span style={{ ...s.bellBadge, background:'#10b981' }}>{unreadChat}</span>
              )}
            </NavLink>
            {['admin','staff','supplier','customer'].includes(user?.role) && (
              <NavLink to="/payments" style={s.topbarLink} title="Payments">
                <CreditCard size={18}/>
                {pendingPayments > 0 && (
                  <span style={{ ...s.bellBadge, background:'#f59e0b' }}>!</span>
                )}
              </NavLink>
            )}
            <NavLink to="/notifications" style={s.bellBtn} title="Notifications">
              <Bell size={20}/>
              {unreadCount > 0 && <span style={s.bellBadge}>{unreadCount}</span>}
            </NavLink>
            <NavLink to="/settings" style={s.topbarLink} title="Settings">
              <Settings size={18}/>
            </NavLink>
            <div style={s.topbarUserBox}>
              <div style={s.topbarAvatar}>{user?.username?.[0]?.toUpperCase()}</div>
              {sidebarOpen && (
                <span style={s.topbarUser}>Welcome, {user?.username}</span>
              )}
            </div>
          </div>
        </header>

        <main style={s.content}>
          <Outlet/>
        </main>
      </div>
    </div>
  );
}

const s = {
  root:         { display:'flex', height:'100vh', background:'#0f172a', color:'#f1f5f9', fontFamily:'Inter,sans-serif', overflow:'hidden' },
  sidebar:      { background:'#1e293b', borderRight:'1px solid #334155', display:'flex', flexDirection:'column', transition:'width 0.3s', flexShrink:0, overflow:'hidden' },
  logoArea:     { display:'flex', alignItems:'center', gap:12, padding:'20px 16px', borderBottom:'1px solid #334155' },
  logoIcon:     { fontSize:28, flexShrink:0 },
  logoText:     { fontSize:15, fontWeight:700, color:'#f1f5f9' },
  logoSub:      { fontSize:11, color:'#64748b' },
  nav:          { flex:1, overflowY:'auto', padding:'8px 8px', display:'flex', flexDirection:'column', gap:2 },
  navBtn:       { display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:8, border:'none', background:'transparent', color:'#94a3b8', cursor:'pointer', width:'100%', textAlign:'left' },
  navLink:      { display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:8, textDecoration:'none', transition:'0.15s', position:'relative' },
  navIcon:      { flexShrink:0 },
  navLabel:     { fontSize:14, fontWeight:500 },
  subNav:       { paddingLeft:40, display:'flex', flexDirection:'column', gap:1, marginTop:2 },
  subLink:      { display:'block', padding:'6px 12px', borderRadius:6, textDecoration:'none', fontSize:13, transition:'0.15s' },
  badge:        { marginLeft:'auto', background:'#ef4444', color:'#fff', borderRadius:10, padding:'1px 7px', fontSize:11, fontWeight:700 },
  alertBox:     { display:'flex', alignItems:'center', gap:8, margin:'8px 12px', padding:'8px 12px', background:'rgba(251,191,36,0.1)', borderRadius:8, border:'1px solid rgba(251,191,36,0.2)' },
  userArea:     { display:'flex', alignItems:'center', gap:10, padding:'12px 16px', borderTop:'1px solid #334155', background:'#0f172a' },
  userAvatar:   { width:34, height:34, borderRadius:'50%', background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, fontWeight:700, flexShrink:0, color:'#fff' },
  userName:     { fontSize:13, fontWeight:600, color:'#f1f5f9', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' },
  userRole:     { fontSize:11, color:'#64748b', textTransform:'capitalize' },
  logoutBtn:    { background:'transparent', border:'none', color:'#64748b', cursor:'pointer', padding:4, display:'flex', alignItems:'center' },
  main:         { flex:1, display:'flex', flexDirection:'column', overflow:'hidden' },
  topbar:       { height:56, background:'#1e293b', borderBottom:'1px solid #334155', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 24px', flexShrink:0 },
  menuBtn:      { background:'transparent', border:'none', color:'#94a3b8', cursor:'pointer', padding:4, display:'flex' },
  topbarRight:  { display:'flex', alignItems:'center', gap:16 },
  topbarLink:   { position:'relative', color:'#94a3b8', display:'flex', alignItems:'center' },
  bellBtn:      { position:'relative', color:'#94a3b8', display:'flex', alignItems:'center' },
  bellBadge:    { position:'absolute', top:-6, right:-6, background:'#ef4444', color:'#fff', borderRadius:10, padding:'1px 5px', fontSize:10, fontWeight:700 },
  topbarUserBox:{ display:'flex', alignItems:'center', gap:8 },
  topbarAvatar: { width:28, height:28, borderRadius:'50%', background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, color:'#fff' },
  topbarUser:   { fontSize:13, color:'#64748b' },
  content:      { flex:1, overflowY:'auto', padding:24 },
};