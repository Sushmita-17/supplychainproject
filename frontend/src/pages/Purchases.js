// src/pages/Purchases.js
import { Plus, Smartphone, Lock, Shield, CheckCircle, Banknote, HelpCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../utils/api';
import { formatMoney } from '../config/brand';

const STATUS_COLORS = {
  Pending:'#f59e0b', Confirmed:'#3b82f6',
  Shipped:'#8b5cf6', Delivered:'#10b981', Cancelled:'#ef4444'
};

// ── Khalti UI ──
function KhaltiUI({ amount, onPay, onClose }) {
  const [phone, setPhone] = useState('');
  const [pin,   setPin]   = useState('');
  return (
    <div style={pw.khaltiWrap}>
      <div style={pw.khaltiHeader}>
        <div style={pw.khaltiTopBar}>
          <div style={pw.khaltiLogo}>
            <div style={pw.khaltiK}>K</div>
            <span style={pw.khaltiName}>Khalti</span>
          </div>
          <button onClick={onClose} style={pw.closeX}>✕</button>
        </div>
        <div style={pw.khaltiBalance}>
          <div style={pw.balLabel}>Balance (NPR)</div>
          <div style={pw.balAmount}>••••••</div>
        </div>
      </div>
      <div style={pw.khaltiBody}>
        <div style={pw.payAmount}>
          <div style={pw.payAmtLabel}>Payment Amount</div>
          <div style={pw.payAmtVal}>NPR {(parseFloat(amount||0)*133).toFixed(2)}</div>
          <div style={pw.payAmtUsd}>(${parseFloat(amount||0).toFixed(2)})</div>
        </div>
        <div style={pw.kField}>
          <label style={pw.kLabel}><Smartphone size={14} style={{ marginRight: 4 }}/> Khalti Registered Mobile</label>
          <div style={pw.kPhoneRow}>
            <span style={pw.kPrefix}>+977</span>
            <input style={pw.kInput} placeholder="98XXXXXXXX" maxLength={10}
              value={phone} onChange={e => setPhone(e.target.value)}/>
          </div>
        </div>
        <div style={pw.kField}>
          <label style={pw.kLabel}><Lock size={14} style={{ marginRight: 4 }}/> Khalti MPIN</label>
          <input style={pw.kInput} type="password" placeholder="Enter 4-digit MPIN" maxLength={4}
            value={pin} onChange={e => setPin(e.target.value)}/>
        </div>
        <div style={pw.kInfo}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Shield size={14} /> 256-bit SSL Secured</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle size={14} /> Instant Confirmation</div>
        </div>
        <button onClick={() => onPay('khalti', { phone, pin })} style={pw.khaltiPayBtn}>
          Pay NPR {(parseFloat(amount||0)*133).toFixed(2)}
        </button>
        <div style={pw.kFooter}>Powered by Khalti Digital Wallet</div>
      </div>
    </div>
  );
}

// ── eSewa UI ──
function EsewaUI({ amount, onPay, onClose }) {
  const [id,    setId]    = useState('');
  const [pwd,   setPwd]   = useState('');
  const [token, setToken] = useState('');
  const vat   = parseFloat(amount||0) * 0.13;
  const total = parseFloat(amount||0) + vat;
  return (
    <div style={pw.esewaWrap}>
      <div style={pw.esewaHeader}>
        <div style={pw.esewaTopBar}>
          <div style={pw.esewaLogo}>
            <div style={pw.esewaE}>e</div>
            <span style={pw.esewaName}>eSewa</span>
          </div>
          <button onClick={onClose} style={{ ...pw.closeX, color:'#fff' }}>✕</button>
        </div>
        <div style={pw.esewaBalance}>
          <div style={pw.esewaBalCard}>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.6)', marginBottom:4 }}>NPR Balance</div>
            <div style={{ fontSize:22, fontWeight:800, color:'#fff' }}>XXXX.XX</div>
          </div>
        </div>
      </div>
      <div style={pw.esewaBody}>
        <div style={pw.esewaAmtBox}>
          <div style={pw.esewaAmtRow}><span style={{ color:'#86efac' }}>Amount</span><span style={{ color:'#fff', fontWeight:600 }}>${parseFloat(amount||0).toFixed(2)}</span></div>
          <div style={pw.esewaAmtRow}><span style={{ color:'#86efac' }}>VAT (13%)</span><span style={{ color:'#fbbf24' }}>${vat.toFixed(2)}</span></div>
          <div style={{ ...pw.esewaAmtRow, borderTop:'1px solid rgba(96,187,70,0.3)', paddingTop:8, marginTop:4 }}>
            <span style={{ color:'#fff', fontWeight:700 }}>Total</span>
            <span style={{ color:'#60BB46', fontWeight:800, fontSize:16 }}>${total.toFixed(2)}</span>
          </div>
        </div>
        <div style={pw.eField}><label style={pw.eLabel}><Smartphone size={14} style={{ marginRight: 4 }}/> eSewa ID</label>        <input style={pw.eInput} placeholder="eSewa ID" value={id} onChange={e => setId(e.target.value)}/></div>
        <div style={pw.eField}><label style={pw.eLabel}><Lock size={14} style={{ marginRight: 4 }}/> Password</label>        <input style={pw.eInput} type="password" placeholder="Password" value={pwd} onChange={e => setPwd(e.target.value)}/></div>
        <div style={pw.eField}><label style={pw.eLabel}><HelpCircle size={14} style={{ marginRight: 4 }}/> Token</label>        <input style={pw.eInput} placeholder="Token" maxLength={6} value={token} onChange={e => setToken(e.target.value)}/></div>
        <div style={pw.esewaSecure}><span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Shield size={14} /> 256-bit SSL</span><span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle size={14} /> NRB Approved</span></div>
        <button onClick={() => onPay('esewa', { id, pwd, token })} style={pw.esewaPayBtn}>
          Pay ${total.toFixed(2)} via eSewa
        </button>
      </div>
    </div>
  );
}

