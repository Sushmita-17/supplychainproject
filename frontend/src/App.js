import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import AdminDashboard from './pages/AdminDashboard';
import Customers from './pages/Customers';
import Finance from './pages/Finance';
import Forecast from './pages/Forecast';
import ForgotPassword from './pages/ForgotPassword';
import Inventory from './pages/Inventory';
import Invoices from './pages/Invoice';
import Login from './pages/login';
import Notifications from './pages/Notifications';
import Payments from './pages/Payments';
import Purchases from './pages/Purchases';
import Register from './pages/register';
import Reports from './pages/Reports';
import ResetPassword from './pages/ResetPassword';
import Sales from './pages/Sales';
import Settings from './pages/Settings';
import Shipments from './pages/Shipments';
import StaffDashboard from './pages/StaffDashboard';
import Suppliers from './pages/Suppliers';
import Users from './pages/Users';
import Vendors from './pages/Vendors';

const ROLE_HOME = {
  admin: '/admin/dashboard',
  staff: '/staff/dashboard',
  supplier: '/shipments',
  customer: '/purchases',
};

// Founder / Admin has full access to every module.
// Staff has limited access focused strictly on daily D2C operations.
const ROLE_ACCESS = {
  // Admin-only (owner governance, partners, finance, analytics, team)
  'admin-dashboard': ['admin'],
  vendors: ['admin'],
  suppliers: ['admin', 'supplier'],
  finance: ['admin'],
  forecast: ['admin'],
  reports: ['admin'],
  users: ['admin'],

  // Staff home
  'staff-dashboard': ['staff'],

  // Operations (Admin has full access; Staff has limited daily access)
  inventory: ['admin', 'staff'],
  sales: ['admin', 'staff'],
  customers: ['admin', 'staff'],
  invoices: ['admin', 'staff'],
  payments: ['admin', 'staff'],
  purchases: ['admin', 'staff', 'supplier', 'customer'],
  shipments: ['admin', 'staff', 'supplier', 'customer'],

  // Account & alerts
  notifications: ['admin', 'staff', 'supplier', 'customer'],
  settings: ['admin', 'staff', 'supplier', 'customer'],
};

function LoadingScreen() {
  return (
    <div style={styles.loader}>
      <div style={styles.spinner} />
    </div>
  );
}

function getRoleHome(role) {
  return ROLE_HOME[(role || '').toLowerCase()] || '/login';
}

function RoleHomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleHome(user.role)} replace />;
}

function PrivateRoute({ children, page }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (page && !ROLE_ACCESS[page]?.includes((user.role || '').toLowerCase())) {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }
  return children;
}

const styles = {
  loader: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#f6f7f9' },
  spinner: { width: 32, height: 32, border: '3px solid #d9dfe5', borderTopColor: '#0a6ed1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' },
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#ffffff',
              color: '#1f2937',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              fontSize: '13px',
            },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route path="/" element={<RoleHomeRedirect />} />
          <Route path="/dashboard" element={<RoleHomeRedirect />} />

          <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
            {/* Dashboards */}
            <Route path="admin/dashboard" element={<PrivateRoute page="admin-dashboard"><AdminDashboard /></PrivateRoute>} />
            <Route path="staff/dashboard" element={<PrivateRoute page="staff-dashboard"><StaffDashboard /></PrivateRoute>} />

            {/* Operations (Admin: full access, Staff: limited daily access) */}
            <Route path="inventory" element={<PrivateRoute page="inventory"><Inventory /></PrivateRoute>} />
            <Route path="inventory/:category" element={<PrivateRoute page="inventory"><Inventory /></PrivateRoute>} />
            <Route path="sales" element={<PrivateRoute page="sales"><Sales /></PrivateRoute>} />
            <Route path="purchases" element={<PrivateRoute page="purchases"><Purchases /></PrivateRoute>} />
            <Route path="customers" element={<PrivateRoute page="customers"><Customers /></PrivateRoute>} />
            <Route path="shipments" element={<PrivateRoute page="shipments"><Shipments /></PrivateRoute>} />
            <Route path="invoices" element={<PrivateRoute page="invoices"><Invoices /></PrivateRoute>} />
            <Route path="payments" element={<PrivateRoute page="payments"><Payments /></PrivateRoute>} />

            {/* Owner / Admin-Only Management */}
            <Route path="suppliers" element={<PrivateRoute page="suppliers"><Suppliers /></PrivateRoute>} />
            <Route path="vendors" element={<PrivateRoute page="vendors"><Vendors /></PrivateRoute>} />
            <Route path="finance" element={<PrivateRoute page="finance"><Finance /></PrivateRoute>} />
            <Route path="forecast" element={<PrivateRoute page="forecast"><Forecast /></PrivateRoute>} />
            <Route path="reports" element={<PrivateRoute page="reports"><Reports /></PrivateRoute>} />
            <Route path="users" element={<PrivateRoute page="users"><Users /></PrivateRoute>} />

            {/* Account & Alerts */}
            <Route path="notifications" element={<PrivateRoute page="notifications"><Notifications /></PrivateRoute>} />
            <Route path="settings" element={<PrivateRoute page="settings"><Settings /></PrivateRoute>} />
          </Route>

          <Route path="*" element={<RoleHomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
