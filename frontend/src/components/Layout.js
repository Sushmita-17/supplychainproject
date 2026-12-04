import {
  AlertTriangle, BarChart3, Bell, BookOpen, Box, ChevronDown, CreditCard,
  FileText, LayoutDashboard, LogOut, Menu, MessageCircle,
  MessageSquare, Package, Receipt, Settings, Ship, ShoppingCart,
  TrendingUp, Truck, UserCheck, Users, X
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

const navItems = [
  // Dashboard - All roles
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'staff', 'supplier', 'customer'] },
  
  // Inventory - All roles can view
  { path: '/inventory', icon: Package, label: 'Inventory', roles: ['admin', 'staff', 'supplier', 'customer'], children: [
    { path: '/inventory/Bed', label: 'Beds' },
    { path: '/inventory/Chair', label: 'Chairs' },
    { path: '/inventory/Sofa', label: 'Sofas' },
    { path: '/inventory/Table', label: 'Tables' },
    { path: '/inventory/Desk', label: 'Desks' },
  ]},
  
  // Purchase Orders - All roles (Customer can create PO)
  { path: '/purchases', icon: Box, label: 'Purchase Orders', roles: ['admin', 'staff', 'supplier', 'customer'] },
  
  // Shipments - All roles
  { path: '/shipments', icon: Ship, label: 'Shipments', roles: ['admin', 'staff', 'supplier', 'customer'] },
  
  // Payments - All roles
  { path: '/payments', icon: CreditCard, label: 'Payments', roles: ['admin', 'staff', 'supplier', 'customer'] },
  
  // Invoices - All roles
  { path: '/invoices', icon: Receipt, label: 'Invoices', roles: ['admin', 'staff', 'supplier', 'customer'] },
  
  // Chat - All roles
  { path: '/chat', icon: MessageCircle, label: 'Chat', roles: ['admin', 'staff', 'supplier', 'customer'] },
  
  // Notifications - All roles
  { path: '/notifications', icon: Bell, label: 'Notifications', roles: ['admin', 'staff', 'supplier', 'customer'] },
  
  // Feedback - All roles
  { path: '/feedback', icon: MessageSquare, label: 'Feedback', roles: ['admin', 'staff', 'supplier', 'customer'] },

  // Knowledge Base (RAG) - All roles can query; admin/staff manage
  { path: '/knowledge', icon: BookOpen, label: 'Knowledge Base', roles: ['admin', 'staff', 'supplier', 'customer'] },
  
  // My Orders - All roles
  { path: '/my-orders', icon: Package, label: 'My Orders', roles: ['admin', 'staff', 'supplier', 'customer'] },
  
  // Sales - Admin, Staff, Supplier only
  { path: '/sales', icon: ShoppingCart, label: 'Sales', roles: ['admin', 'staff', 'supplier'] },
  
  // Suppliers - Only Admin/Staff
  { path: '/suppliers', icon: Truck, label: 'Suppliers', roles: ['admin', 'staff'] },
  
  // Customers - Only Admin/Staff
  { path: '/customers', icon: UserCheck, label: 'Customers', roles: ['admin', 'staff'] },
  
  // Finance - Only Admin/Staff
  { path: '/finance', icon: BarChart3, label: 'Finance', roles: ['admin', 'staff'] },
  
  // Forecast - Only Admin/Staff
  { path: '/forecast', icon: TrendingUp, label: 'Demand Forecast', roles: ['admin', 'staff'] },
  
  // Reports - Only Admin/Staff
  { path: '/reports', icon: FileText, label: 'Reports', roles: ['admin', 'staff'] },
  
  // Users - Admin only
  { path: '/users', icon: Users, label: 'Users', roles: ['admin'] },
];

