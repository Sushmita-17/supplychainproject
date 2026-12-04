import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import API from '../utils/api';

export default function ForgotPassword() {
  const navigate  = useNavigate();
  const [step, setStep]     = useState(1);
  const [email, setEmail]   = useState('');
  const [otp, setOtp]       = useState('');
  const [token, setToken]   = useState('');
  const [password, setPassword]   = useState('');
  const [password2, setPassword2] = useState('');
  const [loading, setLoading]     = useState(false);

  const sendOtp = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.post('/auth/forgot-password', { email });
      toast.success('OTP sent to your email!');
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send OTP');
    } finally { setLoading(false); }
  };

  const verifyOtp = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post('/auth/verify-otp', { email, otp });
      setToken(res.data.reset_token);
      toast.success('OTP verified!');
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid OTP');
    } finally { setLoading(false); }
  };

  const resetPassword = async e => {
    e.preventDefault();
    if (password !== password2) return toast.error('Passwords do not match');
    if (password.length < 6)    return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      await API.post('/auth/reset-password', { token, new_password: password });
      toast.success('Password reset successfully!');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Reset failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>key</div>
        <h1 style={s.title}>Forgot Password</h1>

        <div style={s.steps}>
          {['Email', 'OTP', 'New Password'].map((lbl, i) => (
            <div key={i} style={{ ...s.step, ...(step === i+1 ? s.stepActive : step > i+1 ? s.stepDone : {}) }}>
              {step > i+1 ? 'check' : i+1}
              <span style={s.stepLabel}>{lbl}</span>
            </div>
          ))}
        </div>

        {step === 1 && (
          <form onSubmit={sendOtp} style={s.form}>
            <p style={s.sub}>Enter your registered email address</p>
            <div style={s.field}>
              <label style={s.label}>Email</label>
              <input style={s.input} type="email" required placeholder="your@email.com"
                value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <button style={{ ...s.btn, opacity:loading?0.7:1 }} disabled={loading}>
              {loading ? 'Sending...' : 'Send OTP'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={verifyOtp} style={s.form}>
            <p style={s.sub}>Enter the 6-digit OTP sent to <b style={{color:'#60a5fa'}}>{email}</b></p>
            <div style={s.field}>
              <label style={s.label}>OTP Code</label>
              <input style={{ ...s.input, textAlign:'center', fontSize:24, letterSpacing:8 }}
                type="text" required placeholder="000000" maxLength={6}
                value={otp} onChange={e => setOtp(e.target.value)} />
            </div>
            <button style={{ ...s.btn, opacity:loading?0.7:1 }} disabled={loading}>
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
            <button type="button" style={s.resendBtn}
              onClick={() => { setStep(1); setOtp(''); }}>
              ← Change email / Resend
            </button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={resetPassword} style={s.form}>
            <p style={s.sub}>Enter your new password</p>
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
            <button style={{ ...s.btn, opacity:loading?0.7:1 }} disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}

        <p style={s.link}><Link to="/login" style={{color:'#60a5fa'}}>← Back to Login</Link></p>
      </div>
    </div>
  );
}

const s = {
  page:      { minHeight:'100vh', background:'#0f172a', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Inter,sans-serif' },
  card:      { background:'#1e293b', borderRadius:16, border:'1px solid #334155', padding:'40px 36px', width:'100%', maxWidth:420, textAlign:'center' },
  logo:      { fontSize:48, marginBottom:8 },
  title:     { fontSize:22, fontWeight:700, color:'#f1f5f9', margin:'0 0 20px' },
  steps:     { display:'flex', justifyContent:'center', alignItems:'center', gap:8, marginBottom:24 },
  step:      { width:32, height:32, borderRadius:'50%', background:'#334155', color:'#64748b', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, position:'relative' },
  stepActive:{ background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', color:'#fff' },
  stepDone:  { background:'#10b981', color:'#fff' },
  stepLabel: { position:'absolute', top:36, fontSize:10, color:'#64748b', whiteSpace:'nowrap' },
  sub:       { color:'#64748b', fontSize:13, margin:'0 0 20px', lineHeight:1.6 },
  form:      { display:'flex', flexDirection:'column', gap:16, textAlign:'left' },
  field:     { display:'flex', flexDirection:'column', gap:6 },
  label:     { fontSize:13, fontWeight:500, color:'#94a3b8' },
  input:     { padding:'10px 14px', borderRadius:8, border:'1px solid #334155', background:'#0f172a', color:'#f1f5f9', fontSize:14, outline:'none' },
  btn:       { padding:'11px', borderRadius:8, border:'none', background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', color:'#fff', fontSize:15, fontWeight:600, cursor:'pointer', marginTop:4 },
  resendBtn: { padding:'8px', borderRadius:8, border:'1px solid #334155', background:'transparent', color:'#64748b', fontSize:13, cursor:'pointer' },
  link:      { fontSize:13, color:'#64748b', marginTop:20 },
};

