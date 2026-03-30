// src/pages/Suppliers.js
import { Edit2, Mail, Phone, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import API from '../utils/api';

const EMPTY = { name:'', contact_person:'', email:'', phone:'', address:'', product_categories:'', payment_terms:'Net 30', lead_time_days:7 };

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = () => API.get('/suppliers').then(r => setSuppliers(r.data.items || []));
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = s => { setEditing(s); setForm({...s}); setShowModal(true); };

  const save = async e => {
    e.preventDefault(); setSaving(true);
    try {
      if (editing) { await API.put(`/suppliers/${editing.id}`, form); toast.success('Updated'); }
      else { await API.post('/suppliers', form); toast.success('Supplier added'); }
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setSaving(false); }
  };

  const del = async sup => {
    if (!window.confirm(`Delete "${sup.name}"?`)) return;
    await API.delete(`/suppliers/${sup.id}`); toast.success('Deleted'); load();
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.h1}>🚛 Suppliers</h1>
        <button onClick={openAdd} style={s.btnP}><Plus size={16}/> Add Supplier</button>
      </div>

      <div style={s.grid}>
        {suppliers.map(sup => (
          <div key={sup.id} style={s.card}>
            <div style={s.cardHeader}>
              <div style={s.avatar}>{sup.name[0]}</div>
              <div style={{ flex:1 }}>
                <div style={s.name}>{sup.name}</div>
                <div style={s.contact}>{sup.contact_person}</div>
              </div>
              <div style={s.cardActions}>
                <button onClick={() => openEdit(sup)} style={s.editBtn}><Edit2 size={14}/></button>
                <button onClick={() => del(sup)} style={s.delBtn}><Trash2 size={14}/></button>
              </div>
            </div>
            <div style={s.info}>
              {sup.email && <div style={s.infoRow}><Mail size={13} color="#64748b"/><span>{sup.email}</span></div>}
              {sup.phone && <div style={s.infoRow}><Phone size={13} color="#64748b"/><span>{sup.phone}</span></div>}
            </div>
            <div style={s.tags}>
              {(sup.product_categories||'').split(',').filter(Boolean).map(c => (
                <span key={c} style={s.tag}>{c.trim()}</span>
              ))}
            </div>
            <div style={s.cardFooter}>
              <span style={s.footItem}>Lead time: <b style={{color:'#f1f5f9'}}>{sup.lead_time_days}d</b></span>
              <span style={s.footItem}>Terms: <b style={{color:'#f1f5f9'}}>{sup.payment_terms}</b></span>
            </div>
          </div>
        ))}
        {suppliers.length === 0 && <div style={s.empty}>No suppliers yet. Add your first supplier!</div>}
      </div>

      {showModal && (
        <div style={s.overlay} onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.mh}><h3 style={s.mt}>{editing ? 'Edit Supplier' : 'Add Supplier'}</h3><button onClick={() => setShowModal(false)} style={s.cb}>✕</button></div>
            <form onSubmit={save} style={s.mf}>
              <div style={s.fgrid}>
                {[['name','Company Name *',true],['contact_person','Contact Person',false],['email','Email',false],['phone','Phone',false]].map(([k,l,req]) => (
                  <div key={k} style={s.field}><label style={s.label}>{l}</label>
                    <input style={s.input} required={req} value={form[k]||''} onChange={e => setForm({...form,[k]:e.target.value})} placeholder={l}/>
                  </div>
                ))}
                <div style={{ ...s.field, gridColumn:'1/-1' }}><label style={s.label}>Address</label><input style={s.input} value={form.address||''} onChange={e => setForm({...form, address:e.target.value})} placeholder="Full address"/></div>
                <div style={{ ...s.field, gridColumn:'1/-1' }}><label style={s.label}>Product Categories</label><input style={s.input} value={form.product_categories||''} onChange={e => setForm({...form, product_categories:e.target.value})} placeholder="Bed, Chair, Sofa (comma separated)"/></div>
                <div style={s.field}><label style={s.label}>Payment Terms</label><input style={s.input} value={form.payment_terms||''} onChange={e => setForm({...form, payment_terms:e.target.value})} placeholder="Net 30"/></div>
                <div style={s.field}><label style={s.label}>Lead Time (days)</label><input style={s.input} type="number" value={form.lead_time_days||7} onChange={e => setForm({...form, lead_time_days:parseInt(e.target.value)})}/></div>
              </div>
              <div style={s.mfoot}><button type="button" onClick={() => setShowModal(false)} style={s.cancelBtn}>Cancel</button><button type="submit" disabled={saving} style={s.saveBtn}>{saving ? 'Saving...' : (editing ? 'Update' : 'Add Supplier')}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page:{fontFamily:'Inter,sans-serif'},header:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20},
  h1:{fontSize:22,fontWeight:700,color:'#f1f5f9',margin:0},
  btnP:{display:'flex',alignItems:'center',gap:6,padding:'9px 16px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer'},
  grid:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:16},
  card:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',padding:20},
  cardHeader:{display:'flex',alignItems:'flex-start',gap:12,marginBottom:12},
  avatar:{width:42,height:42,borderRadius:10,background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,fontWeight:700,flexShrink:0},
  name:{fontSize:15,fontWeight:700,color:'#f1f5f9'},contact:{fontSize:12,color:'#64748b',marginTop:2},
  cardActions:{display:'flex',gap:6},
  editBtn:{background:'rgba(59,130,246,0.15)',border:'none',borderRadius:6,padding:'5px 8px',color:'#60a5fa',cursor:'pointer',display:'flex',alignItems:'center'},
  delBtn:{background:'rgba(239,68,68,0.15)',border:'none',borderRadius:6,padding:'5px 8px',color:'#ef4444',cursor:'pointer',display:'flex',alignItems:'center'},
  info:{display:'flex',flexDirection:'column',gap:6,marginBottom:12},infoRow:{display:'flex',alignItems:'center',gap:6,fontSize:12,color:'#94a3b8'},
  tags:{display:'flex',flexWrap:'wrap',gap:6,marginBottom:12},
  tag:{background:'rgba(59,130,246,0.15)',color:'#60a5fa',padding:'2px 8px',borderRadius:10,fontSize:11,fontWeight:600},
  cardFooter:{display:'flex',justifyContent:'space-between',paddingTop:10,borderTop:'1px solid #334155',fontSize:12,color:'#64748b'},footItem:{},
  empty:{gridColumn:'1/-1',textAlign:'center',color:'#475569',padding:40},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000},
  modal:{background:'#1e293b',borderRadius:16,border:'1px solid #334155',width:'100%',maxWidth:560},
  mh:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 24px',borderBottom:'1px solid #334155'},
  mt:{fontSize:17,fontWeight:700,color:'#f1f5f9',margin:0},cb:{background:'transparent',border:'none',color:'#64748b',cursor:'pointer',fontSize:18},
  mf:{padding:24},fgrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14},
  field:{display:'flex',flexDirection:'column',gap:5},label:{fontSize:12,fontWeight:500,color:'#94a3b8'},
  input:{padding:'9px 12px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none'},
  mfoot:{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:16,marginTop:16,borderTop:'1px solid #334155'},
  cancelBtn:{padding:'9px 20px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:13},
  saveBtn:{padding:'9px 20px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',cursor:'pointer',fontSize:13,fontWeight:600},
};