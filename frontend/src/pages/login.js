import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Factory, Package, Map, BarChart3, LayoutDashboard } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [focused, setFocused] = useState('');
  const errorTimeoutRef = useRef(null);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = null;
    }
    try {
      await login(form);
      toast.success('Welcome back!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || 'Invalid credentials';
      setErrorMsg(msg);
      toast.error(msg);
      errorTimeoutRef.current = setTimeout(() => {
        setErrorMsg('');
        errorTimeoutRef.current = null;
      }, 4000);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value });
    if (errorTimeoutRef.current) { clearTimeout(errorTimeoutRef.current); errorTimeoutRef.current = null; }
    setErrorMsg('');
  };

  const features = [
    { icon: <Factory size={22} color="#2563eb" />, title: 'Supplier Network', desc: 'Manage hundreds of vendors in one platform' },
    { icon: <Package size={22} color="#2563eb" />, title: 'Inventory Control', desc: 'Real-time stock levels with smart alerts' },
    { icon: <Map size={22} color="#2563eb" />, title: 'Live Shipment Map', desc: 'Track deliveries across Nepal interactively' },
    { icon: <BarChart3 size={22} color="#2563eb" />, title: 'ERP Analytics', desc: 'Forecasts, reports, and financial insights' },
  ];

  return (
    <div style={s.page}>
      {/* Ambient glow blobs */}
      <div style={s.blob1} />
      <div style={s.blob2} />

      <div style={s.card}>
        <div style={s.rightPanel}>
          <div style={s.formBox}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24, justifyContent: 'center' }}>
              <LayoutDashboard size={28} color="#2563eb" />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.3px', lineHeight: 1.2 }}>SupplyChain OS</div>
                <div style={{ fontSize: 9, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Enterprise Resource Platform</div>
              </div>
            </div>
            
            <div style={s.formHeader}>
              <h1 style={{ ...s.formTitle, textAlign: 'center' }}>Sign In</h1>
              <p style={{ ...s.formSub, textAlign: 'center' }}>Access your enterprise dashboard</p>
            </div>

            {errorMsg && (
              <div style={s.errorBox}>
                <span style={{ fontSize: 16 }}>⚠</span> {errorMsg}
              </div>
            )}

            <form onSubmit={submit} style={s.form}>
              <div style={s.field}>
                <label style={s.label}>Username or Email</label>
                <div style={{ position: 'relative' }}>
                  <span style={s.inputIcon}>
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#64748b" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </span>
                  <input
                    id="login-username"
                    style={{ ...s.input, borderColor: focused === 'username' ? '#3b82f6' : '#334155', paddingLeft: 40 }}
                    value={form.username}
                    placeholder="Enter your username"
                    onChange={handleChange('username')}
                    onFocus={() => setFocused('username')}
                    onBlur={() => setFocused('')}
                    autoComplete="off"
                    required
                  />
                </div>
              </div>

              <div style={s.field}>
                <label style={s.label}>Password</label>
                <div style={{ position: 'relative' }}>
                  <span style={s.inputIcon}>
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#64748b" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path strokeLinecap="round" d="M7 11V7a5 5 0 0110 0v4" />
                    </svg>
                  </span>
                  <input
                    id="login-password"
                    style={{ ...s.input, borderColor: focused === 'password' ? '#3b82f6' : '#334155', paddingLeft: 40, paddingRight: 44 }}
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    placeholder="Enter your password"
                    onChange={handleChange('password')}
                    onFocus={() => setFocused('password')}
                    onBlur={() => setFocused('')}
                    autoComplete="new-password"
                    required
                  />
                  <span onClick={() => setShowPassword(!showPassword)} style={s.eyeIcon}>
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="#64748b" viewBox="0 0 24 24">
                        <path d="M12 5c-7 0-10 7-10 7s3 7 10 7 10-7 10-7-3-7-10-7zm0 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"/>
                        <circle cx="12" cy="12" r="2.5"/>
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="#64748b" viewBox="0 0 24 24">
                        <path d="M2 2l20 20-1.5 1.5-3.2-3.2C15.5 21.1 13.8 22 12 22c-7 0-10-7-10-7a17.6 17.6 0 0 1 5.1-5.8L.5 3.5 2 2zm10 6a4 4 0 0 1 4 4c0 .7-.2 1.4-.5 2L9.9 8.5c.6-.3 1.3-.5 2.1-.5zm8 4s-1.3 3-4 5.2l-2-2A5 5 0 0 0 12 7c-1.2 0-2.3.4-3.2 1.1l-2-2C8.7 4.9 10.3 4 12 4c7 0 10 7 10 7z"/>
                      </svg>
                    )}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Link to="/forgot-password" style={s.forgotLink}>Forgot password?</Link>
              </div>

              <button
                id="login-submit"
                style={{ ...s.btn, opacity: loading ? 0.75 : 1, transform: loading ? 'none' : undefined }}
                disabled={loading}
              >
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                    <span style={s.spinner} /> Signing in...
                  </span>
                ) : 'Sign In →'}
              </button>
            </form>

            <div style={s.divider}>
              <span style={s.dividerLine} />
              <span style={s.dividerText}>Quick Access</span>
              <span style={s.dividerLine} />
            </div>

            <div style={s.hintBox}>
              <div style={s.hintTitle}>Demo Credentials</div>
              <div style={s.hintGrid}>
                {[['Admin', 'demo_admin', 'Admin@123'],['Staff', 'demo_staff', 'Staff@123']].map(([role, u, p]) => (
                  <button
                    key={role}
                    style={s.hintBtn}
                    onClick={() => setForm({ username: u, password: p })}
                    type="button"
                  >
                    <div style={s.hintRole}>{role}</div>
                    <div style={s.hintCred}>{u} / {p}</div>
                  </button>
                ))}
              </div>
            </div>

            <p style={s.registerLine}>
              New to SupplyChain OS?{' '}
              <Link to="/register" style={s.registerLink}>Create an account →</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const s = {
  page: {
    minHeight: '100vh',
    background: '#f8fafc',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Inter', -apple-system, sans-serif",
    padding: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  blob1: {
    position: 'fixed', top: '-20%', left: '-10%',
    width: 600, height: 600, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(59,130,246,0.13) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  blob2: {
    position: 'fixed', bottom: '-20%', right: '-10%',
    width: 600, height: 600, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(139,92,246,0.11) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  card: {
    display: 'flex', flexDirection: 'column',
    width: '100%', maxWidth: 460,
    borderRadius: 8,
    border: '1px solid #e2e8f0',
    background: '#ffffff',
    overflow: 'hidden',
    boxShadow: '0 10px 40px rgba(0,0,0,0.05)',
    position: 'relative', zIndex: 1,
  },
  leftPanel: {
    flex: 1.1,
    background: 'linear-gradient(140deg, #f1f5f9 0%, #e2e8f0 50%, #f8fafc 100%)',
    padding: '48px 40px',
    display: 'flex', flexDirection: 'column', gap: 32,
    borderRight: '1px solid #e2e8f0',
    position: 'relative', overflow: 'hidden',
  },
  brandRow: { display: 'flex', alignItems: 'center', gap: 14 },
  brandIcon: { fontSize: 36, lineHeight: 1 },
  brandName: { fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.3px' },
  brandTagline: { fontSize: 11, color: '#2563eb', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', marginTop: 2 },
  heroText: {},
  heroHeading: { fontSize: 32, fontWeight: 800, color: '#0f172a', lineHeight: 1.25, letterSpacing: '-0.5px' },
  heroAccent: { background: 'linear-gradient(90deg, #2563eb, #7c3aed)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  heroSub: { fontSize: 14, color: '#475569', marginTop: 12, lineHeight: 1.7 },
  featureList: { display: 'flex', flexDirection: 'column', gap: 18 },
  featureItem: { display: 'flex', alignItems: 'flex-start', gap: 14 },
  featureIcon: { fontSize: 22, flexShrink: 0, marginTop: 1 },
  featureTitle: { fontSize: 13, fontWeight: 700, color: '#1e293b' },
  featureDesc: { fontSize: 12, color: '#475569', marginTop: 2 },
  statsRow: { display: 'flex', gap: 24, paddingTop: 16, borderTop: '1px solid #cbd5e1' },
  stat: { textAlign: 'center' },
  statVal: { fontSize: 16, fontWeight: 800, color: '#2563eb' },
  statLbl: { fontSize: 11, color: '#475569', marginTop: 3 },
  rightPanel: {
    flex: 1,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: '48px 40px',
  },
  formBox: { width: '100%', maxWidth: 380 },
  formHeader: { marginBottom: 28 },
  formTitle: { fontSize: 26, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.3px' },
  formSub: { fontSize: 13, color: '#64748b', marginTop: 6 },
  errorBox: {
    display: 'flex', alignItems: 'center', gap: 10,
    background: '#fee2e2', border: '1px solid #f87171',
    color: '#b91c1c', padding: '12px 14px', borderRadius: 10,
    fontSize: 13, fontWeight: 500, marginBottom: 20,
  },
  form: { display: 'flex', flexDirection: 'column', gap: 18 },
  field: { display: 'flex', flexDirection: 'column', gap: 7 },
  label: { fontSize: 12, fontWeight: 600, color: '#475569', letterSpacing: '0.3px', textTransform: 'uppercase' },
  inputIcon: {
    position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)',
    display: 'flex', alignItems: 'center', pointerEvents: 'none',
  },
  input: {
    padding: '11px 14px', borderRadius: 6,
    border: '1.5px solid #cbd5e1',
    background: '#ffffff', color: '#0f172a',
    fontSize: 14, outline: 'none', width: '100%',
    boxSizing: 'border-box', transition: 'border-color 0.2s',
  },
  eyeIcon: {
    position: 'absolute', right: 13, top: '50%', transform: 'translateY(-50%)',
    cursor: 'pointer', display: 'flex', alignItems: 'center',
  },
  forgotLink: { fontSize: 12, color: '#2563eb', textDecoration: 'none', fontWeight: 500 },
  btn: {
    padding: '13px', borderRadius: 6, border: 'none',
    background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
    color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer',
    transition: 'opacity 0.2s, transform 0.1s',
    boxShadow: '0 4px 15px rgba(37,99,235,0.25)',
  },
  spinner: {
    width: 16, height: 16, borderRadius: '50%', display: 'inline-block',
    border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff',
    animation: 'spin 0.7s linear infinite',
  },
  divider: { display: 'flex', alignItems: 'center', gap: 10, margin: '24px 0 16px' },
  dividerLine: { flex: 1, height: 1, background: '#e2e8f0' },
  dividerText: { fontSize: 11, color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '0.5px' },
  hintBox: { background: '#f8fafc', borderRadius: 6, padding: 16, border: '1px solid #e2e8f0' },
  hintTitle: { fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 },
  hintGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 },
  hintBtn: {
    background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: 6,
    padding: '10px 12px', cursor: 'pointer', textAlign: 'left', transition: 'border-color 0.15s',
  },
  hintRole: { fontSize: 11, fontWeight: 700, color: '#2563eb' },
  hintCred: { fontSize: 10, color: '#64748b', marginTop: 3, fontFamily: 'monospace' },
  registerLine: { fontSize: 13, color: '#64748b', textAlign: 'center', marginTop: 20 },
  registerLink: { color: '#2563eb', fontWeight: 600, textDecoration: 'none' },
};