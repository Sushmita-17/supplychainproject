import { ArrowLeft, Check, KeyRound } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import API from '../utils/api';

const STEPS = ['Email', 'Verify OTP', 'New Password'];

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [loading, setLoading] = useState(false);

  const sendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.post('/auth/forgot-password', { email });
      toast.success('Verification code sent to your email.');
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post('/auth/verify-otp', { email, otp });
      setToken(res.data.reset_token);
      toast.success('Code verified.');
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    if (password !== password2) return toast.error('Passwords do not match.');
    if (password.length < 6) return toast.error('Password must be at least 6 characters.');
    setLoading(true);
    try {
      await API.post('/auth/reset-password', { token, new_password: password });
      toast.success('Password updated. Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div style={s.header}>
        <div style={s.iconWrap}><KeyRound size={18} color="#0f5a8a" /></div>
        <div>
          <h1 style={s.title}>Password Recovery</h1>
          <p style={s.subtitle}>Verify your account to set a new password</p>
        </div>
      </div>

      <div style={s.stepsRow}>
        {STEPS.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <div key={label} style={s.stepItem}>
              <div
                style={{
                  ...s.stepCircle,
                  background: done ? '#0f766e' : active ? '#0f5a8a' : '#e9edf2',
                  color: done || active ? '#ffffff' : '#667788',
                }}
              >
                {done ? <Check size={12} /> : num}
              </div>
              <span style={{ fontSize: 11, fontWeight: active ? 700 : 500, color: active ? '#10202e' : '#667788' }}>
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {step === 1 && (
        <form onSubmit={sendOtp} style={s.form}>
          <div style={s.field}>
            <label style={s.label}>Registered Email Address</label>
            <input
              className="scm-input"
              type="email"
              required
              placeholder="name@company.com.np"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="scm-btn-primary" style={s.fullBtn} disabled={loading}>
            {loading ? 'Sending code...' : 'Send Verification Code'}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={verifyOtp} style={s.form}>
          <p style={s.info}>Enter the 6-digit code sent to <strong>{email}</strong></p>
          <div style={s.field}>
            <label style={s.label}>Verification Code (OTP)</label>
            <input
              className="scm-input mono"
              style={{ textAlign: 'center', fontSize: 20, letterSpacing: '0.35em', fontWeight: 700 }}
              type="text"
              required
              placeholder="000000"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
          </div>
          <button type="submit" className="scm-btn-primary" style={s.fullBtn} disabled={loading}>
            {loading ? 'Verifying...' : 'Verify Code'}
          </button>
          <button
            type="button"
            className="scm-btn-secondary"
            style={s.fullBtn}
            onClick={() => { setStep(1); setOtp(''); }}
          >
            Change email or resend
          </button>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={resetPassword} style={s.form}>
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
            <label style={s.label}>Confirm New Password</label>
            <input
              className="scm-input"
              type="password"
              required
              placeholder="Repeat new password"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
            />
          </div>
          <button type="submit" className="scm-btn-primary" style={s.fullBtn} disabled={loading}>
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}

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
  title: { fontSize: 18, fontWeight: 700, color: '#10202e', margin: 0 },
  subtitle: { fontSize: 12, color: '#667788', marginTop: 2 },
  stepsRow: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 20, padding: '10px 12px', background: '#f8fafb', border: '1px solid #e9edf2', borderRadius: 3 },
  stepItem: { display: 'flex', alignItems: 'center', gap: 6 },
  stepCircle: { width: 22, height: 22, borderRadius: '50%', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  form: { display: 'flex', flexDirection: 'column', gap: 13 },
  field: { display: 'flex', flexDirection: 'column', gap: 5 },
  label: { fontSize: 12, fontWeight: 600, color: '#2c3d4e' },
  info: { fontSize: 12, color: '#435364', margin: 0 },
  fullBtn: { width: '100%', padding: '10px 14px', fontSize: 13 },
  backRow: { marginTop: 18, textAlign: 'center' },
  backLink: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#0f5a8a' },
};
