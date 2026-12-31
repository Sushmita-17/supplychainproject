import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const errorTimeoutRef = useRef(null);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = null;
    }
    try {
      const data = await login(form);
      const role = (data?.user?.role || '').toLowerCase();
      const target =
        data?.redirect ||
        (role === 'admin'
          ? '/admin/dashboard'
          : role === 'staff'
            ? '/staff/dashboard'
            : role === 'supplier'
              ? '/shipments'
              : '/purchases');
      toast.success('Signed in');
      navigate(target, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || 'Invalid username or password';
      setErrorMsg(msg);
      toast.error(msg);
      errorTimeoutRef.current = setTimeout(() => {
        setErrorMsg('');
        errorTimeoutRef.current = null;
      }, 4500);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = null;
    }
    setErrorMsg('');
  };

  return (
    <AuthShell>
      <div style={s.header}>
        <h1 style={s.title}>Sign in to your workspace</h1>
        <p style={s.subtitle}>Access your company supply chain console or operations desk</p>
      </div>

      {errorMsg && (
        <div style={s.errorBox} role="alert">
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={submit} style={s.form}>
        <div style={s.field}>
          <label htmlFor="login-username" style={s.label}>Username or Email</label>
          <input
            id="login-username"
            className="scm-input"
            value={form.username}
            placeholder="name@company.com"
            onChange={handleChange('username')}
            autoComplete="username"
            required
          />
        </div>

        <div style={s.field}>
          <div style={s.labelRow}>
            <label htmlFor="login-password" style={s.label}>Password</label>
            <Link to="/forgot-password" style={s.link}>Forgot password?</Link>
          </div>
          <div style={{ position: 'relative' }}>
            <input
              id="login-password"
              className="scm-input"
              style={{ paddingRight: 38 }}
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              placeholder="Enter password"
              onChange={handleChange('password')}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              style={s.eyeBtn}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        <button
          id="login-submit"
          type="submit"
          className="scm-btn-primary"
          style={{ width: '100%', padding: '10px 14px', fontSize: 13, marginTop: 4, opacity: loading ? 0.72 : 1 }}
          disabled={loading}
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <div style={s.dividerRow}>
        <span style={s.dividerLine} />
        <span style={s.dividerText}>Demo Accounts</span>
        <span style={s.dividerLine} />
      </div>

      <div style={s.demoGrid}>
        <button
          type="button"
          style={s.demoBtn}
          onClick={() => setForm({ username: 'demo_admin', password: 'Admin@123' })}
        >
          <div style={s.demoRole}>Owner / Admin</div>
          <div style={s.demoMeta}>Full access &amp; governance</div>
          <div style={s.demoUser}>demo_admin</div>
        </button>
        <button
          type="button"
          style={s.demoBtn}
          onClick={() => setForm({ username: 'demo_staff', password: 'Staff@123' })}
        >
          <div style={s.demoRole}>Operations Staff</div>
          <div style={s.demoMeta}>Limited daily execution</div>
          <div style={s.demoUser}>demo_staff</div>
        </button>
      </div>

      <p style={s.footer}>
        New trade partner or team member?{' '}
        <Link to="/register" style={s.linkStrong}>Create an account</Link>
      </p>
    </AuthShell>
  );
}

const s = {
  header: {
    marginBottom: 20,
    paddingBottom: 14,
    borderBottom: '1px solid #e9edf2',
  },
  title: {
    fontSize: 19,
    fontWeight: 700,
    color: '#10202e',
    margin: 0,
    letterSpacing: '-0.01em',
  },
  subtitle: {
    fontSize: 12,
    color: '#667788',
    marginTop: 4,
  },
  errorBox: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: '#fef2f1',
    border: '1px solid #f0b8b5',
    color: '#9a1b12',
    padding: '9px 12px',
    borderRadius: 3,
    fontSize: 12,
    fontWeight: 500,
    marginBottom: 16,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 5,
  },
  labelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
    color: '#2c3d4e',
  },
  eyeBtn: {
    position: 'absolute',
    right: 8,
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'transparent',
    border: 'none',
    color: '#667788',
    display: 'flex',
    alignItems: 'center',
    padding: 4,
  },
  link: {
    fontSize: 11,
    color: '#0f5a8a',
    fontWeight: 500,
  },
  linkStrong: {
    color: '#0f5a8a',
    fontWeight: 600,
  },
  dividerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    margin: '20px 0 12px',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    background: '#e5eaef',
  },
  dividerText: {
    fontSize: 10,
    fontWeight: 700,
    color: '#667788',
    textTransform: 'uppercase',
    letterSpacing: '0.07em',
    whiteSpace: 'nowrap',
  },
  demoGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 8,
  },
  demoBtn: {
    background: '#f8fafb',
    border: '1px solid #d8dee6',
    borderRadius: 3,
    padding: '9px 10px',
    textAlign: 'left',
  },
  demoRole: {
    fontSize: 12,
    fontWeight: 700,
    color: '#0f5a8a',
  },
  demoMeta: {
    fontSize: 10.5,
    color: '#516172',
    marginTop: 2,
  },
  demoUser: {
    fontSize: 10.5,
    color: '#162330',
    marginTop: 4,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  footer: {
    fontSize: 12,
    color: '#516172',
    textAlign: 'center',
    marginTop: 18,
  },
};
