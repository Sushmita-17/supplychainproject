// src/pages/Customers.js
import { Edit2, Mail, Phone, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import API from '../utils/api';

const EMPTY = { name:'', email:'', phone:'', address:'', customer_type:'retail' };

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const load = () => API.get('/customers').then(r => setCustomers(r.data.items || []));
  useEffect(() => { load(); }, []);

  const openAdd  = () => { setEditing(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = c => { setEditing(c); setForm({...c}); setShowModal(true); };

  const save = async e => {
    e.preventDefault(); setSaving(true);
    try {
      if (editing) { await API.put(`/customers/${editing.id}`, form); toast.success('Customer updated'); }
      else { await API.post('/customers', form); toast.success('Customer added'); }
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setSaving(false); }
  };

  const del = async c => {
    if (!window.confirm(`Delete "${c.name}"?`)) return;
    await API.delete(`/customers/${c.id}`); toast.success('Deleted'); load();
  };

  const filtered = customers.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.h1}>👥 Customers</h1>
        <div style={s.actions}>
          <input style={s.search} placeholder="Search customers..." value={search}
            onChange={e => setSearch(e.target.value)} />
          <button onClick={openAdd} style={s.btnP}><Plus size={16}/> Add Customer</button>
        </div>
      </div>

      {/* Stats */}
      <div style={s.statsRow}>
        {[
          ['Total Customers', customers.length,                                      '#3b82f6'],
          ['Retail',          customers.filter(c=>c.customer_type==='retail').length, '#10b981'],
          ['Wholesale',       customers.filter(c=>c.customer_type==='wholesale').length,'#8b5cf6'],
        ].map(([l,v,c]) => (
          <div key={l} style={{ ...s.statCard, borderTop:`3px solid ${c}` }}>
            <div style={{ color:c, fontSize:22, fontWeight:700 }}>{v}</div>
            <div style={s.statLabel}>{l}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={s.tableWrap}>
        <table style={s.table}>
          <thead>
            <tr>{['ID','Name','Email','Phone','Address','Type','Actions'].map(h =>
              <th key={h} style={s.th}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => (
              <tr key={c.id} style={s.tr}>
                <td style={{ ...s.td, color:'#64748b' }}>#{c.id}</td>
                <td style={s.td}>
                  <div style={s.nameCell}>
                    <div style={s.avatar}>{c.name?.[0]}</div>
                    <span style={{ fontWeight:600 }}>{c.name}</span>
                  </div>
                </td>
                <td style={s.td}>
                  {c.email && <div style={s.iconRow}><Mail size={13} color="#64748b"/>{c.email}</div>}
                </td>
                <td style={s.td}>
                  {c.phone && <div style={s.iconRow}><Phone size={13} color="#64748b"/>{c.phone}</div>}
                </td>
                <td style={{ ...s.td, color:'#64748b', fontSize:12 }}>{c.address || '—'}</td>
                <td style={s.td}>
                  <span style={{ ...s.badge, background: c.customer_type==='wholesale' ? 'rgba(139,92,246,0.15)' : 'rgba(16,185,129,0.15)', color: c.customer_type==='wholesale' ? '#a78bfa' : '#34d399' }}>
                    {c.customer_type}
                  </span>
                </td>
                <td style={s.td}>
                  <div style={{ display:'flex', gap:6 }}>
                    <button onClick={() => openEdit(c)} style={s.editBtn}><Edit2 size={13}/></button>
                    <button onClick={() => del(c)} style={s.delBtn}><Trash2 size={13}/></button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 &&
              <tr><td colSpan={7} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No customers found</td></tr>
            }
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div style={s.overlay} onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>{editing ? 'Edit Customer' : 'Add Customer'}</h3>
              <button onClick={() => setShowModal(false)} style={s.cb}>✕</button>
            </div>
            <form onSubmit={save} style={s.mf}>
              <div style={s.fgrid}>
                {[['name','Full Name *',true,'text'],['email','Email',false,'email'],['phone','Phone',false,'text']].map(([k,l,req,t]) => (
                  <div key={k} style={s.field}>
                    <label style={s.label}>{l}</label>
                    <input style={s.input} type={t} required={req} value={form[k]||''}
                      onChange={e => setForm({...form,[k]:e.target.value})} placeholder={l}/>
                  </div>
                ))}
                <div style={s.field}>
                  <label style={s.label}>Type</label>
                  <select style={s.input} value={form.customer_type}
                    onChange={e => setForm({...form, customer_type:e.target.value})}>
                    <option value="retail">Retail</option>
                    <option value="wholesale">Wholesale</option>
                  </select>
                </div>
                <div style={{ ...s.field, gridColumn:'1/-1' }}>
                  <label style={s.label}>Address</label>
                  <input style={s.input} value={form.address||''}
                    onChange={e => setForm({...form, address:e.target.value})} placeholder="Full address"/>
                </div>
              </div>
              <div style={s.mfoot}>
                <button type="button" onClick={() => setShowModal(false)} style={s.cancelBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={s.saveBtn}>
                  {saving ? 'Saving...' : (editing ? 'Update' : 'Add Customer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page:{fontFamily:'Inter,sans-serif'},
  header:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20},
  h1:{fontSize:22,fontWeight:700,color:'#f1f5f9',margin:0},
  actions:{display:'flex',gap:10},
  search:{padding:'9px 12px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none',width:200},
  btnP:{display:'flex',alignItems:'center',gap:6,padding:'9px 16px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer'},
  statsRow:{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginBottom:20},
  statCard:{background:'#1e293b',borderRadius:10,padding:16,border:'1px solid #334155'},
  statLabel:{fontSize:12,color:'#64748b',marginTop:4},
  tableWrap:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',overflow:'auto'},
  table:{width:'100%',borderCollapse:'collapse'},
  th:{padding:'12px 14px',textAlign:'left',fontSize:12,color:'#64748b',fontWeight:600,borderBottom:'1px solid #334155'},
  tr:{borderBottom:'1px solid rgba(51,65,85,0.5)'},
  td:{padding:'10px 14px',fontSize:13,color:'#cbd5e1'},
  nameCell:{display:'flex',alignItems:'center',gap:10},
  avatar:{width:32,height:32,borderRadius:8,background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:700,flexShrink:0},
  iconRow:{display:'flex',alignItems:'center',gap:5,fontSize:12,color:'#94a3b8'},
  badge:{padding:'3px 10px',borderRadius:10,fontSize:11,fontWeight:600},
  editBtn:{background:'rgba(59,130,246,0.15)',border:'none',borderRadius:6,padding:'5px 8px',color:'#60a5fa',cursor:'pointer',display:'flex',alignItems:'center'},
  delBtn:{background:'rgba(239,68,68,0.15)',border:'none',borderRadius:6,padding:'5px 8px',color:'#ef4444',cursor:'pointer',display:'flex',alignItems:'center'},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000},
  modal:{background:'#1e293b',borderRadius:16,border:'1px solid #334155',width:'100%',maxWidth:520},
  mh:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 24px',borderBottom:'1px solid #334155'},
  mt:{fontSize:17,fontWeight:700,color:'#f1f5f9',margin:0},
  cb:{background:'transparent',border:'none',color:'#64748b',cursor:'pointer',fontSize:18},
  mf:{padding:24},
  fgrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14},
  field:{display:'flex',flexDirection:'column',gap:5},
  label:{fontSize:12,fontWeight:500,color:'#94a3b8'},
  input:{padding:'9px 12px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none'},
  mfoot:{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:16,marginTop:16,borderTop:'1px solid #334155'},
  cancelBtn:{padding:'9px 20px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:13},
  saveBtn:{padding:'9px 20px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',cursor:'pointer',fontSize:13,fontWeight:600},
};