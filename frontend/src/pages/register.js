import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import API from '../utils/api';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username:'', email:'', password:'', full_name:'', role:'customer' });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const submit = async e => {
    e.preventDefault();
    setErrorMsg('');
    
    if (form.password !== confirmPassword) {
      const msg = "Passwords do not match";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }
    
    setLoading(true);
    try {
      await API.post('/auth/register', form);
      toast.success('Account created! Please login.');
      navigate('/login');
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed';
      setErrorMsg(msg);
      toast.error(msg);
    } finally { setLoading(false); }
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logo}>⛓</div>
        <h1 style={s.title}>Create Account</h1>
        <p style={s.sub}>Supply Chain Optimizer</p>

        <form onSubmit={submit} style={s.form}>

          {errorMsg && (
            <div style={s.errorBox}>
              ⚠️ {errorMsg}
            </div>
          )}
          
          {[['full_name','Full Name'],['username','Username'],['email','Email']].map(([k, lbl]) => (
            <div key={k} style={s.field}>
              <label style={s.label}>{lbl}</label>
              <input
                style={s.input}
                type="text"
                required={k!=='full_name'}
                value={form[k]}
                onChange={e => setForm({...form,[k]:e.target.value})}
                placeholder={lbl}
              />
            </div>
          ))}

          <div style={s.field}>
            <label style={s.label}>Password</label>
            <div style={{ position: 'relative' }}>
              <input
                style={{ ...s.input, paddingRight: 40 }}
                type={showPassword ? 'text' : 'password'}
                required
                value={form.password}
                onChange={e => setForm({...form, password:e.target.value})}
                placeholder="Password"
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

          <div style={s.field}>
            <label style={s.label}>Confirm Password</label>
            <div style={{ position: 'relative' }}>
              <input
                style={{ ...s.input, paddingRight: 40 }}
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
              />
              <span
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                style={s.eyeIcon}
              >
                {showConfirmPassword ? (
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

        <p style={s.link}>
          Have an account? <Link to="/login" style={{color:'#60a5fa'}}>Sign in</Link>
        </p>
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
  errorBox:{background:'#dc2626',color:'#ffffff',padding:'12px',borderRadius:'8px',fontSize:'14px',textAlign:'center',marginBottom:'16px'},
  eyeIcon:{position:'absolute',right:12,top:'50%',transform:'translateY(-50%)',cursor:'pointer',width:18,height:18,display:'flex',alignItems:'center',justifyContent:'center'}
};