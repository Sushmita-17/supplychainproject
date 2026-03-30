import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import Chat from './pages/Chat';
import Customers from './pages/Customers';
import Dashboard from './pages/dashboard';
import Feedback from './pages/Feedback';
import Finance from './pages/Finance';
import Forecast from './pages/Forecast';
import ForgotPassword from './pages/ForgotPassword';
import Inventory from './pages/Inventory';
import Invoices from './pages/Invoice';
import Login from './pages/login';
import Notifications from './pages/Notifications';
import Payments from './pages/Payment';
import Purchases from './pages/Purchases';
import Register from './pages/register';
import Reports from './pages/Reports';
import ResetPassword from './pages/ResetPassword';
import Sales from './pages/Sales';
import Settings from './pages/Settings';
import Shipments from './pages/Shipments';
import Suppliers from './pages/Suppliers';
import Users from './pages/Users';

const ROLE_ACCESS = {
  dashboard:   ['admin', 'staff', 'supplier'],
  inventory:   ['admin', 'staff', 'supplier', 'customer'],
  sales:       ['admin', 'staff', 'customer'],
  purchases:   ['admin', 'staff', 'supplier'],
  suppliers:   ['admin', 'staff'],
  customers:   ['admin', 'staff'],
  orders:      ['admin', 'staff', 'supplier', 'customer'],
  shipments:   ['admin', 'staff', 'supplier', 'customer'],
  payments:    ['admin', 'staff', 'supplier', 'customer'],
  invoices:    ['admin', 'staff', 'supplier', 'customer'],
  finance:     ['admin', 'staff'],
  forecast:    ['admin', 'staff'],
  reports:     ['admin', 'staff'],
  notifications: ['admin', 'staff', 'supplier', 'customer'],
  chat:        ['admin', 'staff', 'supplier', 'customer'],
  feedback:    ['admin', 'staff', 'supplier', 'customer'],
  settings:    ['admin', 'staff', 'supplier', 'customer'],
  users:       ['admin'],
};

function PrivateRoute({ children, page }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={styles.loader}>
      <div style={styles.spinner}/>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (page && !ROLE_ACCESS[page]?.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

const styles = {
  loader:  { display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'#0f172a' },
  spinner: { width:48, height:48, border:'4px solid #334155', borderTopColor:'#3b82f6', borderRadius:'50%', animation:'spin 0.8s linear infinite' }
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1e293b',
              color: '#f1f5f9',
              border: '1px solid #334155'
            }
          }}
        />
        <Routes>
          <Route path="/login"           element={<Login />} />
          <Route path="/register"        element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password"  element={<ResetPassword />} />
          <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route index                      element={<PrivateRoute page="dashboard"><Dashboard /></PrivateRoute>} />
            <Route path="inventory"           element={<PrivateRoute page="inventory"><Inventory /></PrivateRoute>} />
            <Route path="inventory/:category" element={<PrivateRoute page="inventory"><Inventory /></PrivateRoute>} />
            <Route path="sales"               element={<PrivateRoute page="sales"><Sales /></PrivateRoute>} />
            <Route path="purchases"           element={<PrivateRoute page="purchases"><Purchases /></PrivateRoute>} />
            <Route path="suppliers"           element={<PrivateRoute page="suppliers"><Suppliers /></PrivateRoute>} />
            <Route path="customers"           element={<PrivateRoute page="customers"><Customers /></PrivateRoute>} />
            <Route path="finance"             element={<PrivateRoute page="finance"><Finance /></PrivateRoute>} />
            <Route path="forecast"            element={<PrivateRoute page="forecast"><Forecast /></PrivateRoute>} />
            <Route path="shipments"           element={<PrivateRoute page="shipments"><Shipments /></PrivateRoute>} />
            <Route path="payments"            element={<PrivateRoute page="payments"><Payments /></PrivateRoute>} />
            <Route path="invoices"            element={<PrivateRoute page="invoices"><Invoices /></PrivateRoute>} />
            <Route path="chat"                element={<PrivateRoute page="chat"><Chat /></PrivateRoute>} />
            <Route path="notifications"       element={<PrivateRoute page="notifications"><Notifications /></PrivateRoute>} />
            <Route path="reports"             element={<PrivateRoute page="reports"><Reports /></PrivateRoute>} />
            <Route path="settings"            element={<PrivateRoute page="settings"><Settings /></PrivateRoute>} />
            <Route path="feedback"            element={<PrivateRoute page="feedback"><Feedback /></PrivateRoute>} />
            <Route path="users"               element={<PrivateRoute page="users"><Users /></PrivateRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}