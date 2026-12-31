import { AlertCircle, ArrowLeft, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import API from '../utils/api';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState('');
  const [valid, setValid] = useState(true);

  useEffect(() => {
    const t = searchParams.get('token');
    if (!t) {
      setValid(false);
      return;
    }
    setToken(t);
  }, [searchParams]);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== password2) return toast.error('Passwords do not match.');
    if (password.length < 6) return toast.error('Password must be at least 6 characters.');
    setLoading(true);
    try {
      await API.post('/auth/reset-password', { token, new_password: password });
      toast.success('Password reset successfully.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!valid) {
    return (
      <AuthShell>
        <div style={s.invalidBox}>
          <div style={s.errIcon}><AlertCircle size={22} color="#b42318" /></div>
          <h1 style={s.title}>Invalid or Expired Link</h1>
          <p style={s.subtitle}>This password reset link is no longer valid. Request a new code to continue.</p>
          <Link to="/forgot-password" className="scm-btn-primary" style={{ marginTop: 14, width: '100%', padding: '10px 14px' }}>
            Request New Link
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div style={s.header}>
        <div style={s.iconWrap}><Lock size={18} color="#0f5a8a" /></div>
        <div>
          <h1 style={s.title}>Set New Password</h1>
          <p style={s.subtitle}>Choose a strong password for your account</p>
        </div>
      </div>

      <form onSubmit={submit} style={s.form}>
        <div style={s.field}>
          <label style={s.label}>New Password</label>
          <input
            className="scm-input"
            type="password"
            required
            placeholder="Minimum 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div style={s.field}>
          <label style={s.label}>Confirm Password</label>
          <input
            className="scm-input"
            type="password"
            required
            placeholder="Repeat new password"
            value={password2}
            onChange={(e) => setPassword2(e.target.value)}
          />
        </div>
        {password && password2 && password !== password2 && (
          <div style={s.mismatch}>Passwords do not match.</div>
        )}
        <button type="submit" className="scm-btn-primary" style={{ width: '100%', padding: '10px 14px', fontSize: 13 }} disabled={loading}>
          {loading ? 'Updating...' : 'Reset Password'}
        </button>
      </form>

      <div style={s.backRow}>
        <Link to="/login" style={s.backLink}>
          <ArrowLeft size={13} />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </AuthShell>
  );
}

const s = {
  header: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18, paddingBottom: 14, borderBottom: '1px solid #e9edf2' },
  iconWrap: { width: 38, height: 38, borderRadius: 4, background: '#edf5fa', border: '1px solid #c9e0ef', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  errIcon: { width: 44, height: 44, borderRadius: '50%', background: '#fef2f1', border: '1px solid #f0b8b5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' },
  invalidBox: { textAlign: 'center', padding: '10px 0' },
  title: { fontSize: 18, fontWeight: 700, color: '#10202e', margin: 0 },
  subtitle: { fontSize: 12, color: '#667788', marginTop: 4, lineHeight: 1.5 },
  form: { display: 'flex', flexDirection: 'column', gap: 13 },
  field: { display: 'flex', flexDirection: 'column', gap: 5 },
  label: { fontSize: 12, fontWeight: 600, color: '#2c3d4e' },
  mismatch: { fontSize: 11.5, color: '#b42318', fontWeight: 500 },
  backRow: { marginTop: 18, textAlign: 'center' },
  backLink: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#0f5a8a' },
};
