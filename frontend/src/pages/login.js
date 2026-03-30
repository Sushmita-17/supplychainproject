import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await login(form);
      toast.success('Welcome back!');
      const redirect = res?.redirect || '/dashboard';
      navigate(redirect);
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed';
      toast.error(msg);
    } finally { setLoading(false); }
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>⛓</div>
        <h1 style={s.title}>Supply Chain Optimizer</h1>
        <p style={s.sub}>Sign in to your account</p>
        <form onSubmit={submit} style={s.form}>
          <div style={s.field}>
            <label style={s.label}>Username or Email</label>
            <input style={s.input} value={form.username} placeholder="admin"
              onChange={e => setForm({ ...form, username: e.target.value })} required />
          </div>
          <div style={s.field}>
            <label style={s.label}>Password</label>
            <input style={s.input} type="password" value={form.password} placeholder="••••••••"
              onChange={e => setForm({ ...form, password: e.target.value })} required />
          </div>
          <div style={{ textAlign:'right', marginTop:-8 }}>
            <Link to="/forgot-password" style={{ fontSize:12, color:'#60a5fa' }}>Forgot password?</Link>
          </div>
          <button style={{ ...s.btn, opacity: loading ? 0.7 : 1 }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p style={s.hint}>Default: admin / Admin@123</p>
        <p style={s.link}>No account? <Link to="/register" style={{ color:'#60a5fa' }}>Register</Link></p>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight:'100vh', background:'#0f172a', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Inter,sans-serif' },
  card: { background:'#1e293b', borderRadius:16, border:'1px solid #334155', padding:'40px 36px', width:'100%', maxWidth:400, textAlign:'center' },
  logo: { fontSize:48, marginBottom:8 },
  title: { fontSize:22, fontWeight:700, color:'#f1f5f9', margin:'0 0 4px' },
  sub: { color:'#64748b', fontSize:14, margin:'0 0 28px' },
  form: { display:'flex', flexDirection:'column', gap:16, textAlign:'left' },
  field: { display:'flex', flexDirection:'column', gap:6 },
  label: { fontSize:13, fontWeight:500, color:'#94a3b8' },
  input: { padding:'10px 14px', borderRadius:8, border:'1px solid #334155', background:'#0f172a', color:'#f1f5f9', fontSize:14, outline:'none' },
  btn: { padding:'11px', borderRadius:8, border:'none', background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', color:'#fff', fontSize:15, fontWeight:600, cursor:'pointer', marginTop:4 },
  hint: { fontSize:12, color:'#475569', marginTop:20 },
  link: { fontSize:13, color:'#64748b', marginTop:8 },
};