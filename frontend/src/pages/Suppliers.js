import { AlertCircle, DollarSign, Edit2, FileText, Lock, Mail, Phone, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import API from '../utils/api';

const EMPTY_SUPPLIER = { name:'', contact_person:'', email:'', phone:'', address:'', product_categories:'', payment_terms:'Net 30', lead_time_days:7 };
const EMPTY_PAYMENT = { purchase_id: '', amount: '', payment_date: '', payment_method: 'Bank Transfer', notes: '' };

// Admin view - manage all suppliers
function AdminSuppliersView({ suppliers, onEdit, onDelete, onAddNew }) {
  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.h1}>Suppliers</h1>
        <button onClick={onAddNew} style={s.btnP}><Plus size={16}/> Add Supplier</button>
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
                <button onClick={() => onEdit(sup)} style={s.editBtn}><Edit2 size={14}/></button>
                <button onClick={() => onDelete(sup)} style={s.delBtn}><Trash2 size={14}/></button>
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
              <span style={s.footItem}>Lead time: <b style={{color:'#1d2d3e'}}>{sup.lead_time_days}d</b></span>
              <span style={s.footItem}>Terms: <b style={{color:'#1d2d3e'}}>{sup.payment_terms}</b></span>
            </div>
          </div>
        ))}
        {suppliers.length === 0 && <div style={s.empty}>No suppliers yet. Add your first supplier!</div>}
      </div>
    </div>
  );
}