// ── Cash UI ──
function CashUI({ amount, onPay, onClose }) {
  return (
    <div style={pw.cashWrap}>
      <div style={pw.cashHeader}>
        <button onClick={onClose} style={pw.closeX}>✕</button>
        <div style={pw.cashIcon}><Banknote size={28} color="#0f172a" /></div>
        <div style={pw.cashTitle}>Cash Payment</div>
        <div style={pw.cashSub}>Manual transaction</div>
      </div>
      <div style={pw.cashBody}>
        <div style={pw.cashAmtBox}>
          <div style={pw.cashAmtLabel}>Amount to Pay</div>
          <div style={pw.cashAmtVal}>${parseFloat(amount||0).toFixed(2)}</div>
        </div>
        <div style={pw.cashNote}>Records a cash payment immediately.</div>
        <button onClick={() => onPay('cash', {})} style={pw.cashPayBtn}>Confirm Cash Payment</button>
      </div>
    </div>
  );
}

// ── Payment Modal ──
function PaymentModal({ purchase, onClose, onDone }) {
  const [method, setMethod] = useState(null);

  const handlePay = async (m, details) => {
    try {
      if (m === 'cash') {
        await API.post('/payments/cash', {
          amount: purchase.total_cost,
          description: `Purchase #${purchase.id} - ${purchase.product_name}`,
          order_id: purchase.id,
          customer_name: purchase.supplier_name || 'Supplier',
        });
        toast.success('Payment recorded!');
        onDone();
      } else if (m === 'khalti') {
        const res = await API.post('/payments/khalti/initiate', {
          amount: purchase.total_cost,
          description: `Purchase #${purchase.id}`,
          customer_name: purchase.supplier_name,
          customer_phone: details.phone,
        });
        if (res.data.payment_url) {
          window.open(res.data.payment_url, '_blank');
          toast.success('Redirecting to Khalti...');
          onDone();
        }
      } else if (m === 'esewa') {
        const res = await API.post('/payments/esewa/initiate', {
          amount: purchase.total_cost,
          description: `Purchase #${purchase.id}`,
          customer_phone: details.id,
        });
        if (res.data.esewa_url) {
          const formEl = document.createElement('form');
          formEl.method = 'POST'; formEl.action = res.data.esewa_url;
          Object.entries(res.data.form_data).forEach(([k,v]) => {
            const inp = document.createElement('input');
            inp.type='hidden'; inp.name=k; inp.value=v;
            formEl.appendChild(inp);
          });
          document.body.appendChild(formEl);
          toast.success('Redirecting to eSewa...');
          formEl.submit();
        }
      }
    } catch(err) {
      toast.error(err.response?.data?.error || 'Payment failed');
    }
  };

  if (method==='khalti') return <div style={pw.overlay}><KhaltiUI amount={purchase.total_cost} onPay={handlePay} onClose={() => setMethod(null)}/></div>;
  if (method==='esewa')  return <div style={pw.overlay}><EsewaUI  amount={purchase.total_cost} onPay={handlePay} onClose={() => setMethod(null)}/></div>;
  if (method==='cash')   return <div style={pw.overlay}><CashUI   amount={purchase.total_cost} onPay={handlePay} onClose={() => setMethod(null)}/></div>;

  return (
    <div style={pw.overlay} onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={pw.selectModal}>
        <div style={pw.selectHeader}>
          <h3 style={pw.selectTitle}>Pay for Purchase</h3>
          <button onClick={onClose} style={pw.closeX}>✕</button>
        </div>
        <div style={pw.selectAmt}>
          <div style={pw.selectAmtLabel}>PO #{purchase.id} — {purchase.product_name}</div>
          <div style={pw.selectAmtVal}>${parseFloat(purchase.total_cost||0).toFixed(2)}</div>
        </div>
        <div style={pw.methodGrid}>
          {[
            { key:'cash',   bg:'linear-gradient(135deg,#064e3b,#065f46)', icon:'$', label:'Cash',   sub:'Instant',         badge:'MANUAL'  },
            { key:'khalti', bg:'linear-gradient(135deg,#3b1a7a,#5C2D91)', icon:'K', label:'Khalti', sub:'Digital Wallet',  badge:'POPULAR' },
            { key:'esewa',  bg:'linear-gradient(135deg,#1a3a12,#2d5a1b)', icon:'e', label:'eSewa',  sub:"#1 in Nepal",     badge:'TRUSTED' },
          ].map(m => (
            <div key={m.key} onClick={() => setMethod(m.key)} style={{ ...pw.methodTile, background:m.bg }}>
              <div style={pw.tileBadge}>{m.badge}</div>
              <div style={pw.tileIcon}>{m.icon}</div>
              <div style={pw.tileLabel}>{m.label}</div>
              <div style={pw.tileSub}>{m.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Invoice Modal ──
function InvoiceModal({ purchase, onClose }) {
  return (
    <div style={pw.overlay} onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={inv.doc}>
        <div style={inv.header}>
          <div>
            <div style={inv.logoBox}>S</div>
            <div style={inv.title}>PURCHASE ORDER</div>
            <div style={inv.company}>SCM Supply Chain System</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={inv.invNum}>PO-#{String(purchase.id).padStart(6,'0')}</div>
            <div style={inv.invDate}>{new Date(purchase.order_date).toLocaleDateString()}</div>
            <div style={{ ...inv.paidBadge, background: purchase.status==='Delivered'?'#dcfce7':'#fef9c3', color: purchase.status==='Delivered'?'#166534':'#854d0e' }}>
              {purchase.status==='Delivered' ? 'DELIVERED' : `${purchase.status}`}
            </div>
          </div>
        </div>
        <div style={inv.divider}/>
        <div style={inv.metaRow}>
          <div>
            <div style={inv.metaLabel}>SUPPLIER</div>
            <div style={inv.metaVal}>{purchase.supplier_name || 'N/A'}</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={inv.metaLabel}>EXPECTED DELIVERY</div>
            <div style={inv.metaVal}>{purchase.expected_delivery ? new Date(purchase.expected_delivery).toLocaleDateString() : '—'}</div>
          </div>
        </div>
        <div style={inv.divider}/>
        <table style={inv.table}>
          <thead>
            <tr style={{ background:'#f8fafc' }}>
              <th style={inv.th}>Product</th>
              <th style={{ ...inv.th, textAlign:'center' }}>Qty</th>
              <th style={{ ...inv.th, textAlign:'right' }}>Unit Cost</th>
              <th style={{ ...inv.th, textAlign:'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={inv.td}>{purchase.product_name} ({purchase.category})</td>
              <td style={{ ...inv.td, textAlign:'center' }}>{purchase.quantity}</td>
              <td style={{ ...inv.td, textAlign:'right' }}>${parseFloat(purchase.unit_cost||0).toFixed(2)}</td>
              <td style={{ ...inv.td, textAlign:'right', fontWeight:700 }}>${parseFloat(purchase.total_cost||0).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
        <div style={inv.totalBox}>
          <div style={inv.totalRow}>
            <span style={{ color:'#64748b' }}>Subtotal</span>
            <span>${parseFloat(purchase.total_cost||0).toFixed(2)}</span>
          </div>
          <div style={{ ...inv.totalRow, ...inv.grandTotal }}>
            <span>TOTAL</span>
            <span style={{ color:'#3b82f6' }}>${parseFloat(purchase.total_cost||0).toFixed(2)}</span>
          </div>
        </div>
        <div style={inv.footer}>
          <div style={inv.txn}>PO ID: #{purchase.id}</div>
          <div style={inv.thanks}>SCM Supply Chain System</div>
        </div>
        <div style={inv.actions}>
          <button onClick={() => window.print()} style={inv.printBtn}>Print</button>
          <button onClick={onClose} style={inv.closeBtn}>✕ Close</button>
        </div>
      </div>
    </div>
  );
}

export default function Purchases() {
  const [searchParams] = useSearchParams();
  const [purchases,   setPurchases]   = useState([]);
  const [rfqs,        setRfqs]        = useState([]);
  const [inventory,   setInventory]   = useState([]);
  const [suppliers,   setSuppliers]   = useState([]);
  const [showModal,   setShowModal]   = useState(false);
  const [showRfqModal, setShowRfqModal] = useState(false);
  const [receiveFor,  setReceiveFor]  = useState(null);
  const [receivedData, setReceivedData] = useState({});
  const [rfqForm,     setRfqForm]     = useState({ title:'', description:'', closing_date:'', item_description:'', quantity:1, unit:'piece', target_price:'' });
  const [payFor,      setPayFor]      = useState(null);
  const [invoiceFor,  setInvoiceFor]  = useState(null);
  const [returnFor,   setReturnFor]   = useState(null);
  const [returns,     setReturns]     = useState({});
  const [landedCosts, setLandedCosts] = useState({});
  const [landedFor,   setLandedFor]   = useState(null);
  const [form,        setForm]        = useState({ product_id:'', supplier_id:'', quantity:1, unit_cost:0, expected_delivery:'' });
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);

  const load = async () => {
    setLoading(true);
    const [p, i, s, r] = await Promise.all([
      API.get('/purchases'),
      API.get('/inventory', { params:{ per_page:500 } }),
      API.get('/suppliers'),
      API.get('/rfq')
    ]);
    setPurchases(p.data.items || []);
    setInventory(i.data.items || []);
    setSuppliers(s.data.items || []);
    setRfqs(r.data.items || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const supId = searchParams.get('supplier_id');
    if (supId) {
      setForm(prev => ({ ...prev, supplier_id: supId }));
      setShowModal(true);
    }
  }, [searchParams]);

  const submit = async e => {
    e.preventDefault(); setSaving(true);
    try {
      await API.post('/purchases', form);
      toast.success('Purchase order created');
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setSaving(false); }
  };

  const updateStatus = async (id, status) => {
    try { await API.put(`/purchases/${id}`, { status }); toast.success('Status updated'); load(); }
    catch { toast.error('Error'); }
  };

  const createRfq = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await API.post('/rfq', {
        title: rfqForm.title,
        description: rfqForm.description,
        closing_date: rfqForm.closing_date || null,
        items: [{
          description: rfqForm.item_description,
          quantity: Number(rfqForm.quantity),
          unit: rfqForm.unit,
          target_price: rfqForm.target_price || null,
        }],
      });
      toast.success('RFQ draft created');
      setShowRfqModal(false);
      setRfqForm({ title:'', description:'', closing_date:'', item_description:'', quantity:1, unit:'piece', target_price:'' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not create RFQ');
    } finally {
      setSaving(false);
    }
  };

  const publishRfq = async (rfqId) => {
    try {
      await API.post(`/rfq/${rfqId}/publish`);
      toast.success('RFQ published');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not publish RFQ');
    }
  };

  const openReceive = async (purchase) => {
    setReceiveFor(purchase);
    try {
      const response = await API.get(`/purchases/${purchase.id}/receipts`);
      setReceivedData((current) => ({
        ...current,
        [purchase.id]: response.data.received_quantity || 0,
      }));
    } catch {
      setReceivedData((current) => ({ ...current, [purchase.id]: 0 }));
    }
  };

  const submitReceive = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await API.post(`/purchases/${receiveFor.id}/receive`, {
        quantity: Number(formData.get('quantity')),
        branch_id: formData.get('branch_id') || null,
        notes: formData.get('notes') || '',
      });
      toast.success('Goods received');
      setReceiveFor(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not receive goods');
    } finally {
      setSaving(false);
    }
  };

  const openReturn = async (purchase) => {
    setReturnFor(purchase);
    try {
      const [receiptRes, returnRes] = await Promise.all([
        API.get(`/purchases/${purchase.id}/receipts`),
        API.get(`/purchases/${purchase.id}/returns`),
      ]);
      const returnedQuantity = (returnRes.data.items || [])
        .filter((item) => item.status !== 'cancelled')
        .reduce((sum, item) => sum + Number(item.quantity || 0), 0);
      setReturns((current) => ({
        ...current,
        [purchase.id]: {
          received: receiptRes.data.received_quantity || 0,
          returned: returnedQuantity,
        },
      }));
    } catch {
      setReturns((current) => ({
        ...current,
        [purchase.id]: { received:0, returned:0 },
      }));
    }
  };

  const submitPurchaseReturn = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await API.post(`/purchases/${returnFor.id}/returns`, {
        quantity: Number(formData.get('quantity')),
        branch_id: formData.get('branch_id') || null,
        reason: formData.get('reason'),
      });
      toast.success('Purchase return created');
      setReturnFor(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not create purchase return');
    } finally {
      setSaving(false);
    }
  };

  const openLandedCost = async (purchase) => {
    setLandedFor(purchase);
    try {
      const response = await API.get(`/purchases/${purchase.id}/landed-cost`);
      setLandedCosts((current) => ({ ...current, [purchase.id]: response.data }));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not load landed cost');
    }
  };

  const addLandedCost = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await API.post(`/purchases/${landedFor.id}/landed-cost`, {
        charge_type: formData.get('charge_type'),
        description: formData.get('description'),
        currency: formData.get('currency'),
        amount: Number(formData.get('amount')),
        allocation_method: formData.get('allocation_method'),
      });
      const response = await API.get(`/purchases/${landedFor.id}/landed-cost`);
      setLandedCosts((current) => ({ ...current, [landedFor.id]: response.data }));
      toast.success('Landed cost added');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not add landed cost');
    } finally {
      setSaving(false);
    }
  };

  const allocateLandedCost = async () => {
    setSaving(true);
    try {
      const response = await API.post(`/purchases/${landedFor.id}/landed-cost/allocate`);
      toast.success(`Allocated at ${formatMoney(response.data.landed_unit_cost, { decimals: 2 })} per unit`);
      const landed = await API.get(`/purchases/${landedFor.id}/landed-cost`);
      setLandedCosts((current) => ({ ...current, [landedFor.id]: landed.data }));
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not allocate landed cost');
    } finally {
      setSaving(false);
    }
  };

  const fmt = n => `$${Number(n||0).toFixed(2)}`;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.h1}>Purchase Orders</h1>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={() => setShowRfqModal(true)} style={{ ...s.btnP, background:'#f8fafc', color:'#0f5a8a', border:'1px solid #cbd5e1' }}>
            <Plus size={16}/> New RFQ
          </button>
          <button onClick={() => setShowModal(true)} style={s.btnP}><Plus size={16}/> New Purchase</button>
        </div>
      </div>

      <div style={s.statsRow}>
        {[
          ['Total Orders',  purchases.length,                                                                           '#3b82f6'],
          ['Pending',       purchases.filter(p=>p.status==='Pending').length,                                           '#f59e0b'],
          ['Delivered',     purchases.filter(p=>p.status==='Delivered').length,                                         '#10b981'],
          ['Total Spent',   fmt(purchases.filter(p=>p.status==='Delivered').reduce((a,p)=>a+Number(p.total_cost||0),0)), '#8b5cf6'],
        ].map(([l,v,c]) => (
          <div key={l} style={{ ...s.statCard, borderTop:`3px solid ${c}` }}>
            <div style={{ color:c, fontSize:22, fontWeight:700 }}>{v}</div>
            <div style={s.statLabel}>{l}</div>
          </div>
        ))}
      </div>

      <div style={s.rfqPanel}>
        <div style={s.rfqHeader}>
          <div>
            <h2 style={s.rfqTitle}>Request for Quotation</h2>
            <div style={s.rfqSubtitle}>Vendor bidding and quotation comparison</div>
          </div>
          <strong style={s.rfqCount}>{rfqs.length} RFQs</strong>
        </div>
        {rfqs.length === 0 ? (
          <div style={s.rfqEmpty}>No RFQs created yet.</div>
        ) : (
          <div style={s.rfqList}>
            {rfqs.map((rfq) => (
              <div key={rfq.id} style={s.rfqRow}>
                <div>
                  <strong style={s.rfqNumber}>{rfq.rfq_number}</strong>
                  <div style={s.rfqName}>{rfq.title}</div>
                </div>
                <span style={s.rfqStatus}>{rfq.status}</span>
                <span style={s.rfqQuotes}>{rfq.quotation_count || 0} quotations</span>
                {rfq.status === 'draft' && (
                  <button type="button" onClick={() => publishRfq(rfq.id)} style={s.publishBtn}>Publish</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={s.tableWrap}>
        {loading ? <div style={s.loading}>Loading...</div> : (
          <table style={s.table}>
            <thead>
              <tr>
                {['ID','Product','Supplier','Qty','Unit Cost','Total','Status','Order Date','Expected','Pay','Invoice','Actions'].map(h =>
                  <th key={h} style={s.th}>{h}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {purchases.map(p => (
                <tr key={p.id} style={s.tr}>
                  <td style={{ ...s.td, color:'#64748b' }}>#{p.id}</td>
                  <td style={s.td}>{p.product_name}</td>
                  <td style={s.td}>{p.supplier_name || 'N/A'}</td>
                  <td style={s.td}>{p.quantity}</td>
                  <td style={s.td}>{fmt(p.unit_cost)}</td>
                  <td style={{ ...s.td, fontWeight:600 }}>{fmt(p.total_cost)}</td>
                  <td style={s.td}>
                    <span style={{ ...s.sBadge, background:(STATUS_COLORS[p.status]||'#64748b')+'22', color:STATUS_COLORS[p.status]||'#64748b' }}>
                      {p.status}
                    </span>
                  </td>
                  <td style={{ ...s.td, color:'#64748b' }}>{new Date(p.order_date).toLocaleDateString()}</td>
                  <td style={{ ...s.td, color:'#64748b' }}>{p.expected_delivery ? new Date(p.expected_delivery).toLocaleDateString() : '—'}</td>
                  <td style={s.td}>
                    <button onClick={() => setPayFor(p)} style={s.payBtn}>Pay</button>
                  </td>
                  <td style={s.td}>
                    <button onClick={() => setInvoiceFor(p)} style={s.invBtn}>Invoice</button>
                  </td>
                  <td style={s.td}>
                    <button type="button" onClick={() => openReceive(p)} style={s.invBtn}>Receive</button>
                    <button type="button" onClick={() => openReturn(p)} style={{ ...s.invBtn, marginLeft:6 }}>Return</button>
                    <button type="button" onClick={() => openLandedCost(p)} style={{ ...s.invBtn, marginLeft:6 }}>Landed Cost</button>
                    <select value={p.status} onChange={e => updateStatus(p.id, e.target.value)} style={{ ...s.sel, marginLeft:6 }}>
                      {['Pending','Confirmed','Shipped','Delivered','Cancelled'].map(st =>
                        <option key={st}>{st}</option>
                      )}
                    </select>
                  </td>
                </tr>
              ))}
              {purchases.length===0 &&
                <tr><td colSpan={12} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No purchase orders</td></tr>
              }
            </tbody>
          </table>
        )}
      </div>

      {showRfqModal && (
        <div style={s.overlay} onClick={(event) => event.target === event.currentTarget && setShowRfqModal(false)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>Create RFQ Draft</h3>
              <button type="button" onClick={() => setShowRfqModal(false)} style={s.cb}>✕</button>
            </div>
            <form onSubmit={createRfq} style={s.mf}>
              <div style={s.field}>
                <label style={s.label}>RFQ Title *</label>
                <input style={s.input} required value={rfqForm.title} onChange={(event) => setRfqForm({ ...rfqForm, title:event.target.value })} placeholder="Example: Monthly raw material tender" />
              </div>
              <div style={s.field}>
                <label style={s.label}>Description</label>
                <input style={s.input} value={rfqForm.description} onChange={(event) => setRfqForm({ ...rfqForm, description:event.target.value })} placeholder="Supplier requirements" />
              </div>
              <div style={s.field}>
                <label style={s.label}>Closing Date</label>
                <input style={s.input} type="date" value={rfqForm.closing_date} onChange={(event) => setRfqForm({ ...rfqForm, closing_date:event.target.value })} />
              </div>
              <div style={s.field}>
                <label style={s.label}>Requested Item *</label>
                <input style={s.input} required value={rfqForm.item_description} onChange={(event) => setRfqForm({ ...rfqForm, item_description:event.target.value })} placeholder="Product or material" />
              </div>
              <div style={s.field}>
                <label style={s.label}>Quantity *</label>
                <input style={s.input} type="number" min="0.01" step="0.01" required value={rfqForm.quantity} onChange={(event) => setRfqForm({ ...rfqForm, quantity:event.target.value })} />
              </div>
              <div style={s.field}>
                <label style={s.label}>Unit</label>
                <select style={s.input} value={rfqForm.unit} onChange={(event) => setRfqForm({ ...rfqForm, unit:event.target.value })}>
                  <option value="piece">Piece</option>
                  <option value="carton">Carton</option>
                  <option value="kg">Kilogram</option>
                  <option value="liter">Liter</option>
                  <option value="box">Box</option>
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Target Price</label>
                <input style={s.input} type="number" min="0" step="0.01" value={rfqForm.target_price} onChange={(event) => setRfqForm({ ...rfqForm, target_price:event.target.value })} placeholder="Optional" />
              </div>
              <button type="submit" style={s.saveBtn} disabled={saving}>{saving ? 'Creating...' : 'Create RFQ Draft'}</button>
            </form>
          </div>
        </div>
      )}

      {landedFor && (
        <div style={s.overlay} onClick={(event) => event.target === event.currentTarget && setLandedFor(null)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>Landed Cost — PO #{landedFor.id}</h3>
              <button type="button" onClick={() => setLandedFor(null)} style={s.cb}>✕</button>
            </div>
            <div style={s.mf}>
              <div style={s.totalPreview}>
                PO Quantity: {landedFor.quantity} ·
                Total Charges: {formatMoney(landedCosts[landedFor.id]?.total_charges || 0, { decimals:2 })} ·
                Per Unit: {formatMoney(landedCosts[landedFor.id]?.allocated_per_unit || 0, { decimals:2 })}
              </div>
              <div style={{ maxHeight:180, overflowY:'auto' }}>
                {(landedCosts[landedFor.id]?.charges || []).map((charge) => (
                  <div key={charge.id} style={{ display:'flex', justifyContent:'space-between', gap:10, padding:'8px 0', borderBottom:'1px solid #334155', fontSize:12, color:'#cbd5e1' }}>
                    <span>{charge.charge_type}</span>
                    <strong>{formatMoney(charge.amount, { decimals:2 })}</strong>
                  </div>
                ))}
                {!(landedCosts[landedFor.id]?.charges || []).length && (
                  <div style={{ padding:'12px 0', color:'#94a3b8', fontSize:12 }}>No landed-cost charges.</div>
                )}
              </div>
              <form onSubmit={addLandedCost} style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                <div style={s.field}>
                  <label style={s.label}>Charge Type</label>
                  <select name="charge_type" style={s.input} required>
                    <option value="freight">Freight</option>
                    <option value="customs">Customs</option>
                    <option value="duty">Duty</option>
                    <option value="insurance">Insurance</option>
                    <option value="transport">Transport</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Amount</label>
                  <input name="amount" style={s.input} type="number" min="0.01" step="0.01" required />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Currency</label>
                  <select name="currency" style={s.input}>
                    <option value="NPR">NPR</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Allocation</label>
                  <select name="allocation_method" style={s.input}>
                    <option value="quantity">By quantity</option>
                    <option value="value">By value</option>
                    <option value="equal">Equal</option>
                  </select>
                </div>
                <div style={{ ...s.field, gridColumn:'1 / -1' }}>
                  <label style={s.label}>Description</label>
                  <input name="description" style={s.input} />
                </div>
                <button type="submit" style={{ ...s.saveBtn, gridColumn:'1 / -1' }} disabled={saving}>
                  {saving ? 'Adding...' : 'Add Charge'}
                </button>
              </form>
              <button type="button" onClick={allocateLandedCost} style={s.saveBtn} disabled={saving}>
                Allocate to Inventory Cost
              </button>
            </div>
          </div>
        </div>
      )}

      {returnFor && (
        <div style={s.overlay} onClick={(event) => event.target === event.currentTarget && setReturnFor(null)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>Return to Supplier — PO #{returnFor.id}</h3>
              <button type="button" onClick={() => setReturnFor(null)} style={s.cb}>✕</button>
            </div>
            <form onSubmit={submitPurchaseReturn} style={s.mf}>
              <div style={s.totalPreview}>
                Received: {returns[returnFor.id]?.received || 0} · Already returned: {returns[returnFor.id]?.returned || 0}
              </div>
              <div style={s.field}>
                <label style={s.label}>Return Quantity *</label>
                <input
                  style={s.input}
                  name="quantity"
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={Math.max(
                    Number(returns[returnFor.id]?.received || 0) -
                    Number(returns[returnFor.id]?.returned || 0),
                    0
                  )}
                  required
                />
              </div>
              <div style={s.field}>
                <label style={s.label}>Branch / Godown ID</label>
                <input style={s.input} name="branch_id" type="number" min="1" placeholder="Optional" />
              </div>
              <div style={s.field}>
                <label style={s.label}>Return Reason *</label>
                <input style={s.input} name="reason" required placeholder="Damage, wrong item, quality issue..." />
              </div>
              <button type="submit" style={s.saveBtn} disabled={saving}>
                {saving ? 'Creating...' : 'Create Purchase Return'}
              </button>
            </form>
          </div>
        </div>
      )}

      {receiveFor && (
        <div style={s.overlay} onClick={(event) => event.target === event.currentTarget && setReceiveFor(null)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>Receive Goods — PO #{receiveFor.id}</h3>
              <button type="button" onClick={() => setReceiveFor(null)} style={s.cb}>✕</button>
            </div>
            <form onSubmit={submitReceive} style={s.mf}>
              <div style={s.totalPreview}>
                Ordered: {receiveFor.quantity} · Already received: {receivedData[receiveFor.id] || 0}
              </div>
              <div style={s.field}>
                <label style={s.label}>Received Quantity *</label>
                <input
                  style={s.input}
                  name="quantity"
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={Math.max(Number(receiveFor.quantity || 0) - Number(receivedData[receiveFor.id] || 0), 0)}
                  required
                />
              </div>
              <div style={s.field}>
                <label style={s.label}>Branch / Godown ID</label>
                <input style={s.input} name="branch_id" type="number" min="1" placeholder="Optional" />
              </div>
              <div style={s.field}>
                <label style={s.label}>Receipt Notes</label>
                <input style={s.input} name="notes" placeholder="Delivery note, challan, or comments" />
              </div>
              <button type="submit" style={s.saveBtn} disabled={saving}>
                {saving ? 'Receiving...' : 'Record Goods Receipt'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* New Purchase Modal */}
      {showModal && (
        <div style={s.overlay} onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>New Purchase Order</h3>
              <button onClick={() => setShowModal(false)} style={s.cb}>✕</button>
            </div>
            <form onSubmit={submit} style={s.mf}>
              <div style={s.field}>
                <label style={s.label}>Product *</label>
                <select style={s.input} required value={form.product_id}
                  onChange={e => {
                    const prod = inventory.find(i => i.id === parseInt(e.target.value, 10));
                    setForm({...form, product_id:e.target.value, unit_cost:prod?.cost||0});
                  }}>
                  <option value="">Select product...</option>
                  {inventory.map(i => <option key={i.id} value={i.id}>{i.name} (Cost: ${i.cost})</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Supplier</label>
                <select style={s.input} value={form.supplier_id}
                  onChange={e => setForm({...form, supplier_id:e.target.value})}>
                  <option value="">No supplier</option>
                  {suppliers.map(sup => <option key={sup.id} value={sup.id}>{sup.name}</option>)}
                </select>
              </div>
              <div style={s.fgrid}>
                <div style={s.field}>
                  <label style={s.label}>Quantity *</label>
                  <input style={s.input} type="number" min="1" required value={form.quantity}
                    onChange={e => setForm({...form, quantity:parseInt(e.target.value)})}/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Unit Cost *</label>
                  <input style={s.input} type="number" step="0.01" required value={form.unit_cost}
                    onChange={e => setForm({...form, unit_cost:parseFloat(e.target.value)})}/>
                </div>
              </div>
              <div style={s.field}>
                <label style={s.label}>Expected Delivery</label>
                <input style={s.input} type="date" value={form.expected_delivery}
                  onChange={e => setForm({...form, expected_delivery:e.target.value})}/>
              </div>
              {form.quantity && form.unit_cost
                ? <div style={s.totalPreview}>Total: ${(form.quantity * form.unit_cost).toFixed(2)}</div>
                : null
              }
              <div style={s.mfoot}>
                <button type="button" onClick={() => setShowModal(false)} style={s.cancelBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={s.saveBtn}>
                  {saving ? 'Creating...' : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {payFor && (
        <PaymentModal
          purchase={payFor}
          onClose={() => setPayFor(null)}
          onDone={() => { setPayFor(null); load(); }}
        />
      )}

      {/* Invoice Modal */}
      {invoiceFor && (
        <InvoiceModal
          purchase={invoiceFor}
          onClose={() => setInvoiceFor(null)}
        />
      )}
    </div>
  );
}

// ── Shared payment widget styles ──
const pw = {
  overlay:      { position:'fixed', inset:0, background:'rgba(0,0,0,0.85)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2000 },
  closeX:       { background:'transparent', border:'none', color:'rgba(255,255,255,0.6)', fontSize:20, cursor:'pointer' },
  selectModal:  { background:'#1e293b', borderRadius:20, border:'1px solid #334155', width:'100%', maxWidth:440, overflow:'hidden' },
  selectHeader: { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'20px 24px', borderBottom:'1px solid #334155' },
  selectTitle:  { fontSize:17, fontWeight:700, color:'#f1f5f9', margin:0 },
  selectAmt:    { padding:'16px 24px', background:'#0f172a', borderBottom:'1px solid #334155' },
  selectAmtLabel:{ fontSize:12, color:'#64748b', marginBottom:4 },
  selectAmtVal: { fontSize:24, fontWeight:800, color:'#10b981' },
  methodGrid:   { display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12, padding:20 },
  methodTile:   { borderRadius:14, padding:16, cursor:'pointer', textAlign:'center', border:'2px solid rgba(255,255,255,0.1)' },
  tileBadge:    { fontSize:9, fontWeight:700, color:'rgba(255,255,255,0.7)', letterSpacing:'0.1em', marginBottom:8 },
  tileIcon:     { fontSize:28, marginBottom:6 },
  tileLabel:    { color:'#fff', fontWeight:700, fontSize:14, marginBottom:3 },
  tileSub:      { color:'rgba(255,255,255,0.5)', fontSize:10 },
  khaltiWrap:   { width:'100%', maxWidth:380, borderRadius:20, overflow:'hidden', boxShadow:'0 20px 60px rgba(0,0,0,0.5)' },
  khaltiHeader: { background:'linear-gradient(135deg,#1a0533,#2d1b69)', padding:'0 0 20px' },
  khaltiTopBar: { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'16px 20px' },
  khaltiLogo:   { display:'flex', alignItems:'center', gap:8 },
  khaltiK:      { width:32, height:32, background:'#dc2626', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:16 },
  khaltiName:   { color:'#fff', fontWeight:700, fontSize:18 },
  khaltiBalance:{ padding:'0 20px', textAlign:'center' },
  balLabel:     { fontSize:12, color:'rgba(255,255,255,0.6)', marginBottom:4 },
  balAmount:    { fontSize:28, fontWeight:800, color:'#fff', letterSpacing:4 },
  khaltiBody:   { background:'#0f0a1e', padding:20, display:'flex', flexDirection:'column', gap:14 },
  payAmount:    { background:'rgba(220,38,38,0.1)', border:'1px solid rgba(220,38,38,0.3)', borderRadius:12, padding:16, textAlign:'center' },
  payAmtLabel:  { fontSize:11, color:'rgba(255,255,255,0.5)', marginBottom:4 },
  payAmtVal:    { fontSize:22, fontWeight:800, color:'#fff' },
  payAmtUsd:    { fontSize:12, color:'rgba(255,255,255,0.4)', marginTop:2 },
  kField:       { display:'flex', flexDirection:'column', gap:6 },
  kLabel:       { fontSize:12, color:'rgba(255,255,255,0.6)', fontWeight:500 },
  kPhoneRow:    { display:'flex', border:'1px solid rgba(255,255,255,0.15)', borderRadius:8, overflow:'hidden' },
  kPrefix:      { background:'rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.7)', padding:'10px 12px', fontSize:13, display:'flex', alignItems:'center' },
  kInput:       { flex:1, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.15)', borderRadius:8, color:'#fff', padding:'10px 12px', fontSize:13, outline:'none', width:'100%', boxSizing:'border-box' },
  kInfo:        { display:'flex', justifyContent:'space-between', fontSize:11, color:'rgba(255,255,255,0.4)' },
  khaltiPayBtn: { background:'#dc2626', border:'none', borderRadius:10, color:'#fff', padding:'14px', fontSize:15, fontWeight:700, cursor:'pointer', width:'100%' },
  kFooter:      { textAlign:'center', fontSize:10, color:'rgba(255,255,255,0.3)', marginTop:4 },
  esewaWrap:    { width:'100%', maxWidth:380, borderRadius:20, overflow:'hidden', boxShadow:'0 20px 60px rgba(0,0,0,0.5)' },
  esewaHeader:  { background:'linear-gradient(135deg,#14532d,#166534)', padding:'0 0 20px' },
  esewaTopBar:  { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'16px 20px' },
  esewaLogo:    { display:'flex', alignItems:'center', gap:8 },
  esewaE:       { width:32, height:32, background:'#60BB46', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:16 },
  esewaName:    { color:'#fff', fontWeight:700, fontSize:18 },
  esewaBalance: { padding:'0 20px' },
  esewaBalCard: { background:'rgba(0,0,0,0.2)', borderRadius:12, padding:16 },
  esewaBody:    { background:'#0a1f0e', padding:20, display:'flex', flexDirection:'column', gap:14 },
  esewaAmtBox:  { background:'rgba(96,187,70,0.08)', border:'1px solid rgba(96,187,70,0.2)', borderRadius:12, padding:14 },
  esewaAmtRow:  { display:'flex', justifyContent:'space-between', marginBottom:6, fontSize:13 },
  eField:       { display:'flex', flexDirection:'column', gap:6 },
  eLabel:       { fontSize:12, color:'rgba(255,255,255,0.6)', fontWeight:500 },
  eInput:       { background:'rgba(255,255,255,0.05)', border:'1px solid rgba(96,187,70,0.3)', borderRadius:8, color:'#fff', padding:'10px 12px', fontSize:13, outline:'none', width:'100%', boxSizing:'border-box' },
  esewaSecure:  { display:'flex', justifyContent:'space-between', fontSize:11, color:'rgba(255,255,255,0.4)' },
  esewaPayBtn:  { background:'#60BB46', border:'none', borderRadius:10, color:'#fff', padding:'14px', fontSize:15, fontWeight:700, cursor:'pointer', width:'100%' },
  cashWrap:     { width:'100%', maxWidth:360, borderRadius:20, overflow:'hidden', background:'#1e293b', border:'1px solid #334155', boxShadow:'0 20px 60px rgba(0,0,0,0.5)' },
  cashHeader:   { background:'linear-gradient(135deg,#064e3b,#065f46)', padding:'24px 20px', textAlign:'center', position:'relative' },
  cashIcon:     { fontSize:48, marginBottom:8 },
  cashTitle:    { fontSize:20, fontWeight:700, color:'#fff' },
  cashSub:      { fontSize:12, color:'rgba(255,255,255,0.6)', marginTop:4 },
  cashBody:     { padding:20, display:'flex', flexDirection:'column', gap:16 },
  cashAmtBox:   { background:'rgba(16,185,129,0.1)', border:'1px solid rgba(16,185,129,0.2)', borderRadius:12, padding:16, textAlign:'center' },
  cashAmtLabel: { fontSize:12, color:'#64748b', marginBottom:4 },
  cashAmtVal:   { fontSize:28, fontWeight:800, color:'#10b981' },
  cashNote:     { background:'rgba(16,185,129,0.05)', border:'1px solid rgba(16,185,129,0.15)', borderRadius:8, padding:12, fontSize:12, color:'#6ee7b7', lineHeight:1.6 },
  cashPayBtn:   { background:'#10b981', border:'none', borderRadius:10, color:'#fff', padding:'14px', fontSize:15, fontWeight:700, cursor:'pointer', width:'100%' },
};

const inv = {
  doc:        { background:'#fff', borderRadius:20, width:'100%', maxWidth:600, maxHeight:'90vh', overflowY:'auto', padding:32 },
  header:     { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 },
  logoBox:    { width:40, height:40, borderRadius:10, background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:18, marginBottom:8 },
  title:      { fontSize:28, fontWeight:900, color:'#0f172a', textTransform:'uppercase', margin:'0 0 4px' },
  company:    { fontSize:11, fontWeight:700, color:'#3b82f6', letterSpacing:'0.1em', textTransform:'uppercase' },
  invNum:     { fontSize:14, fontWeight:700, color:'#0f172a' },
  invDate:    { fontSize:12, color:'#64748b', marginTop:4 },
  paidBadge:  { display:'inline-block', padding:'4px 12px', borderRadius:20, fontSize:11, fontWeight:700, marginTop:8, border:'1px solid #e2e8f0' },
  divider:    { height:2, background:'linear-gradient(90deg,#3b82f6,#8b5cf6)', borderRadius:10, margin:'16px 0' },
  metaRow:    { display:'flex', justifyContent:'space-between', marginBottom:16 },
  metaLabel:  { fontSize:10, fontWeight:700, color:'#94a3b8', letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:4 },
  metaVal:    { fontSize:14, fontWeight:700, color:'#0f172a' },
  table:      { width:'100%', borderCollapse:'collapse', marginBottom:20 },
  th:         { padding:'10px 12px', textAlign:'left', fontSize:11, color:'#64748b', fontWeight:600, borderBottom:'2px solid #e2e8f0', background:'#f8fafc' },
  td:         { padding:'12px', fontSize:13, color:'#334155', borderBottom:'1px solid #f1f5f9' },
  totalBox:   { background:'#f8fafc', borderRadius:10, padding:14, marginBottom:16 },
  totalRow:   { display:'flex', justifyContent:'space-between', fontSize:13, color:'#334155', marginBottom:6 },
  grandTotal: { borderTop:'2px solid #e2e8f0', paddingTop:10, marginTop:4, fontSize:16, fontWeight:800, color:'#0f172a' },
  footer:     { textAlign:'center', borderTop:'1px solid #e2e8f0', paddingTop:14 },
  txn:        { fontFamily:'monospace', fontSize:11, color:'#94a3b8' },
  thanks:     { fontSize:12, color:'#64748b', marginTop:4 },
  actions:    { display:'flex', gap:10, marginTop:16 },
  printBtn:   { flex:1, padding:'10px', borderRadius:8, border:'none', background:'#3b82f6', color:'#fff', cursor:'pointer', fontSize:13, fontWeight:600 },
  closeBtn:   { padding:'10px 20px', borderRadius:8, border:'1px solid #e2e8f0', background:'transparent', color:'#64748b', cursor:'pointer', fontSize:13 },
};

const s = {
  page:{fontFamily:'Inter,sans-serif'},
  header:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20},
  h1:{fontSize:22,fontWeight:700,color:'#f1f5f9',margin:0},
  btnP:{display:'flex',alignItems:'center',gap:6,padding:'9px 16px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer'},
  statsRow:{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:20},
  statCard:{background:'#1e293b',borderRadius:10,padding:16,border:'1px solid #334155'},
  statLabel:{fontSize:12,color:'#64748b',marginTop:4},
  rfqPanel:{background:'#1e293b',border:'1px solid #334155',borderRadius:12,padding:16,marginBottom:20},
  rfqHeader:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10},
  rfqTitle:{fontSize:15,fontWeight:700,color:'#f1f5f9',margin:0},
  rfqSubtitle:{fontSize:12,color:'#94a3b8',marginTop:3},
  rfqCount:{fontSize:12,color:'#60a5fa'},
  rfqEmpty:{padding:'20px 0',textAlign:'center',fontSize:12,color:'#94a3b8'},
  rfqList:{display:'flex',flexDirection:'column',gap:8},
  rfqRow:{display:'grid',gridTemplateColumns:'1fr 100px 120px 90px',alignItems:'center',gap:10,padding:'10px 12px',border:'1px solid #334155',borderRadius:8,background:'#0f172a'},
  rfqNumber:{fontSize:12,color:'#60a5fa'},
  rfqName:{fontSize:13,color:'#e2e8f0',marginTop:2},
  rfqStatus:{fontSize:11,textTransform:'capitalize',color:'#fbbf24'},
  rfqQuotes:{fontSize:12,color:'#94a3b8'},
  publishBtn:{padding:'6px 10px',border:'none',borderRadius:6,background:'#2563eb',color:'#fff',fontSize:11,fontWeight:600,cursor:'pointer'},
  tableWrap:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',overflow:'auto'},
  loading:{color:'#64748b',textAlign:'center',padding:40},
  table:{width:'100%',borderCollapse:'collapse',minWidth:1000},
  th:{padding:'12px 14px',textAlign:'left',fontSize:12,color:'#64748b',fontWeight:600,borderBottom:'1px solid #334155'},
  tr:{borderBottom:'1px solid rgba(51,65,85,0.5)'},
  td:{padding:'10px 14px',fontSize:13,color:'#cbd5e1'},
  sBadge:{padding:'3px 10px',borderRadius:10,fontSize:11,fontWeight:600},
  payBtn:{padding:'5px 12px',borderRadius:6,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',cursor:'pointer',fontSize:11,fontWeight:600},
  invBtn:{padding:'5px 12px',borderRadius:6,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:11},
  sel:{padding:'5px 8px',borderRadius:6,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:12,outline:'none'},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000},
  modal:{background:'#1e293b',borderRadius:16,border:'1px solid #334155',width:'100%',maxWidth:500},
  mh:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 24px',borderBottom:'1px solid #334155'},
  mt:{fontSize:17,fontWeight:700,color:'#f1f5f9',margin:0},
  cb:{background:'transparent',border:'none',color:'#64748b',cursor:'pointer',fontSize:18},
  mf:{padding:24,display:'flex',flexDirection:'column',gap:14},
  fgrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14},
  field:{display:'flex',flexDirection:'column',gap:5},
  label:{fontSize:12,fontWeight:500,color:'#94a3b8'},
  input:{padding:'9px 12px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none'},
  totalPreview:{background:'rgba(59,130,246,0.1)',border:'1px solid rgba(59,130,246,0.2)',borderRadius:8,padding:'10px 14px',color:'#60a5fa',fontSize:14,fontWeight:600},
  mfoot:{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:8},
  cancelBtn:{padding:'9px 20px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:13},
  saveBtn:{padding:'9px 20px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',cursor:'pointer',fontSize:13,fontWeight:600},
};
