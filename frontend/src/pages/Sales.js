// src/pages/Sales.js
import { Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import API from '../utils/api';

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
          <label style={pw.kLabel}>Khalti Registered Mobile</label>
          <div style={pw.kPhoneRow}>
            <span style={pw.kPrefix}>+977</span>
            <input style={pw.kInput} placeholder="98XXXXXXXX" maxLength={10}
              value={phone} onChange={e => setPhone(e.target.value)}/>
          </div>
        </div>
        <div style={pw.kField}>
          <label style={pw.kLabel}>Khalti MPIN</label>
          <input style={pw.kInput} type="password" placeholder="Enter 4-digit MPIN" maxLength={4}
            value={pin} onChange={e => setPin(e.target.value)}/>
        </div>
        <div style={pw.kInfo}>
          <div>256-bit SSL Secured</div>
          <div>Instant Confirmation</div>
        </div>
        <button onClick={() => onPay('khalti', { phone, pin })}
          style={pw.khaltiPayBtn}>
          Pay NPR {(parseFloat(amount||0)*133).toFixed(2)}
        </button>
        <div style={pw.kFooter}>Powered by Khalti Digital Wallet</div>
      </div>
    </div>
  );
}

// ── eSewa UI ──
function EsewaUI({ amount, onPay, onClose }) {
  const [id, setId] = useState('');
  const [pwd, setPwd] = useState('');
  const [token, setToken] = useState('');
  const vat = parseFloat(amount||0) * 0.13;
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
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.6)', marginTop:4 }}>Reward Points: XXXX.XX →</div>
          </div>
        </div>
      </div>
      <div style={pw.esewaBody}>
        <div style={pw.esewaAmtBox}>
          <div style={pw.esewaAmtRow}>
            <span style={{ color:'#86efac' }}>Amount</span>
            <span style={{ color:'#fff', fontWeight:600 }}>${parseFloat(amount||0).toFixed(2)}</span>
          </div>
          <div style={pw.esewaAmtRow}>
            <span style={{ color:'#86efac' }}>VAT (13%)</span>
            <span style={{ color:'#fbbf24' }}>${vat.toFixed(2)}</span>
          </div>
          <div style={{ ...pw.esewaAmtRow, borderTop:'1px solid rgba(96,187,70,0.3)', paddingTop:8, marginTop:4 }}>
            <span style={{ color:'#fff', fontWeight:700 }}>Total</span>
            <span style={{ color:'#60BB46', fontWeight:800, fontSize:16 }}>${total.toFixed(2)}</span>
          </div>
        </div>
        <div style={pw.eField}>
          <label style={pw.eLabel}>📱 📱 📱 📱 eSewa ID (Phone/Email)</label>
          <input style={pw.eInput} placeholder="eSewa ID"
            value={id} onChange={e => setId(e.target.value)}/>
        </div>
        <div style={pw.eField}>
          <label style={pw.eLabel}>Password</label>
          <input style={pw.eInput} type="password" placeholder="Password"
            value={pwd} onChange={e => setPwd(e.target.value)}/>
        </div>
        <div style={pw.eField}>
          <label style={pw.eLabel}>Token</label>
          <input style={pw.eInput} placeholder="Token" maxLength={6}
            value={token} onChange={e => setToken(e.target.value)}/>
        </div>
        <div style={pw.esewaSecure}>
          <span>256-bit SSL</span>
          <span>NRB Approved</span>
          <span>Instant</span>
        </div>
        <button onClick={() => onPay('esewa', { id, pwd, token })}
          style={pw.esewaPayBtn}>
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
        <div style={pw.cashIcon}>$</div>
        <div style={pw.cashTitle}>Cash Payment</div>
        <div style={pw.cashSub}>Manual transaction</div>
      </div>
      <div style={pw.cashBody}>
        <div style={pw.cashAmtBox}>
          <div style={pw.cashAmtLabel}>Amount to Collect</div>
          <div style={pw.cashAmtVal}>${parseFloat(amount||0).toFixed(2)}</div>
        </div>
        <div style={pw.cashNote}>
          This will record a cash payment and mark the transaction as paid immediately.
        </div>
        <button onClick={() => onPay('cash', {})} style={pw.cashPayBtn}>
          Confirm Cash Receipt
        </button>
      </div>
    </div>
  );
}