// Supplier portal - restricted view of their own purchases
function SupplierPortalView({ supplierId, supplierName, onLogout }) {
  const [activeTab, setActiveTab] = useState('purchases');
  const [purchases, setPurchases] = useState([]);
  const [payments, setPayments] = useState([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [paymentForm, setPaymentForm] = useState(EMPTY_PAYMENT);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadPurchases = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.get(`/suppliers/${supplierId}/purchases`);
      setPurchases(res.data.items || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load purchases');
    } finally {
      setLoading(false);
    }
  }, [supplierId]);

  const loadPayments = useCallback(async () => {
    try {
      const res = await API.get(`/suppliers/${supplierId}/payments`);
      setPayments(res.data.items || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load payments');
    }
  }, [supplierId]);

  useEffect(() => {
    loadPurchases();
    loadPayments();
  }, [loadPayments, loadPurchases]);

  const openPaymentModal = (purchase) => {
    setSelectedPurchase(purchase);
    setPaymentForm({ 
      ...EMPTY_PAYMENT, 
      purchase_id: purchase.id,
      amount: (purchase.total - (purchase.paid_amount || 0)).toFixed(2)
    });
    setShowPaymentModal(true);
  };

  const submitPayment = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await API.post(`/suppliers/${supplierId}/payments`, paymentForm);
      toast.success('Payment recorded successfully');
      setShowPaymentModal(false);
      loadPayments();
      loadPurchases();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to record payment');
    } finally {
      setSaving(false);
    }
  };

  const generateInvoice = async (purchase) => {
    try {
      const res = await API.get(`/suppliers/${supplierId}/purchases/${purchase.id}/invoice`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${purchase.id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      toast.success('Invoice downloaded');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate invoice');
    }
  };

  return (
    <div style={s.portalPage}>
      <div style={s.portalHeader}>
        <div>
          <h1 style={s.portalH1}>Supplier Portal</h1>
          <p style={s.portalSubtitle}>Welcome, {supplierName}</p>
        </div>
        <button onClick={onLogout} style={s.logoutBtn}>Logout</button>
      </div>

      {/* RESTRICTION WARNING BANNER */}
      <div style={s.restrictionBanner}>
        <Lock size={16} color="#f59e0b" />
        <span>You have restricted access. View-only permissions for purchases, payments, and invoices.</span>
      </div>

      <div style={s.portalNav}>
        <button 
          onClick={() => setActiveTab('purchases')} 
          style={{...s.navBtn, ...(activeTab === 'purchases' ? s.navBtnActive : {})}}
        >
          My Purchases
        </button>
        <button 
          onClick={() => setActiveTab('payments')} 
          style={{...s.navBtn, ...(activeTab === 'payments' ? s.navBtnActive : {})}}
        >
          Payment History
        </button>
      </div>

      <div style={s.portalContent}>
        {/* PURCHASES TAB */}
        {activeTab === 'purchases' && (
          <div>
            <h2 style={s.sectionTitle}>Your Purchase Orders (READ ONLY)</h2>
            {loading ? (
              <div style={s.loadingMsg}>Loading purchases...</div>
            ) : purchases.length === 0 ? (
              <div style={s.noData}>No purchases found</div>
            ) : (
              <div style={s.tableWrapper}>
                <table style={s.table}>
                  <thead>
                    <tr style={s.tableHeader}>
                      <th style={s.th}>PO Number</th>
                      <th style={s.th}>Date</th>
                      <th style={s.th}>Items</th>
                      <th style={s.th}>Total</th>
                      <th style={s.th}>Paid</th>
                      <th style={s.th}>Status</th>
                      <th style={s.th}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchases.map(p => (
                      <tr key={p.id} style={s.tableRow}>
                        <td style={s.td}><span style={s.poNumber}>{p.po_number}</span></td>
                        <td style={s.td}>{new Date(p.date).toLocaleDateString()}</td>
                        <td style={s.td}>{p.line_items_count || 0} items</td>
                        <td style={s.td}><b style={{color:'#60a5fa'}}>${p.total?.toFixed(2)}</b></td>
                        <td style={s.td}>
                          <span style={{color: p.paid_amount >= p.total ? '#10b981' : '#f59e0b'}}>
                            ${p.paid_amount?.toFixed(2) || '0.00'}
                          </span>
                        </td>
                        <td style={s.td}>
                          <span style={{...s.badge, ...(p.status === 'delivered' ? s.badgeGreen : s.badgeOrange)}}>
                            {p.status}
                          </span>
                        </td>
                        <td style={s.td}>
                          <div style={s.actions}>
                            <button 
                              onClick={() => generateInvoice(p)} 
                              style={s.actionBtn}
                              title="Generate Invoice"
                            >
                              <FileText size={14}/>
                            </button>
                            {p.paid_amount < p.total && (
                              <button 
                                onClick={() => openPaymentModal(p)} 
                                style={{...s.actionBtn, ...s.paymentActionBtn}}
                                title="Record Payment"
                              >
                                <DollarSign size={14}/>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div style={s.restrictionNote}>
              <AlertCircle size={14} color="#60a5fa" />
              <span><strong>Restrictions:</strong> You cannot add, edit, or delete purchases. You can only view your orders and record payments.</span>
            </div>
          </div>
        )}

        {/* PAYMENTS TAB */}
        {activeTab === 'payments' && (
          <div>
            <h2 style={s.sectionTitle}>Payment History</h2>
            {payments.length === 0 ? (
              <div style={s.noData}>No payments recorded yet</div>
            ) : (
              <div style={s.tableWrapper}>
                <table style={s.table}>
                  <thead>
                    <tr style={s.tableHeader}>
                      <th style={s.th}>PO Number</th>
                      <th style={s.th}>Payment Date</th>
                      <th style={s.th}>Amount</th>
                      <th style={s.th}>Method</th>
                      <th style={s.th}>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map(payment => (
                      <tr key={payment.id} style={s.tableRow}>
                        <td style={s.td}>{payment.po_number}</td>
                        <td style={s.td}>{new Date(payment.payment_date).toLocaleDateString()}</td>
                        <td style={s.td}><b style={{color:'#10b981'}}>${payment.amount.toFixed(2)}</b></td>
                        <td style={s.td}>{payment.payment_method}</td>
                        <td style={s.td}>{payment.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div style={s.restrictionNote}>
              <AlertCircle size={14} color="#60a5fa" />
              <span><strong>Note:</strong> You can only view your payment history. Payments are recorded once submitted.</span>
            </div>
          </div>
        )}
      </div>

      {/* PAYMENT MODAL */}
      {showPaymentModal && selectedPurchase && (
        <div style={s.overlay} onClick={e => e.target===e.currentTarget && setShowPaymentModal(false)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>Record Payment</h3>
              <button onClick={() => setShowPaymentModal(false)} style={s.cb}>✕</button>
            </div>
            <form onSubmit={submitPayment} style={s.mf}>
              <div style={s.infoBox}>
                <p><strong>PO Number:</strong> {selectedPurchase.po_number}</p>
                <p><strong>Total Amount:</strong> ${selectedPurchase.total?.toFixed(2)}</p>
                <p><strong>Already Paid:</strong> ${selectedPurchase.paid_amount?.toFixed(2) || '0.00'}</p>
                <p><strong>Outstanding:</strong> <span style={{color:'#ef4444'}}>${(selectedPurchase.total - (selectedPurchase.paid_amount || 0)).toFixed(2)}</span></p>
              </div>

              <div style={s.fgrid}>
                <div style={s.field}>
                  <label style={s.label}>Payment Amount *</label>
                  <input 
                    style={s.input} 
                    type="number" 
                    step="0.01"
                    required 
                    value={paymentForm.amount} 
                    onChange={e => setPaymentForm({...paymentForm, amount: e.target.value})} 
                    placeholder="Amount"
                  />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Payment Date *</label>
                  <input 
                    style={s.input} 
                    type="date" 
                    required 
                    value={paymentForm.payment_date} 
                    onChange={e => setPaymentForm({...paymentForm, payment_date: e.target.value})} 
                  />
                </div>
                <div style={{...s.field, gridColumn:'1/-1'}}>
                  <label style={s.label}>Payment Method</label>
                  <select 
                    style={s.input} 
                    value={paymentForm.payment_method}
                    onChange={e => setPaymentForm({...paymentForm, payment_method: e.target.value})}
                  >
                    <option>Bank Transfer</option>
                    <option>Check</option>
                    <option>Credit Card</option>
                    <option>Cash</option>
                  </select>
                </div>
                <div style={{...s.field, gridColumn:'1/-1'}}>
                  <label style={s.label}>Notes</label>
                  <textarea 
                    style={{...s.input, minHeight:'80px', fontFamily:'inherit'}} 
                    value={paymentForm.notes} 
                    onChange={e => setPaymentForm({...paymentForm, notes: e.target.value})} 
                    placeholder="Any additional notes..."
                  />
                </div>
              </div>
              <div style={s.mfoot}>
                <button type="button" onClick={() => setShowPaymentModal(false)} style={s.cancelBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={s.saveBtn}>
                  {saving ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Main component router
export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_SUPPLIER);
  const [saving, setSaving] = useState(false);
  const [userRole, setUserRole] = useState('admin');
  const [supplierId, setSupplierId] = useState(null);
  const [supplierName, setSupplierName] = useState('');

  useEffect(() => {
    const role = localStorage.getItem('userRole') || 'admin';
    const supplierIdFromStorage = localStorage.getItem('supplierId');
    
    if (role === 'supplier' && supplierIdFromStorage) {
      setUserRole('supplier');
      setSupplierId(supplierIdFromStorage);
      setSupplierName(localStorage.getItem('supplierName') || 'Supplier');
    } else {
      loadSuppliers();
    }
  }, []);

  const loadSuppliers = async () => {
    try {
      const res = await API.get('/suppliers');
      setSuppliers(res.data.items || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error loading suppliers');
    }
  };

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_SUPPLIER);
    setShowModal(true);
  };

  const openEdit = (sup) => {
    setEditing(sup);
    setForm({...sup});
    setShowModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await API.put(`/suppliers/${editing.id}`, form);
        toast.success('Updated');
      } else {
        await API.post('/suppliers', form);
        toast.success('Supplier added');
      }
      setShowModal(false);
      loadSuppliers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const del = async (sup) => {
    if (!window.confirm(`Delete "${sup.name}"?`)) return;
    try {
      await API.delete(`/suppliers/${sup.id}`);
      toast.success('Deleted');
      loadSuppliers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error');
    }
  };

  const handleSupplierLogout = () => {
    localStorage.removeItem('userRole');
    localStorage.removeItem('supplierId');
    localStorage.removeItem('supplierName');
    setUserRole('admin');
    setSupplierId(null);
    loadSuppliers();
    toast.success('Logged out from supplier portal');
  };

  // SUPPLIER PORTAL VIEW
  if (userRole === 'supplier' && supplierId) {
    return <SupplierPortalView supplierId={supplierId} supplierName={supplierName} onLogout={handleSupplierLogout} />;
  }

  // ADMIN VIEW
  return (
    <>
      <AdminSuppliersView suppliers={suppliers} onEdit={openEdit} onDelete={del} onAddNew={openAdd} />

      {/* ADD/EDIT MODAL */}
      {showModal && (
        <div style={s.overlay} onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>{editing ? 'Edit Supplier' : 'Add Supplier'}</h3>
              <button onClick={() => setShowModal(false)} style={s.cb}>✕</button>
            </div>
            <form onSubmit={save} style={s.mf}>
              <div style={s.fgrid}>
                {[['name','Company Name *',true],['contact_person','Contact Person',false],['email','Email',false],['phone','Phone',false]].map(([k,l,req]) => (
                  <div key={k} style={s.field}>
                    <label style={s.label}>{l}</label>
                    <input 
                      style={s.input} 
                      required={req} 
                      value={form[k]||''} 
                      onChange={e => setForm({...form,[k]:e.target.value})} 
                      placeholder={l}
                    />
                  </div>
                ))}
                <div style={{ ...s.field, gridColumn:'1/-1' }}>
                  <label style={s.label}>Address</label>
                  <input 
                    style={s.input} 
                    value={form.address||''} 
                    onChange={e => setForm({...form, address:e.target.value})} 
                    placeholder="Full address"
                  />
                </div>
                <div style={{ ...s.field, gridColumn:'1/-1' }}>
                  <label style={s.label}>Product Categories</label>
                  <input 
                    style={s.input} 
                    value={form.product_categories||''} 
                    onChange={e => setForm({...form, product_categories:e.target.value})} 
                    placeholder="Bed, Chair, Sofa (comma separated)"
                  />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Payment Terms</label>
                  <input 
                    style={s.input} 
                    value={form.payment_terms||''} 
                    onChange={e => setForm({...form, payment_terms:e.target.value})} 
                    placeholder="Net 30"
                  />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Lead Time (days)</label>
                  <input 
                    style={s.input} 
                    type="number" 
                    value={form.lead_time_days||7} 
                    onChange={e => setForm({...form, lead_time_days:parseInt(e.target.value)})}
                  />
                </div>
              </div>
              <div style={s.mfoot}>
                <button type="button" onClick={() => setShowModal(false)} style={s.cancelBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={s.saveBtn}>
                  {saving ? 'Saving...' : (editing ? 'Update' : 'Add Supplier')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// STYLES
const s = {
  // Admin Page
  page:{fontFamily:'Inter,sans-serif'},
  header:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20},
  h1:{fontSize:22,fontWeight:700,color:'#f1f5f9',margin:0},
  btnP:{display:'flex',alignItems:'center',gap:6,padding:'9px 16px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer'},
  grid:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:16},
  card:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',padding:20},
  cardHeader:{display:'flex',alignItems:'flex-start',gap:12,marginBottom:12},
  avatar:{width:42,height:42,borderRadius:10,background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,fontWeight:700,flexShrink:0},
  name:{fontSize:15,fontWeight:700,color:'#f1f5f9'},
  contact:{fontSize:12,color:'#64748b',marginTop:2},
  cardActions:{display:'flex',gap:6},
  editBtn:{background:'rgba(59,130,246,0.15)',border:'none',borderRadius:6,padding:'5px 8px',color:'#60a5fa',cursor:'pointer',display:'flex',alignItems:'center'},
  delBtn:{background:'rgba(239,68,68,0.15)',border:'none',borderRadius:6,padding:'5px 8px',color:'#ef4444',cursor:'pointer',display:'flex',alignItems:'center'},
  info:{display:'flex',flexDirection:'column',gap:6,marginBottom:12},
  infoRow:{display:'flex',alignItems:'center',gap:6,fontSize:12,color:'#94a3b8'},
  tags:{display:'flex',flexWrap:'wrap',gap:6,marginBottom:12},
  tag:{background:'rgba(59,130,246,0.15)',color:'#60a5fa',padding:'2px 8px',borderRadius:10,fontSize:11,fontWeight:600},
  cardFooter:{display:'flex',justifyContent:'space-between',paddingTop:10,borderTop:'1px solid #334155',fontSize:12,color:'#64748b'},
  footItem:{},
  empty:{gridColumn:'1/-1',textAlign:'center',color:'#475569',padding:40},

  // Portal
  portalPage:{fontFamily:'Inter,sans-serif',minHeight:'100vh',background:'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)'},
  portalHeader:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'24px',background:'rgba(15,23,42,0.8)',borderBottom:'1px solid #334155'},
  portalH1:{fontSize:28,fontWeight:700,color:'#f1f5f9',margin:0},
  portalSubtitle:{fontSize:14,color:'#64748b',margin:'4px 0 0 0'},
  logoutBtn:{padding:'8px 16px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:13,transition:'all 0.2s'},
  
  // RESTRICTION BANNER
  restrictionBanner:{display:'flex',alignItems:'center',gap:10,padding:'12px 24px',background:'rgba(245,158,11,0.1)',borderBottom:'1px solid rgba(245,158,11,0.3)',color:'#f59e0b',fontSize:13,fontWeight:500},
  
  portalNav:{display:'flex',gap:8,padding:'20px 24px',borderBottom:'1px solid #334155',background:'rgba(15,23,42,0.5)'},
  navBtn:{padding:'10px 16px',borderRadius:8,border:'none',background:'transparent',color:'#64748b',cursor:'pointer',fontSize:13,fontWeight:500,transition:'all 0.2s'},
  navBtnActive:{background:'rgba(59,130,246,0.2)',color:'#60a5fa',borderBottom:'2px solid #60a5fa'},
  
  portalContent:{padding:'24px',maxWidth:'1200px',margin:'0 auto'},
  sectionTitle:{fontSize:18,fontWeight:700,color:'#f1f5f9',marginBottom:16,margin:0},
  
  tableWrapper:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',overflow:'hidden'},
  table:{width:'100%',borderCollapse:'collapse'},
  tableHeader:{background:'rgba(59,130,246,0.1)',borderBottom:'2px solid #334155'},
  th:{padding:'12px 16px',textAlign:'left',fontSize:12,fontWeight:600,color:'#60a5fa',textTransform:'uppercase'},
  tableRow:{borderBottom:'1px solid #334155',transition:'background 0.2s'},
  td:{padding:'12px 16px',fontSize:13,color:'#e2e8f0'},
  poNumber:{background:'rgba(59,130,246,0.15)',color:'#60a5fa',padding:'2px 8px',borderRadius:4,fontWeight:600,fontSize:12},
  badge:{padding:'4px 10px',borderRadius:4,fontSize:11,fontWeight:600,textTransform:'capitalize'},
  badgeGreen:{background:'rgba(16,185,129,0.2)',color:'#10b981'},
  badgeOrange:{background:'rgba(245,158,11,0.2)',color:'#f59e0b'},
  
  actions:{display:'flex',gap:6},
  actionBtn:{background:'rgba(59,130,246,0.15)',border:'none',borderRadius:6,padding:'5px 8px',color:'#60a5fa',cursor:'pointer',display:'flex',alignItems:'center',transition:'all 0.2s'},
  paymentActionBtn:{background:'rgba(16,185,129,0.15)',color:'#10b981'},
  
  loadingMsg:{textAlign:'center',color:'#64748b',padding:'40px'},
  noData:{textAlign:'center',color:'#475569',padding:'40px',background:'#1e293b',borderRadius:12},
  
  // RESTRICTION NOTE
  restrictionNote:{display:'flex',alignItems:'flex-start',gap:10,padding:'16px',background:'rgba(59,130,246,0.1)',borderRadius:8,border:'1px solid #334155',marginTop:20,color:'#94a3b8',fontSize:12,lineHeight:'1.5'},
  
  infoBox:{background:'rgba(59,130,246,0.1)',border:'1px solid #334155',borderRadius:8,padding:16,marginBottom:16},
  
  // Modal
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000},
  modal:{background:'#1e293b',borderRadius:16,border:'1px solid #334155',width:'100%',maxWidth:560},
  mh:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 24px',borderBottom:'1px solid #334155'},
  mt:{fontSize:17,fontWeight:700,color:'#f1f5f9',margin:0},
  cb:{background:'transparent',border:'none',color:'#64748b',cursor:'pointer',fontSize:18},
  mf:{padding:24},
  fgrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14},
  field:{display:'flex',flexDirection:'column',gap:5},
  label:{fontSize:12,fontWeight:500,color:'#94a3b8'},
  input:{padding:'9px 12px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none',fontFamily:'inherit'},
  mfoot:{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:16,marginTop:16,borderTop:'1px solid #334155'},
  cancelBtn:{padding:'9px 20px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:13},
  saveBtn:{padding:'9px 20px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',cursor:'pointer',fontSize:13,fontWeight:600},
};
