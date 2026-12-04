import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import API from '../utils/api';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [password, setPassword]   = useState('');
  const [password2, setPassword2] = useState('');
  const [loading, setLoading]     = useState(false);
  const [token, setToken]         = useState('');
  const [valid, setValid]         = useState(true);

  useEffect(() => {
    const t = searchParams.get('token');
    if (!t) { setValid(false); return; }
    setToken(t);
  }, [searchParams]);

  const submit = async e => {
    e.preventDefault();
    if (password !== password2) return toast.error('Passwords do not match');
    if (password.length < 6)    return toast.error('Password reset failed. Please try again.');
    setLoading(true);
    try {
      await API.post('/auth/reset-password', { token, new_password: password });
      toast.success('Password reset successfully!');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Reset failed');
    } finally { setLoading(false); }
  };

  if (!valid) return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>❌</div>
        <h1 style={s.title}>Invalid Link</h1>
        <p style={s.sub}>This reset link is invalid or has expired.</p>
        <Link to="/forgot-password" style={s.btn2}>Request New Link</Link>
      </div>
    </div>
  );

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>🔐</div>
        <h1 style={s.title}>Reset Password</h1>
        <p style={s.sub}>Enter your new password below</p>
        <form onSubmit={submit} style={s.form}>
          <div style={s.field}>
            <label style={s.label}>New Password</label>
            <input style={s.input} type="password" required placeholder="••••••••"
              value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <div style={s.field}>
            <label style={s.label}>Confirm Password</label>
            <input style={s.input} type="password" required placeholder="••••••••"
              value={password2} onChange={e => setPassword2(e.target.value)} />
          </div>
          {password && password2 && password !== password2 && (
            <p style={{ color:'#ef4444', fontSize:12, margin:0 }}>Passwords do not match</p>
          )}
          <button style={{ ...s.btn, opacity:loading?0.7:1 }} disabled={loading}>
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
        <p style={s.link}><Link to="/login" style={{ color:'#60a5fa' }}>← Back to Login</Link></p>
      </div>
    </div>
  );
}

const s = {
  page:  { minHeight:'100vh', background:'#0f172a', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Inter,sans-serif' },
  card:  { background:'#1e293b', borderRadius:16, border:'1px solid #334155', padding:'40px 36px', width:'100%', maxWidth:400, textAlign:'center' },
  logo:  { fontSize:48, marginBottom:8 },
  title: { fontSize:22, fontWeight:700, color:'#f1f5f9', margin:'0 0 4px' },
  sub:   { color:'#64748b', fontSize:14, margin:'0 0 28px' },
  form:  { display:'flex', flexDirection:'column', gap:16, textAlign:'left' },
  field: { display:'flex', flexDirection:'column', gap:6 },
  label: { fontSize:13, fontWeight:500, color:'#94a3b8' },
  input: { padding:'10px 14px', borderRadius:8, border:'1px solid #334155', background:'#0f172a', color:'#f1f5f9', fontSize:14, outline:'none' },
  btn:   { padding:'11px', borderRadius:8, border:'none', background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', color:'#fff', fontSize:15, fontWeight:600, cursor:'pointer', marginTop:4 },
  btn2:  { display:'inline-block', marginTop:16, padding:'11px 24px', borderRadius:8, background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', color:'#fff', fontSize:14, fontWeight:600, textDecoration:'none' },
  link:  { fontSize:13, color:'#64748b', marginTop:20 },
};