// ── Payment Modal ──
function PaymentModal({ sale, onClose, onDone }) {
  const [method, setMethod] = useState(null);
  const handlePay = async (m, details) => {
    try {
      if (m === 'cash') {
        await API.post('/payments/cash', {
          amount: sale.total_amount,
          description: `Sale #${sale.id} - ${sale.product_name}`,
          sale_id: sale.id,
          customer_name: sale.customer_name,
        });
        toast.success('Cash payment recorded!');
        onDone();
      } else if (m === 'khalti') {
        const res = await API.post('/payments/khalti/initiate', {
          amount: sale.total_amount,
          description: `Sale #${sale.id}`,
          sale_id: sale.id,
          customer_name: sale.customer_name,
          customer_phone: details.phone,
        });
        if (res.data.payment_url) {
          window.open(res.data.payment_url, '_blank');
          toast.success('Redirecting to Khalti...');
          onDone();
        }
      } else if (m === 'esewa') {
        const res = await API.post('/payments/esewa/initiate', {
          amount: sale.total_amount,
          description: `Sale #${sale.id}`,
          sale_id: sale.id,
          customer_name: sale.customer_name,
          customer_phone: details.id,
        });
        if (res.data.esewa_url) {
          const formEl = document.createElement('form');
          formEl.method = 'POST';
          formEl.action = res.data.esewa_url;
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

  if (method === 'khalti') return (
    <div style={pw.overlay}>
      <KhaltiUI amount={sale.total_amount} onPay={handlePay} onClose={() => setMethod(null)}/>
    </div>
  );
  if (method === 'esewa') return (
    <div style={pw.overlay}>
      <EsewaUI amount={sale.total_amount} onPay={handlePay} onClose={() => setMethod(null)}/>
    </div>
  );
  if (method === 'cash') return (
    <div style={pw.overlay}>
      <CashUI amount={sale.total_amount} onPay={handlePay} onClose={() => setMethod(null)}/>
    </div>
  );

  return (
    <div style={pw.overlay} onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={pw.selectModal}>
        <div style={pw.selectHeader}>
          <h3 style={pw.selectTitle}>Select Payment Method</h3>
          <button onClick={onClose} style={pw.closeX}>✕</button>
        </div>
        <div style={pw.selectAmt}>
          <div style={pw.selectAmtLabel}>Sale #{sale.id} — {sale.product_name}</div>
          <div style={pw.selectAmtVal}>${parseFloat(sale.total_amount||0).toFixed(2)}</div>
        </div>
        <div style={pw.methodGrid}>
          {[
            { key:'cash',   bg:'linear-gradient(135deg,#064e3b,#065f46)', icon:'$', label:'Cash',   sub:'Instant · No redirect',  badge:'INSTANT'  },
            { key:'khalti', bg:'linear-gradient(135deg,#3b1a7a,#5C2D91)', icon:'K', label:'Khalti', sub:'Nepal Digital Wallet',    badge:'POPULAR'  },
            { key:'esewa',  bg:'linear-gradient(135deg,#1a3a12,#2d5a1b)', icon:'e', label:'eSewa',  sub:"Nepal's #1 Payment",      badge:'TRUSTED'  },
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
function InvoiceModal({ sale, onClose }) {
  return (
    <div style={pw.overlay} onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={inv.doc}>
        <div style={inv.header}>
          <div>
            <div style={inv.logoBox}>S</div>
            <div style={inv.title}>INVOICE</div>
            <div style={inv.company}>SCM Supply Chain System</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={inv.invNum}>#{String(sale.id).padStart(6,'0')}</div>
            <div style={inv.invDate}>{new Date(sale.sale_date).toLocaleDateString()}</div>
            <div style={{ ...inv.paidBadge, background: sale.payment_status==='paid'?'#dcfce7':'#fef9c3', color: sale.payment_status==='paid'?'#166534':'#854d0e' }}>
              {sale.payment_status==='paid' ? 'PAID' : 'PENDING'}
            </div>
          </div>
        </div>
        <div style={inv.divider}/>
        <div style={inv.metaRow}>
          <div>
            <div style={inv.metaLabel}>BILLED TO</div>
            <div style={inv.metaVal}>{sale.customer_name || 'Walk-in'}</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={inv.metaLabel}>PAYMENT METHOD</div>
            <div style={inv.metaVal}>
              {sale.payment_method==='khalti'?'Khalti':sale.payment_method==='esewa'?'eSewa':'Cash'}
            </div>
          </div>
        </div>
        <div style={inv.divider}/>
        <table style={inv.table}>
          <thead>
            <tr style={{ background:'#f8fafc' }}>
              <th style={inv.th}>Product</th>
              <th style={{ ...inv.th, textAlign:'center' }}>Qty</th>
              <th style={{ ...inv.th, textAlign:'right' }}>Unit Price</th>
              <th style={{ ...inv.th, textAlign:'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={inv.td}>{sale.product_name} ({sale.category})</td>
              <td style={{ ...inv.td, textAlign:'center' }}>{sale.quantity}</td>
              <td style={{ ...inv.td, textAlign:'right' }}>${parseFloat(sale.unit_price||0).toFixed(2)}</td>
              <td style={{ ...inv.td, textAlign:'right', fontWeight:700 }}>${parseFloat(sale.total_amount||0).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
        <div style={inv.totalBox}>
          <div style={inv.totalRow}>
            <span style={{ color:'#64748b' }}>Subtotal</span>
            <span>${parseFloat(sale.total_amount||0).toFixed(2)}</span>
          </div>
          {sale.discount > 0 && (
            <div style={inv.totalRow}>
              <span style={{ color:'#64748b' }}>Discount</span>
              <span style={{ color:'#10b981' }}>-{sale.discount}%</span>
            </div>
          )}
          <div style={{ ...inv.totalRow, ...inv.grandTotal }}>
            <span>TOTAL PAID</span>
            <span style={{ color:'#10b981' }}>${parseFloat(sale.total_amount||0).toFixed(2)}</span>
          </div>
        </div>
        <div style={inv.footer}>
          <div style={inv.txn}>Sale ID: #{sale.id}</div>
          <div style={inv.thanks}>Thank you for your business! </div>
        </div>
        <div style={inv.actions}>
          <button onClick={() => window.print()} style={s.printBtn}>Print</button>
          <button onClick={onClose} style={inv.closeBtn}> Close</button>
        </div>
      </div>
    </div>
  );
}

export default function Sales() {
  const [sales,       setSales]       = useState([]);
  const [inventory,   setInventory]   = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [showModal,   setShowModal]   = useState(false);
  const [payFor,      setPayFor]      = useState(null);
  const [invoiceFor,  setInvoiceFor]  = useState(null);
  const [returnFor,   setReturnFor]   = useState(null);
  const [form,        setForm]        = useState({ product_id:'', quantity:1, customer_name:'Walk-in', payment_method:'cash' });
  const [saving,      setSaving]      = useState(false);
  const [search,      setSearch]      = useState('');

  const load = async () => {
    setLoading(true);
    const [s, i] = await Promise.all([
      API.get('/sales'),
      API.get('/inventory', { params:{ per_page:500 } })
    ]);
    setSales(s.data.items || []);
    setInventory(i.data.items || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const submit = async e => {
    e.preventDefault(); setSaving(true);
    try {
      await API.post('/sales', form);
      toast.success('Sale recorded!');
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setSaving(false); }
  };

  const submitOrderReturn = async event => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await API.post(`/orders/${returnFor.id}/returns`, {
        sale_id: returnFor.id,
        quantity: Number(formData.get('quantity')),
        branch_id: formData.get('branch_id') || null,
        return_type: formData.get('return_type'),
        reason: formData.get('reason'),
      });
      toast.success('Return/RTO requested');
      setReturnFor(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not request return');
    } finally {
      setSaving(false);
    }
  };

  const filtered = sales.filter(s =>
    s.product_name?.toLowerCase().includes(search.toLowerCase()) ||
    s.customer_name?.toLowerCase().includes(search.toLowerCase())
  );
  const fmt = n => `NPR ${Number(n||0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.h1}>Sales Orders</h1>
        <div style={s.actions}>
          <div style={s.searchWrap}>
            <Search size={16} style={s.si}/>
            <input style={s.si2} placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}/>
          </div>
          <button onClick={() => setShowModal(true)} style={s.btnP}><Plus size={16}/> New Sale</button>
        </div>
      </div>

      <div style={s.summaryRow}>
        {[
          { label:'Total Sales',   val: sales.length,                                              color:'#0f5a8a' },
          { label:'Total Revenue', val: fmt(sales.reduce((a,x)=>a+Number(x.total_amount||0),0)),   color:'#0f766e' },
          { label:'Total Profit',  val: fmt(sales.reduce((a,x)=>a+Number(x.profit||0),0)),         color:'#10202e' },
        ].map(c => (
          <div key={c.label} style={{ ...s.sumCard, borderTop:`3px solid ${c.color}` }}>
            <div style={{ color:c.color, fontSize:22, fontWeight:700 }}>{c.val}</div>
            <div style={s.sumLabel}>{c.label}</div>
          </div>
        ))}
      </div>

      <div style={s.tableWrap}>
        {loading ? <div style={s.loading}>Loading...</div> : (
          <table style={s.table}>
            <thead>
              <tr>
                {['ID','Product','Category','Customer','Qty','Total','Profit','Status','Date','Pay','Invoice','Return/RTO'].map(h =>
                  <th key={h} style={s.th}>{h}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map(sale => (
                <tr key={sale.id} style={s.tr}>
                  <td style={{ ...s.td, color:'#64748b' }}>#{sale.id}</td>
                  <td style={s.td}>{sale.product_name}</td>
                  <td style={s.td}><span style={s.badge}>{sale.category}</span></td>
                  <td style={s.td}>{sale.customer_name}</td>
                  <td style={s.td}>{sale.quantity}</td>
                  <td style={{ ...s.td, color:'#10b981', fontWeight:600 }}>{fmt(sale.total_amount)}</td>
                  <td style={{ ...s.td, color: sale.profit>=0?'#3b82f6':'#ef4444' }}>{fmt(sale.profit)}</td>
                  <td style={s.td}>
                    <span style={{ ...s.payBadge,
                      background: sale.payment_status==='paid'?'rgba(16,185,129,0.15)':'rgba(245,158,11,0.15)',
                      color:      sale.payment_status==='paid'?'#10b981':'#f59e0b'
                    }}>
                      {sale.payment_status==='paid'?'Paid':'Pending'}
                    </span>
                  </td>
                  <td style={{ ...s.td, color:'#64748b' }}>{new Date(sale.sale_date).toLocaleDateString()}</td>
                  <td style={s.td}>
                    {sale.payment_status !== 'paid'
                      ? <button onClick={() => setPayFor(sale)} style={s.payBtn}>Pay</button>
                      : <span style={{ color:'#10b981', fontSize:12 }}>Paid</span>
                    }
                  </td>
                  <td style={s.td}>
                    <button onClick={() => setInvoiceFor(sale)} style={s.invBtn}>Invoice</button>
                  </td>
                  <td style={s.td}>
                    <button onClick={() => setReturnFor(sale)} style={s.invBtn}>Return/RTO</button>
                  </td>
                </tr>
              ))}
              {filtered.length===0 &&
                <tr><td colSpan={12} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No sales found</td></tr>
              }
            </tbody>
          </table>
        )}
      </div>

      {/* New Sale Modal */}
      {showModal && (
        <div style={s.overlay} onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>Record New Sale</h3>
              <button onClick={() => setShowModal(false)} style={s.cb}>✕</button>
            </div>
            <form onSubmit={submit} style={s.mf}>
              <div style={s.field}>
                <label style={s.label}>Product *</label>
                <select style={s.input} required value={form.product_id}
                  onChange={e => setForm({...form, product_id:e.target.value})}>
                  <option value="">Select product...</option>
                  {inventory.map(i =>
                    <option key={i.id} value={i.id}>{i.name} (Stock: {i.stock_quantity}) - ${i.price}</option>
                  )}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Quantity *</label>
                <input style={s.input} type="number" min="1" required value={form.quantity}
                  onChange={e => setForm({...form, quantity:parseInt(e.target.value)})}/>
              </div>
              <div style={s.field}>
                <label style={s.label}>Customer Name</label>
                <input style={s.input} value={form.customer_name}
                  onChange={e => setForm({...form, customer_name:e.target.value})} placeholder="Walk-in"/>
              </div>
              <div style={s.field}>
                <label style={s.label}>Payment Method</label>
                <select style={s.input} value={form.payment_method}
                  onChange={e => setForm({...form, payment_method:e.target.value})}>
                  <option value="cash">Cash</option>
                  <option value="khalti">Khalti</option>
                  <option value="esewa">eSewa</option>
                  <option value="card">Card</option>
                  <option value="transfer">Bank Transfer</option>
                </select>
              </div>
              <div style={s.mfoot}>
                <button type="button" onClick={() => setShowModal(false)} style={s.cancelBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={s.saveBtn}>
                  {saving ? 'Processing...' : 'Record Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {returnFor && (
        <div style={pw.overlay} onClick={(event) => event.target === event.currentTarget && setReturnFor(null)}>
          <div style={pw.selectModal}>
            <div style={pw.selectHeader}>
              <h3 style={pw.selectTitle}>Return / RTO — Sale #{returnFor.id}</h3>
              <button onClick={() => setReturnFor(null)} style={pw.closeX}>✕</button>
            </div>
            <form onSubmit={submitOrderReturn} style={{ padding:20, display:'grid', gap:12 }}>
              <label style={{ display:'grid', gap:6, color:'#475569', fontSize:12, fontWeight:600 }}>
                Return type
                <select name="return_type" style={{ ...s.formInput }}>
                  <option value="return">Customer return</option>
                  <option value="rto">RTO — return to origin</option>
                </select>
              </label>
              <label style={{ display:'grid', gap:6, color:'#475569', fontSize:12, fontWeight:600 }}>
                Quantity
                <input name="quantity" type="number" min="0.01" step="0.01" max={returnFor.quantity} defaultValue={returnFor.quantity} required style={s.formInput} />
              </label>
              <label style={{ display:'grid', gap:6, color:'#475569', fontSize:12, fontWeight:600 }}>
                Branch / godown ID
                <input name="branch_id" type="number" min="1" style={s.formInput} />
              </label>
              <label style={{ display:'grid', gap:6, color:'#475569', fontSize:12, fontWeight:600 }}>
                Reason
                <input name="reason" required style={s.formInput} placeholder="Damage, refused delivery, wrong item..." />
              </label>
              <button type="submit" style={s.primaryBtn} disabled={saving}>{saving ? 'Submitting...' : 'Submit Request'}</button>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {payFor && (
        <PaymentModal
          sale={payFor}
          onClose={() => setPayFor(null)}
          onDone={() => { setPayFor(null); load(); }}
        />
      )}

      {/* Invoice Modal */}
      {invoiceFor && (
        <InvoiceModal
          sale={invoiceFor}
          onClose={() => setInvoiceFor(null)}
        />
      )}
    </div>
  );
}

// ── Payment widget styles ──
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
  methodTile:   { borderRadius:14, padding:16, cursor:'pointer', textAlign:'center', border:'2px solid rgba(255,255,255,0.1)', transition:'all .15s' },
  tileBadge:    { fontSize:9, fontWeight:700, color:'rgba(255,255,255,0.7)', letterSpacing:'0.1em', marginBottom:8 },
  tileIcon:     { fontSize:28, marginBottom:6 },
  tileLabel:    { color:'#fff', fontWeight:700, fontSize:14, marginBottom:3 },
  tileSub:      { color:'rgba(255,255,255,0.5)', fontSize:10 },
  // Khalti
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
  // eSewa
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
  // Cash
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

// ── Invoice styles (light/print) ──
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
  actions:{display:'flex',gap:10},
  searchWrap:{position:'relative'},
  si:{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'#475569'},
  si2:{padding:'9px 12px 9px 34px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none',width:200},
  btnP:{display:'flex',alignItems:'center',gap:6,padding:'9px 16px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer'},
  summaryRow:{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:16,marginBottom:20},
  sumCard:{background:'#1e293b',borderRadius:10,padding:16,border:'1px solid #334155'},
  sumLabel:{fontSize:12,color:'#64748b',marginTop:4},
  tableWrap:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',overflow:'auto'},
  loading:{color:'#64748b',textAlign:'center',padding:40},
  table:{width:'100%',borderCollapse:'collapse',minWidth:900},
  th:{padding:'12px 14px',textAlign:'left',fontSize:12,color:'#64748b',fontWeight:600,borderBottom:'1px solid #334155'},
  tr:{borderBottom:'1px solid rgba(51,65,85,0.5)'},
  td:{padding:'10px 14px',fontSize:13,color:'#cbd5e1'},
  badge:{background:'rgba(139,92,246,0.15)',color:'#a78bfa',padding:'2px 8px',borderRadius:10,fontSize:11,fontWeight:600},
  payBadge:{padding:'3px 10px',borderRadius:10,fontSize:11,fontWeight:600},
  payBtn:{padding:'5px 12px',borderRadius:6,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',cursor:'pointer',fontSize:11,fontWeight:600},
  invBtn:{padding:'5px 12px',borderRadius:6,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:11},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000},
  modal:{background:'#1e293b',borderRadius:16,border:'1px solid #334155',width:'100%',maxWidth:480},
  mh:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 24px',borderBottom:'1px solid #334155'},
  mt:{fontSize:17,fontWeight:700,color:'#f1f5f9',margin:0},
  cb:{background:'transparent',border:'none',color:'#64748b',cursor:'pointer',fontSize:18},
  mf:{padding:24,display:'flex',flexDirection:'column',gap:14},
  field:{display:'flex',flexDirection:'column',gap:5},
  label:{fontSize:12,fontWeight:500,color:'#94a3b8'},
  input:{padding:'9px 12px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none'},
  mfoot:{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:8},
  cancelBtn:{padding:'9px 20px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:13},
  saveBtn:{padding:'9px 20px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',cursor:'pointer',fontSize:13,fontWeight:600},
};
