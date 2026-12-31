import {
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  ChevronDown,
  ClipboardList,
  CreditCard,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BRAND } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

const ADMIN_NAV_GROUPS = [
  {
    label: 'Control Tower',
    items: [
      { path: '/admin/dashboard', icon: LayoutDashboard, label: 'Executive Overview', hint: 'Home & KPIs' },
    ],
  },
  {
    label: 'Trade Operations',
    items: [
      { path: '/inventory', icon: Package, label: 'Inventory & Godown', hint: 'SKUs & stock levels' },
      { path: '/sales', icon: ShoppingCart, label: 'Sales Orders', hint: 'Direct & dealer orders' },
      { path: '/purchases', icon: ClipboardList, label: 'Purchase Orders', hint: 'Supplier buying & GRN' },
      { path: '/customers', icon: UserCheck, label: 'Customers & Dealers', hint: 'Retail & wholesale' },
      { path: '/shipments', icon: Truck, label: 'Corridor Shipments', hint: 'Nepal route tracking' },
    ],
  },
  {
    label: 'Billing & Partners',
    items: [
      { path: '/invoices', icon: Receipt, label: 'Invoices', hint: 'Billing & receivables' },
      { path: '/payments', icon: CreditCard, label: 'Payments', hint: 'Collections & status' },
      { path: '/suppliers', icon: ShieldCheck, label: 'Suppliers', hint: 'Active supply directory' },
      { path: '/vendors', icon: Building2, label: 'Vendor Governance', hint: 'Approvals & risk' },
    ],
  },
  {
    label: 'Finance & Planning',
    items: [
      { path: '/finance', icon: BarChart3, label: 'Finance', hint: 'Revenue & margins' },
      { path: '/forecast', icon: TrendingUp, label: 'Demand Forecast', hint: 'Restock planning' },
      { path: '/reports', icon: FileBarChart2, label: 'Reports & Exports', hint: 'CSV, Excel & PDF' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { path: '/users', icon: Users, label: 'Team & Roles', hint: 'Access governance' },
      { path: '/settings', icon: Settings, label: 'Settings', hint: 'Account & workspace' },
    ],
  },
];

const STAFF_NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { path: '/staff/dashboard', icon: LayoutDashboard, label: 'Operations Desk', hint: 'Daily action queues' },
    ],
  },
  {
    label: 'Daily Operations',
    items: [
      { path: '/inventory', icon: Package, label: 'Inventory & Godown', hint: 'Stock checks & updates' },
      { path: '/sales', icon: ShoppingCart, label: 'Sales Orders', hint: 'Record & track orders' },
      { path: '/purchases', icon: ClipboardList, label: 'Purchase Orders', hint: 'POs & receiving' },
      { path: '/customers', icon: UserCheck, label: 'Customers & Dealers', hint: 'Buyer directory' },
      { path: '/shipments', icon: Truck, label: 'Corridor Shipments', hint: 'Dispatch & tracking' },
    ],
  },
  {
    label: 'Billing',
    items: [
      { path: '/invoices', icon: Receipt, label: 'Invoices', hint: 'Order billing' },
      { path: '/payments', icon: CreditCard, label: 'Payments', hint: 'Payment status' },
    ],
  },
];

const SUPPLIER_NAV_GROUPS = [
  {
    label: 'Supplier Portal',
    items: [
      { path: '/shipments', icon: Truck, label: 'Shipments', hint: 'Delivery tracking' },
      { path: '/purchases', icon: ClipboardList, label: 'Purchase Orders', hint: 'Assigned orders' },
      { path: '/suppliers', icon: ShieldCheck, label: 'My Profile', hint: 'Account details' },
      { path: '/settings', icon: Settings, label: 'Settings', hint: 'Preferences' },
    ],
  },
];

const CUSTOMER_NAV_GROUPS = [
  {
    label: 'Buyer Portal',
    items: [
      { path: '/purchases', icon: ClipboardList, label: 'My Orders', hint: 'Order history' },
      { path: '/shipments', icon: Truck, label: 'Track Shipments', hint: 'Delivery status' },
      { path: '/settings', icon: Settings, label: 'Settings', hint: 'Preferences' },
    ],
  },
];