const roleColors = {
  admin: '#dc2626',
  staff: '#3b82f6',
  supplier: '#f59e0b',
  customer: '#10b981',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedItem, setExpandedItem] = useState('/inventory');
  const [unreadCount, setUnreadCount] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [pendingPayments, setPendingPayments] = useState(0);
  const [unreadChat, setUnreadChat] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const userName = user?.username || user?.full_name || 'User';
  const userEmail = user?.email || '';
  const userRole = user?.role || 'customer';
  const initial = userName ? userName[0]?.toUpperCase() : 'U';
  const roleColor = roleColors[userRole] || '#3b82f6';

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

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

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    logout();
    navigate('/login');
  };

  const canAccess = (item) => {
    if (!item.roles) return true;
    return item.roles.includes(user?.role);
  };

  return (
    <div style={s.root}>
      <aside style={{ ...s.sidebar, width: sidebarOpen ? 260 : 72 }}>
        <div style={s.logoArea}>
          <div style={s.logoIcon}><LayoutDashboard size={20} color="#fff" /></div>
          {sidebarOpen && (
            <div>
              <div style={s.logoText}>NepalInventory</div>
              <div style={s.logoSub}>Complete SAAS Platform</div>
            </div>
          )}
        </div>

        <nav style={s.nav}>
          {navItems.map(item => {
            if (!canAccess(item)) return null;
            const hasChildren = item.children?.length > 0;
            const isExpanded = expandedItem === item.path;

            return (
              <div key={item.path}>
                {hasChildren ? (
                  <button style={s.navBtn}
                    onClick={() => setExpandedItem(isExpanded ? null : item.path)}>
                    <item.icon size={20} style={s.navIcon} />
                    {sidebarOpen && (
                      <>
                        <span style={s.navLabel}>{item.label}</span>
                        <ChevronDown size={14} style={{
                          marginLeft: 'auto',
                          transform: isExpanded ? 'rotate(180deg)' : 'none',
                          transition: '0.2s'
                        }} />
                      </>
                    )}
                  </button>
                ) : (
                  <NavLink to={item.path} end={item.path === '/'}
                    style={({ isActive }) => ({
                      ...s.navLink,
                      background: isActive ? 'linear-gradient(90deg,rgba(59,130,246,0.18),rgba(139,92,246,0.1))' : 'transparent',
                      color: isActive ? '#60a5fa' : '#64748b',
                      borderLeft: isActive ? '2px solid #3b82f6' : '2px solid transparent',
                    })}>
                    <item.icon size={18} style={s.navIcon} />
                    {sidebarOpen && <span style={s.navLabel}>{item.label}</span>}
                    {item.path === '/notifications' && unreadCount > 0 && (
                      <span style={s.badge}>{unreadCount}</span>
                    )}
                    {item.path === '/payments' && pendingPayments > 0 && (
                      <span style={{ ...s.badge, background: '#f59e0b' }}>!</span>
                    )}
                    {item.path === '/chat' && unreadChat > 0 && (
                      <span style={{ ...s.badge, background: '#10b981' }}>{unreadChat}</span>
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
            <AlertTriangle size={16} color="#d97706" />
            <span style={{ fontSize: 12, color: '#92400e', fontWeight: 600 }}>{lowStockCount} Low Stock Items</span>
          </div>
        )}

        <div style={s.userArea}>
          <div style={s.userAvatar}>{initial}</div>
          {sidebarOpen && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={s.userName}>{userName}</div>
              <div style={s.userRole}>{userRole}</div>
            </div>
          )}
          <button onClick={handleLogout} style={s.logoutBtn} title="Logout">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div style={s.main}>
        <header style={s.topbar}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={s.menuBtn}>
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div style={s.topbarRight}>
            <NavLink to="/feedback" style={s.topbarLink} title="Feedback">
              <MessageSquare size={18} />
            </NavLink>
            <NavLink to="/chat" style={s.topbarLink} title="Chat">
              <MessageCircle size={18} />
              {unreadChat > 0 && (
                <span style={{ ...s.bellBadge, background: '#10b981' }}>{unreadChat}</span>
              )}
            </NavLink>
            <NavLink to="/payments" style={s.topbarLink} title="Payments">
              <CreditCard size={18} />
              {pendingPayments > 0 && (
                <span style={{ ...s.bellBadge, background: '#f59e0b' }}>!</span>
              )}
            </NavLink>
            <NavLink to="/notifications" style={s.bellBtn} title="Notifications">
              <Bell size={20} />
              {unreadCount > 0 && <span style={s.bellBadge}>{unreadCount}</span>}
            </NavLink>

            <div ref={dropdownRef} style={{ position: 'relative' }}>
              <div
                onClick={() => setDropdownOpen(prev => !prev)}
                style={s.topbarUserBox}
                title="Account"
              >
                <div style={s.topbarAvatar}>{initial}</div>
                <span style={s.topbarUser}>Welcome, {userName}</span>
                <ChevronDown
                  size={14}
                  color="#64748b"
                  style={{
                    transition: 'transform 0.2s',
                    transform: dropdownOpen ? 'rotate(180deg)' : 'none',
                  }}
                />
              </div>

              {dropdownOpen && (
                <div style={s.dropdown}>
                  <div style={s.dropdownHeader}>
                    <div style={{ ...s.dropdownAvatar, background: `linear-gradient(135deg, ${roleColor}, ${roleColor}aa)` }}>
                      {initial}
                    </div>
                    <div>
                      <div style={s.dropdownName}>{userName}</div>
                      {userEmail && <div style={s.dropdownEmail}>{userEmail}</div>}
                      <div style={{ ...s.dropdownRoleBadge, background: roleColor + '22', color: roleColor }}>
                        {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
                      </div>
                    </div>
                  </div>

                  <div style={s.dropdownDivider} />

                  <NavLink
                    to="/settings"
                    onClick={() => setDropdownOpen(false)}
                    style={s.dropdownItem}
                  >
                    <Settings size={15} color="#94a3b8" />
                    <span>Settings</span>
                  </NavLink>

                  <div style={s.dropdownDivider} />

                  <button onClick={handleLogout} style={s.dropdownLogout}>
                    <LogOut size={15} color="#ef4444" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main style={s.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

const s = {
  root: { display: 'flex', height: '100vh', background: '#f8fafc', color: '#0f172a', fontFamily: "'Inter', -apple-system, sans-serif", overflow: 'hidden' },
  sidebar: { background: '#ffffff', borderRight: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', transition: 'width 0.3s cubic-bezier(0.4,0,0.2,1)', flexShrink: 0, overflow: 'hidden' },
  logoArea: { display: 'flex', alignItems: 'center', gap: 12, padding: '20px 16px', borderBottom: '1px solid #e2e8f0' },
  logoIcon: { flexShrink: 0, background: '#2563eb', borderRadius: 4, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' },
  logoText: { fontSize: 14, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.3px' },
  logoSub: { fontSize: 9, color: '#2563eb', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: 1 },
  nav: { flex: 1, overflowY: 'auto', padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: 2, scrollbarWidth: 'none' },
  navBtn: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 6, border: 'none', background: 'transparent', color: '#64748b', cursor: 'pointer', width: '100%', textAlign: 'left', transition: 'color 0.15s, background 0.15s' },
  navLink: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 6, textDecoration: 'none', transition: 'all 0.15s', position: 'relative' },
  navIcon: { flexShrink: 0 },
  navLabel: { fontSize: 13, fontWeight: 600 },
  subNav: { paddingLeft: 40, display: 'flex', flexDirection: 'column', gap: 1, marginTop: 2 },
  subLink: { display: 'block', padding: '6px 12px', borderRadius: 4, textDecoration: 'none', fontSize: 12, transition: '0.15s', fontWeight: 500 },
  badge: { marginLeft: 'auto', background: '#dc2626', color: '#fff', borderRadius: 4, padding: '2px 6px', fontSize: 10, fontWeight: 700 },
  alertBox: { display: 'flex', alignItems: 'center', gap: 8, margin: '8px 12px', padding: '8px 12px', background: '#fffbeb', borderRadius: 4, border: '1px solid #fef3c7' },
  userArea: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderTop: '1px solid #e2e8f0', background: '#f8fafc' },
  userAvatar: { width: 30, height: 30, borderRadius: 4, background: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0, color: '#fff' },
  userName: { fontSize: 13, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  userRole: { fontSize: 10, color: '#64748b', textTransform: 'uppercase', marginTop: 1, fontWeight: 700 },
  logoutBtn: { background: 'transparent', border: 'none', color: '#475569', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center', borderRadius: 4, transition: 'color 0.15s' },
  main: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  topbar: { height: 58, background: '#ffffff', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', flexShrink: 0 },
  menuBtn: { background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: 6, display: 'flex', borderRadius: 8, transition: 'color 0.15s, background 0.15s' },
  topbarRight: { display: 'flex', alignItems: 'center', gap: 12 },
  topbarLink: { position: 'relative', color: '#64748b', display: 'flex', alignItems: 'center', padding: 6, borderRadius: 8, transition: 'color 0.15s, background 0.15s' },
  bellBtn: { position: 'relative', color: '#64748b', display: 'flex', alignItems: 'center', padding: 6, borderRadius: 8, transition: 'color 0.15s' },
  bellBadge: { position: 'absolute', top: -4, right: -4, background: '#ef4444', color: '#fff', borderRadius: 10, padding: '1px 5px', fontSize: 9, fontWeight: 700, border: '2px solid #ffffff' },
  topbarUserBox: { display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '5px 10px', borderRadius: 10, transition: 'background 0.15s', userSelect: 'none', border: '1px solid #e2e8f0' },
  topbarAvatar: { width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, color: '#fff', flexShrink: 0 },
  topbarUser: { fontSize: 13, color: '#334155', whiteSpace: 'nowrap', fontWeight: 600 },
  dropdown: { position: 'absolute', top: 'calc(100% + 10px)', right: 0, width: 250, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 14, boxShadow: '0 10px 40px rgba(0,0,0,0.08)', zIndex: 9999, overflow: 'hidden' },
  dropdownHeader: { display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' },
  dropdownAvatar: { width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 800, color: '#fff', flexShrink: 0, background: 'linear-gradient(135deg,#2563eb,#4f46e5)' },
  dropdownName: { fontSize: 14, fontWeight: 700, color: '#0f172a' },
  dropdownEmail: { fontSize: 11, color: '#64748b', marginTop: 2 },
  dropdownRoleBadge: { display: 'inline-block', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.4px' },
  dropdownDivider: { height: 1, background: '#e2e8f0' },
  dropdownItem: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', color: '#475569', textDecoration: 'none', fontSize: 13, cursor: 'pointer', transition: 'background 0.12s, color 0.12s', background: 'transparent', width: '100%', border: 'none', textAlign: 'left', fontWeight: 500 },
  dropdownLogout: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', color: '#dc2626', fontSize: 13, cursor: 'pointer', background: 'transparent', border: 'none', width: '100%', textAlign: 'left', transition: 'background 0.12s', fontWeight: 600 },
  content: { flex: 1, overflowY: 'auto', padding: 20, background: '#f8fafc' },
};