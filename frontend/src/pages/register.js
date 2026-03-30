import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import API from '../utils/api';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username:'', email:'', password:'', full_name:'', role:'customer' });
  const [loading, setLoading] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.post('/auth/register', form);
      toast.success('Account created! Please login.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>⛓</div>
        <h1 style={s.title}>Create Account</h1>
        <p style={s.sub}>Supply Chain Optimizer</p>
        <form onSubmit={submit} style={s.form}>
          {[['full_name','Full Name'],['username','Username'],['email','Email'],['password','Password']].map(([k, lbl]) => (
            <div key={k} style={s.field}>
              <label style={s.label}>{lbl}</label>
              <input style={s.input} type={k==='password'?'password':'text'}
                required={k!=='full_name'}
                value={form[k]} onChange={e => setForm({...form,[k]:e.target.value})} placeholder={lbl} />
            </div>
          ))}
          <div style={s.field}>
            <label style={s.label}>Role</label>
            <select style={s.input} value={form.role} onChange={e => setForm({...form, role:e.target.value})}>
              <option value="customer">Customer</option>
              <option value="staff">Staff</option>
              <option value="supplier">Supplier</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button style={{ ...s.btn, opacity:loading?0.7:1 }} disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
        <p style={s.link}>Have an account? <Link to="/login" style={{color:'#60a5fa'}}>Sign in</Link></p>
      </div>
    </div>
  );
}

const s = {
  page:{minHeight:'100vh',background:'#0f172a',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'Inter,sans-serif'},
  card:{background:'#1e293b',borderRadius:16,border:'1px solid #334155',padding:'40px 36px',width:'100%',maxWidth:400,textAlign:'center'},
  logo:{fontSize:48,marginBottom:8},
  title:{fontSize:22,fontWeight:700,color:'#f1f5f9',margin:'0 0 4px'},
  sub:{color:'#64748b',fontSize:14,margin:'0 0 28px'},
  form:{display:'flex',flexDirection:'column',gap:16,textAlign:'left'},
  field:{display:'flex',flexDirection:'column',gap:6},
  label:{fontSize:13,fontWeight:500,color:'#94a3b8'},
  input:{padding:'10px 14px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:14,outline:'none'},
  btn:{padding:'11px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',fontSize:15,fontWeight:600,cursor:'pointer',marginTop:4},
  link:{fontSize:13,color:'#64748b',marginTop:16},
};