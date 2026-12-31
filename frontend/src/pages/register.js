import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import API from '../utils/api';

// Public registration only allows business buyer, supplier, or staff onboarding.
// Admin accounts must be granted by an existing administrator.
const ACCOUNT_TYPES = [
  { value: 'customer', label: 'Buyer / Distributor' },
  { value: 'supplier', label: 'Supplier / Vendor' },
  { value: 'staff', label: 'Team Staff' },
];

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    username: '',
    email: '',
    password: '',
    role: 'customer',
    customer_type: 'wholesaler',
    company_name: '',
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await API.post('/auth/register', form);
      toast.success('Account created. You can now sign in.');
      navigate('/login');
    } catch (err) {
      const msg = err.response?.data?.error || 'Could not create account.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const needsCompany =
    form.role === 'supplier' ||
    (form.role === 'customer' && (form.customer_type === 'wholesaler' || form.customer_type === 'retailer'));

  return (
    <AuthShell>
      <div style={s.header}>
        <h1 style={s.title}>Create Account</h1>
        <p style={s.subtitle}>Join the Nepal Trade &amp; Supply Chain Network</p>
      </div>

      {errorMsg && (
        <div style={s.errorBox} role="alert">
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={submit} style={s.form}>
        {/* Account Type Selector */}
        <div style={s.field}>
          <span style={s.label}>Account Type</span>
          <div style={s.typeGrid}>
            {ACCOUNT_TYPES.map((opt) => {
              const active = form.role === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, role: opt.value }))}
                  style={{
                    ...s.typeBtn,
                    background: active ? '#edf5fa' : '#f8fafb',
                    borderColor: active ? '#0f5a8a' : '#d8dee6',
                    color: active ? '#0f5a8a' : '#435364',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={s.row2}>
          <div style={s.field}>
            <label style={s.label}>Full Name</label>
            <input
              className="scm-input"
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Suman Shrestha"
            />
          </div>
          <div style={s.field}>
            <label style={s.label}>Username</label>
            <input
              className="scm-input"
              type="text"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="suman_trade"
            />
          </div>
        </div>

        <div style={s.field}>
          <label style={s.label}>Work Email</label>
          <input
            className="scm-input"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="name@company.com.np"
          />
        </div>

        {form.role === 'customer' && (
          <div style={s.field}>
            <label style={s.label}>Business Category</label>
            <select
              className="scm-input"
              value={form.customer_type}
              onChange={(e) => setForm({ ...form, customer_type: e.target.value })}
            >
              <option value="wholesaler">Wholesaler / Distributor (B2B)</option>
              <option value="retailer">Retail Store / Dealer (B2B)</option>
              <option value="public">Individual Buyer (D2C)</option>
            </select>
          </div>
        )}

        {needsCompany && (
          <div style={s.field}>
            <label style={s.label}>Company / Firm Name</label>
            <input
              className="scm-input"
              type="text"
              required
              value={form.company_name}
              onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              placeholder="e.g. Himalayan Traders Pvt. Ltd."
            />
          </div>
        )}

        <div style={s.row2}>
          <div style={s.field}>
            <label style={s.label}>Password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="scm-input"
                style={{ paddingRight: 34 }}
                type={showPassword ? 'text' : 'password'}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 chars"
              />
              <button type="button" onClick={() => setShowPassword((v) => !v)} style={s.eyeBtn}>
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>
          <div style={s.field}>
            <label style={s.label}>Confirm Password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="scm-input"
                style={{ paddingRight: 34 }}
                type={showConfirm ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
              />
              <button type="button" onClick={() => setShowConfirm((v) => !v)} style={s.eyeBtn}>
                {showConfirm ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="scm-btn-primary"
          style={{ width: '100%', padding: '10px 14px', fontSize: 13, marginTop: 4, opacity: loading ? 0.72 : 1 }}
          disabled={loading}
        >
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p style={s.note}>
        Administrator privileges are assigned internally by your organization owner.
      </p>

      <p style={s.footer}>
        Already registered? <Link to="/login" style={s.link}>Sign in</Link>
      </p>
    </AuthShell>
  );
}

const s = {
  header: {
    marginBottom: 18,
    paddingBottom: 12,
    borderBottom: '1px solid #e9edf2',
  },
  title: { fontSize: 19, fontWeight: 700, color: '#10202e', margin: 0 },
  subtitle: { fontSize: 12, color: '#667788', marginTop: 3 },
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
    marginBottom: 14,
  },
  form: { display: 'flex', flexDirection: 'column', gap: 12 },
  row2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
  field: { display: 'flex', flexDirection: 'column', gap: 5 },
  label: { fontSize: 11.5, fontWeight: 600, color: '#2c3d4e' },
  typeGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 },
  typeBtn: {
    padding: '8px 6px',
    fontSize: 11,
    borderRadius: 3,
    border: '1px solid #d8dee6',
    textAlign: 'center',
    lineHeight: 1.25,
  },
  eyeBtn: {
    position: 'absolute',
    right: 6,
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'transparent',
    border: 'none',
    color: '#667788',
    display: 'flex',
    padding: 4,
  },
  note: {
    fontSize: 11,
    color: '#667788',
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 1.45,
  },
  footer: { fontSize: 12, color: '#516172', textAlign: 'center', marginTop: 10 },
  link: { color: '#0f5a8a', fontWeight: 600 },
};
