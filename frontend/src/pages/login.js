import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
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
      const res = await login(form);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || 'Invalid username or password';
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

  const handleUsernameChange = (e) => {
    setForm({ ...form, username: e.target.value });
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = null;
    }
    setErrorMsg('');
  };

  const handlePasswordChange = (e) => {
    setForm({ ...form, password: e.target.value });
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = null;
    }
    setErrorMsg('');
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>⛓</div>
        <h1 style={s.title}>Supply Chain Optimizer</h1>
        <p style={s.sub}>Sign in to your account</p>

        <form onSubmit={submit} style={s.form}>

          {errorMsg && (
            <div style={s.errorBox}>
              ⚠️ {errorMsg}
            </div>
          )}

          <div style={s.field}>
            <label style={s.label}>Username or Email</label>
            <input
              style={s.input}
              value={form.username}
              placeholder="admin"
              onChange={handleUsernameChange}
              autoComplete="off"
              required
            />
          </div>

          <div style={s.field}>
            <label style={s.label}>Password</label>
            <div style={{ position: 'relative' }}>
              <input
                style={{ ...s.input, paddingRight: 40 }}
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                placeholder="••••••••"
                onChange={handlePasswordChange}
                autoComplete="new-password"
                required
              />
              <span
                onClick={() => setShowPassword(!showPassword)}
                style={s.eyeIcon}
              >
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="#94a3b8" viewBox="0 0 24 24">
                    <path d="M12 5c-7 0-10 7-10 7s3 7 10 7 10-7 10-7-3-7-10-7zm0 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"/>
                    <circle cx="12" cy="12" r="2.5"/>
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="#94a3b8" viewBox="0 0 24 24">
                    <path d="M2 2l20 20-1.5 1.5-3.2-3.2C15.5 21.1 13.8 22 12 22c-7 0-10-7-10-7a17.6 17.6 0 0 1 5.1-5.8L.5 3.5 2 2zm10 6a4 4 0 0 1 4 4c0 .7-.2 1.4-.5 2L9.9 8.5c.6-.3 1.3-.5 2.1-.5zm8 4s-1.3 3-4 5.2l-2-2A5 5 0 0 0 12 7c-1.2 0-2.3.4-3.2 1.1l-2-2C8.7 4.9 10.3 4 12 4c7 0 10 7 10 7z"/>
                  </svg>
                )}
              </span>
            </div>
          </div>

          <div style={{ textAlign: 'right', marginTop: -8 }}>
            <Link to="/forgot-password" style={{ fontSize: 12, color: '#60a5fa' }}>
              Forgot password?
            </Link>
          </div>

          <button style={{ ...s.btn, opacity: loading ? 0.7 : 1 }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p style={s.hint}>Default: admin / Admin@123</p>
        <p style={s.link}>
          No account? <Link to="/register" style={{ color: '#60a5fa' }}>Register</Link>
        </p>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter,sans-serif' },
  card: { background: '#1e293b', borderRadius: 16, border: '1px solid #334155', padding: '40px 36px', width: '100%', maxWidth: 400, textAlign: 'center' },
  logo: { fontSize: 48, marginBottom: 8 },
  title: { fontSize: 22, fontWeight: 700, color: '#f1f5f9', margin: '0 0 4px' },
  sub: { color: '#64748b', fontSize: 14, margin: '0 0 28px' },
  form: { display: 'flex', flexDirection: 'column', gap: 16, textAlign: 'left' },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 500, color: '#94a3b8' },
  input: { padding: '10px 14px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 14, outline: 'none' },
  btn: { padding: '11px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', color: '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer', marginTop: 4 },
  hint: { fontSize: 12, color: '#475569', marginTop: 20 },
  link: { fontSize: 13, color: '#64748b', marginTop: 8 },
  errorBox: { background: '#dc2626', color: '#ffffff', padding: '12px', borderRadius: '8px', fontSize: '14px', textAlign: 'center', marginBottom: '16px', border: '1px solid #b91c1c', fontWeight: 'bold' },
  eyeIcon: { position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }
};