const ROUTE_TITLES = {
  '/admin/dashboard': 'Executive Overview',
  '/staff/dashboard': 'Operations Desk',
  '/inventory': 'Inventory & Godown',
  '/sales': 'Sales Orders',
  '/purchases': 'Purchase Orders',
  '/customers': 'Customers & Dealers',
  '/shipments': 'Corridor Shipments',
  '/invoices': 'Invoices',
  '/payments': 'Payments',
  '/suppliers': 'Suppliers',
  '/vendors': 'Vendor Governance',
  '/finance': 'Finance',
  '/forecast': 'Demand Forecast',
  '/reports': 'Reports & Exports',
  '/users': 'Team & Roles',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
};

function resolvePageTitle(pathname) {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  if (pathname.startsWith('/inventory/')) return 'Inventory & Godown';
  return 'Workspace';
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [pendingPayments, setPendingPayments] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const dropdownRef = useRef(null);
  const cmdInputRef = useRef(null);

  const userRole = (user?.role || 'staff').toLowerCase();
  const isAdmin = userRole === 'admin';
  const isStaff = userRole === 'staff';
  const userName = user?.full_name || user?.username || 'User';
  const userEmail = user?.email || '';
  const initial = userName[0]?.toUpperCase() || 'U';

  const navGroups = isAdmin
    ? ADMIN_NAV_GROUPS
    : isStaff
      ? STAFF_NAV_GROUPS
      : userRole === 'supplier'
        ? SUPPLIER_NAV_GROUPS
        : CUSTOMER_NAV_GROUPS;

  const flatCommands = useMemo(() => {
    const items = navGroups.flatMap((g) => g.items.map((it) => ({ ...it, group: g.label })));
    items.push({ path: '/notifications', icon: Bell, label: 'Notifications', hint: 'Alerts & updates', group: 'System' });
    if (isStaff) {
      items.push({ path: '/settings', icon: Settings, label: 'Settings', hint: 'Account & password', group: 'System' });
    }
    return items;
  }, [navGroups, isStaff]);

  const filteredCommands = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return flatCommands;
    return flatCommands.filter(
      (c) => c.label.toLowerCase().includes(q) || (c.hint || '').toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    );
  }, [cmdQuery, flatCommands]);

  const roleDisplay = isAdmin ? 'Owner / Admin' : isStaff ? 'Operations Staff' : userRole;
  const pageTitle = resolvePageTitle(location.pathname);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (cmdOpen) {
      setCmdQuery('');
      setTimeout(() => cmdInputRef.current?.focus(), 20);
    }
  }, [cmdOpen]);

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
    let active = true;
    const fetchCounters = () => {
      API.get('/notifications')
        .then((r) => {
          if (!active) return;
          const items = r.data.items || r.data || [];
          setUnreadCount(Array.isArray(items) ? items.filter((n) => !n.is_read).length : 0);
        })
        .catch(() => {});

      if (isAdmin || isStaff) {
        API.get('/inventory/stats')
          .then((r) => {
            if (!active) return;
            setLowStockCount(Number(r.data?.stats?.low_stock_count ?? r.data?.low_stock ?? 0));
          })
          .catch(() => {});

        API.get('/payments/stats')
          .then((r) => {
            if (!active) return;
            setPendingPayments(Number(r.data?.pending_amount || 0) > 0);
          })
          .catch(() => {});
      }
    };

    fetchCounters();
    const interval = setInterval(fetchCounters, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [isAdmin, isStaff]);

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    logout();
    navigate('/login');
  };

  const sidebarWidth = sidebarOpen ? 242 : 62;

  return (
    <div style={s.root}>
      {/* Sidebar */}
      <aside style={{ ...s.sidebar, width: sidebarWidth }}>
        <div
          style={{
            ...s.brandArea,
            justifyContent: sidebarOpen ? 'flex-start' : 'center',
            padding: sidebarOpen ? '0 14px' : '0 8px',
          }}
        >
          <div style={s.logoMark}>{BRAND.shortName}</div>
          {sidebarOpen && (
            <div style={{ minWidth: 0, lineHeight: 1.15 }}>
              <div style={s.brandName}>{BRAND.name}</div>
              <div style={s.brandSub}>Trade Network</div>
            </div>
          )}
        </div>

        {sidebarOpen && (
          <div style={s.accessStrip}>
            <span style={s.accessText}>{isAdmin ? 'Owner · Full Access' : isStaff ? 'Staff · Limited' : roleDisplay}</span>
            <span
              style={{
                ...s.accessPill,
                background: isAdmin ? '#edf5fa' : '#f1f5f9',
                color: isAdmin ? '#0f5a8a' : '#435364',
              }}
            >
              {isAdmin ? 'ADMIN' : isStaff ? 'STAFF' : userRole.toUpperCase()}
            </span>
          </div>
        )}

        <nav style={s.nav}>
          {navGroups.map((group) => (
            <div key={group.label} style={{ marginBottom: sidebarOpen ? 12 : 6 }}>
              {sidebarOpen && <div style={s.groupLabel}>{group.label}</div>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      title={!sidebarOpen ? item.label : undefined}
                      style={({ isActive }) => ({
                        ...s.navLink,
                        justifyContent: sidebarOpen ? 'flex-start' : 'center',
                        padding: sidebarOpen ? '7px 14px' : '8px 0',
                        background: isActive ? '#edf5fa' : 'transparent',
                        color: isActive ? '#0f5a8a' : '#314152',
                        borderLeft: `3px solid ${isActive ? '#0f5a8a' : 'transparent'}`,
                        fontWeight: isActive ? 600 : 400,
                      })}
                    >
                      <Icon size={16} style={{ flexShrink: 0, opacity: 0.9 }} />
                      {sidebarOpen && (
                        <>
                          <span style={s.navLabel}>{item.label}</span>
                          {item.path === '/payments' && pendingPayments && (
                            <span style={s.pendingDot} title="Pending payments" />
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {isStaff && (
          <div style={s.staffBottom}>
            {lowStockCount > 0 && sidebarOpen && (
              <NavLink to="/inventory?low_stock=true" style={s.lowStockBox}>
                <AlertTriangle size={13} color="#b45309" />
                <span>{lowStockCount} low stock</span>
              </NavLink>
            )}
            <NavLink
              to="/settings"
              title={!sidebarOpen ? 'Settings' : undefined}
              style={({ isActive }) => ({
                ...s.navLink,
                justifyContent: sidebarOpen ? 'flex-start' : 'center',
                padding: sidebarOpen ? '7px 14px' : '8px 0',
                background: isActive ? '#edf5fa' : 'transparent',
                color: isActive ? '#0f5a8a' : '#314152',
                borderLeft: `3px solid ${isActive ? '#0f5a8a' : 'transparent'}`,
                fontWeight: isActive ? 600 : 400,
              })}
            >
              <Settings size={16} style={{ flexShrink: 0 }} />
              {sidebarOpen && <span style={s.navLabel}>Settings</span>}
            </NavLink>
          </div>
        )}

        <div style={{ ...s.userFooter, justifyContent: sidebarOpen ? 'flex-start' : 'center' }}>
          <div style={s.userAvatar}>{initial}</div>
          {sidebarOpen && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={s.userName}>{userName}</div>
              <div style={s.userRole}>{roleDisplay}</div>
            </div>
          )}
          {sidebarOpen && (
            <button type="button" onClick={handleLogout} style={s.logoutIcon} title="Sign Out">
              <LogOut size={15} />
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div style={s.main}>
        <header style={s.topbar}>
          <div style={s.topbarLeft}>
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              style={s.iconBtn}
              title={sidebarOpen ? 'Collapse navigation' : 'Expand navigation'}
            >
              <Menu size={18} />
            </button>
            <div style={s.breadcrumb}>
              <span style={{ color: 'rgba(255,255,255,0.58)' }}>{BRAND.name}</span>
              <span style={{ color: 'rgba(255,255,255,0.32)', margin: '0 6px' }}>/</span>
              <span style={{ color: '#ffffff', fontWeight: 600 }}>{pageTitle}</span>
            </div>
          </div>

          <div style={s.topbarRight}>
            <button type="button" onClick={() => setCmdOpen(true)} style={s.cmdTrigger} title="Quick jump (Ctrl+K)">
              <Search size={13} color="rgba(255,255,255,0.68)" />
              <span style={{ color: 'rgba(255,255,255,0.72)' }}>Jump to module...</span>
              <kbd style={s.kbd}>Ctrl K</kbd>
            </button>

            {isAdmin && lowStockCount > 0 && (
              <NavLink to="/inventory?low_stock=true" style={s.stockChip}>
                <AlertTriangle size={12} />
                <span>{lowStockCount} low stock</span>
              </NavLink>
            )}

            <NavLink to="/notifications" style={s.iconBtn} title="Notifications">
              <Bell size={17} />
              {unreadCount > 0 && <span style={s.bellBadge}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
            </NavLink>

            <div style={s.sep} />

            <div ref={dropdownRef} style={{ position: 'relative' }}>
              <button type="button" onClick={() => setDropdownOpen((p) => !p)} style={s.accountBtn}>
                <div style={s.accountAvatar}>{initial}</div>
                <span style={s.accountName}>{userName}</span>
                <ChevronDown size={13} color="rgba(255,255,255,0.72)" />
              </button>

              {dropdownOpen && (
                <div style={s.dropdown}>
                  <div style={s.dropdownHead}>
                    <div style={s.ddName}>{userName}</div>
                    {userEmail && <div style={s.ddEmail}>{userEmail}</div>}
                    <div style={s.ddRole}>{roleDisplay}</div>
                  </div>
                  <div style={s.ddLine} />
                  <NavLink to="/settings" onClick={() => setDropdownOpen(false)} style={s.ddItem}>
                    <Settings size={14} color="#667788" />
                    <span>Settings</span>
                  </NavLink>
                  <NavLink to="/notifications" onClick={() => setDropdownOpen(false)} style={s.ddItem}>
                    <Bell size={14} color="#667788" />
                    <span>Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}</span>
                  </NavLink>
                  <div style={s.ddLine} />
                  <button type="button" onClick={handleLogout} style={s.ddLogout}>
                    <LogOut size={14} color="#b42318" />
                    <span>Sign Out</span>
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

      {/* Ctrl+K Quick Navigation Palette */}
      {cmdOpen && (
        <div style={s.cmdOverlay} onClick={() => setCmdOpen(false)}>
          <div style={s.cmdModal} onClick={(e) => e.stopPropagation()}>
            <div style={s.cmdSearchRow}>
              <Search size={16} color="#667788" />
              <input
                ref={cmdInputRef}
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to a module or page..."
                style={s.cmdInput}
              />
              <button type="button" onClick={() => setCmdOpen(false)} style={s.cmdClose}>
                <X size={15} />
              </button>
            </div>
            <div style={s.cmdList}>
              {filteredCommands.map((cmd) => {
                const Icon = cmd.icon;
                return (
                  <button
                    key={cmd.path}
                    type="button"
                    style={s.cmdItem}
                    onClick={() => {
                      navigate(cmd.path);
                      setCmdOpen(false);
                    }}
                  >
                    <Icon size={15} color="#0f5a8a" />
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#10202e' }}>{cmd.label}</div>
                      <div style={{ fontSize: 11, color: '#667788' }}>{cmd.hint}</div>
                    </div>
                    <span style={s.cmdGroup}>{cmd.group}</span>
                  </button>
                );
              })}
              {filteredCommands.length === 0 && (
                <div style={{ padding: 24, textAlign: 'center', fontSize: 12, color: '#667788' }}>
                  No matching modules for "{cmdQuery}"
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  root: { display: 'flex', height: '100vh', background: '#f3f5f7', color: '#162330', overflow: 'hidden' },
  sidebar: { background: '#ffffff', borderRight: '1px solid #d8dee6', display: 'flex', flexDirection: 'column', transition: 'width 0.16s ease', flexShrink: 0, overflow: 'hidden' },
  brandArea: { height: 48, background: '#10202e', borderBottom: '1px solid #1d3245', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 },
  logoMark: { width: 36, height: 24, borderRadius: 3, background: '#0f5a8a', border: '1px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', flexShrink: 0 },
  brandName: { fontSize: 13, fontWeight: 700, color: '#f8fafc', whiteSpace: 'nowrap' },
  brandSub: { fontSize: 9.5, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: '0.05em' },
  accessStrip: { padding: '8px 14px', borderBottom: '1px solid #e9edf2', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafb' },
  accessText: { fontSize: 10.5, fontWeight: 600, color: '#516172' },
  accessPill: { fontSize: 9, fontWeight: 700, padding: '2px 5px', borderRadius: 2, letterSpacing: '0.05em' },
  nav: { flex: 1, overflowY: 'auto', padding: '10px 0', scrollbarWidth: 'thin' },
  groupLabel: { fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#667788', padding: '3px 14px 5px' },
  navLink: { display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', fontSize: 13, lineHeight: 1.3, whiteSpace: 'nowrap' },
  navLabel: { overflow: 'hidden', textOverflow: 'ellipsis' },
  pendingDot: { marginLeft: 'auto', width: 7, height: 7, borderRadius: '50%', background: '#b45309' },
  staffBottom: { borderTop: '1px solid #e9edf2', padding: '6px 0' },
  lowStockBox: { display: 'flex', alignItems: 'center', gap: 6, margin: '2px 12px 6px', padding: '6px 10px', borderRadius: 3, background: '#fff5e8', border: '1px solid #f2d3a7', color: '#9c4a00', fontSize: 11.5, fontWeight: 600 },
  userFooter: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#f8fafb', borderTop: '1px solid #e9edf2', flexShrink: 0 },
  userAvatar: { width: 28, height: 28, borderRadius: 3, background: '#10202e', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 },
  userName: { fontSize: 12, fontWeight: 600, color: '#10202e', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  userRole: { fontSize: 10, color: '#667788' },
  logoutIcon: { background: 'transparent', border: 'none', color: '#667788', padding: 4, display: 'flex', borderRadius: 3 },
  main: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 },
  topbar: { height: 48, background: '#10202e', borderBottom: '1px solid #1d3245', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 18px', flexShrink: 0, gap: 12 },
  topbarLeft: { display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 },
  breadcrumb: { fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  topbarRight: { display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 },
  cmdTrigger: { display: 'flex', alignItems: 'center', gap: 8, height: 30, padding: '0 8px 0 10px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 3, fontSize: 12, color: '#ffffff' },
  kbd: { fontSize: 10, padding: '1px 5px', borderRadius: 2, background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.8)', fontFamily: 'ui-monospace, monospace' },
  stockChip: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: '#fde68a', background: 'rgba(180,83,9,0.28)', border: '1px solid rgba(251,191,36,0.35)', borderRadius: 3, padding: '3px 8px', whiteSpace: 'nowrap' },
  iconBtn: { position: 'relative', color: 'rgba(255,255,255,0.88)', background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 3 },
  bellBadge: { position: 'absolute', top: 2, right: 1, background: '#b42318', color: '#fff', borderRadius: 8, padding: '0 4px', minWidth: 15, height: 15, lineHeight: '15px', textAlign: 'center', fontSize: 9, fontWeight: 700 },
  sep: { width: 1, height: 20, background: 'rgba(255,255,255,0.18)' },
  accountBtn: { display: 'flex', alignItems: 'center', gap: 7, background: 'transparent', border: '1px solid rgba(255,255,255,0.18)', borderRadius: 3, padding: '4px 9px 4px 5px' },
  accountAvatar: { width: 22, height: 22, borderRadius: 2, background: '#0f5a8a', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10.5, fontWeight: 700 },
  accountName: { fontSize: 12, fontWeight: 500, color: '#ffffff', whiteSpace: 'nowrap' },
  dropdown: { position: 'absolute', top: 'calc(100% + 6px)', right: 0, width: 224, background: '#ffffff', border: '1px solid #d8dee6', borderRadius: 4, boxShadow: '0 8px 24px rgba(16,32,46,0.16)', zIndex: 9999, overflow: 'hidden' },
  dropdownHead: { padding: '12px 14px', background: '#f8fafb' },
  ddName: { fontSize: 13, fontWeight: 700, color: '#10202e' },
  ddEmail: { fontSize: 11, color: '#667788', marginTop: 2, wordBreak: 'break-all' },
  ddRole: { fontSize: 10, fontWeight: 700, color: '#0f5a8a', marginTop: 6, textTransform: 'uppercase', letterSpacing: '0.04em' },
  ddLine: { height: 1, background: '#e9edf2' },
  ddItem: { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', color: '#314152', fontSize: 13 },
  ddLogout: { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', color: '#b42318', fontSize: 13, fontWeight: 600, background: 'transparent', border: 'none', width: '100%', textAlign: 'left' },
  content: { flex: 1, overflowY: 'auto', background: '#f3f5f7' },
  cmdOverlay: { position: 'fixed', inset: 0, background: 'rgba(16,32,46,0.45)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '11vh', zIndex: 10000 },
  cmdModal: { width: '100%', maxWidth: 520, margin: '0 16px', background: '#ffffff', border: '1px solid #c4cdd6', borderRadius: 5, boxShadow: '0 16px 40px rgba(16,32,46,0.22)', overflow: 'hidden' },
  cmdSearchRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderBottom: '1px solid #e9edf2' },
  cmdInput: { flex: 1, border: 'none', outline: 'none', fontSize: 14, color: '#10202e', background: 'transparent' },
  cmdClose: { background: 'transparent', border: 'none', color: '#667788', display: 'flex', padding: 4 },
  cmdList: { maxHeight: 340, overflowY: 'auto', padding: 6 },
  cmdItem: { width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px', border: 'none', background: 'transparent', borderRadius: 3 },
  cmdGroup: { fontSize: 10, fontWeight: 600, color: '#667788', background: '#f3f5f7', padding: '2px 7px', borderRadius: 2 },
};
