// src/pages/Payments.js
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import API from '../utils/api';

// ── Method configs with proper branding ──
const METHODS = {
  cash: {
    label:'Cash', color:'#10b981', bg:'#064e3b',
    gradient:'linear-gradient(135deg,#065f46,#064e3b)',
    icon: () => (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx="8" fill="#10b981" opacity="0.2"/>
        <text x="16" y="22" textAnchor="middle" fontSize="18">💵</text>
      </svg>
    ),
    UI: ({ form, setForm }) => (
      <div style={ms.cashBox}>
        <div style={ms.cashHeader}>
          <div style={ms.cashIcon}>💵</div>
          <div>
            <div style={ms.cashTitle}>Cash Payment</div>
            <div style={ms.cashSub}>Manual cash transaction</div>
          </div>
        </div>
        <div style={ms.cashNote}>
          📋 This will record a manual cash payment and mark the transaction as paid immediately.
        </div>
      </div>
    )
  },
  khalti: {
    label:'Khalti', color:'#5C2D91', bg:'#2d1854',
    gradient:'linear-gradient(135deg,#5C2D91,#7B3FAD)',
    icon: () => (
      <div style={{ background:'linear-gradient(135deg,#5C2D91,#7B3FAD)', borderRadius:10, width:48, height:48, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:13 }}>K</div>
    ),
    UI: ({ form, setForm }) => (
      <div style={ms.khaltiBox}>
        <div style={ms.khaltiHeader}>
          <div style={{ background:'linear-gradient(135deg,#5C2D91,#7B3FAD)', borderRadius:12, padding:'8px 16px', display:'inline-flex', alignItems:'center', gap:8 }}>
            <div style={{ width:24, height:24, background:'#fff', borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', color:'#5C2D91', fontWeight:900, fontSize:12 }}>K</div>
            <span style={{ color:'#fff', fontWeight:700, fontSize:16 }}>Khalti</span>
          </div>
          <div style={{ color:'#c4b5fd', fontSize:12, marginTop:8 }}>Nepal's Digital Wallet</div>
        </div>
        <div style={ms.khaltiField}>
          <label style={ms.fieldLabel}>📱 Khalti Registered Phone *</label>
          <div style={ms.phoneInput}>
            <span style={ms.phonePrefix}>+977</span>
            <input style={ms.phoneInner} placeholder="98XXXXXXXX" maxLength={10}
              value={form.customer_phone || ''}
              onChange={e => setForm({...form, customer_phone:e.target.value})}/>
          </div>
        </div>
        <div style={ms.khaltiField}>
          <label style={ms.fieldLabel}>👤 Account Name</label>
          <input style={ms.khaltiInput} placeholder="Full name on Khalti"
            value={form.customer_name || ''}
            onChange={e => setForm({...form, customer_name:e.target.value})}/>
        </div>
        <div style={ms.khaltiInfo}>
          <div style={ms.infoRow}>🔒 Secured by Khalti Payment Gateway</div>
          <div style={ms.infoRow}>✅ Instant payment confirmation</div>
          <div style={ms.infoRow}>📱 You will be redirected to Khalti</div>
        </div>
      </div>
    )
  },
  esewa: {
    label:'eSewa', color:'#60BB46', bg:'#1a3a12',
    gradient:'linear-gradient(135deg,#2d5a1b,#3d7a25)',
    icon: () => (
      <div style={{ background:'linear-gradient(135deg,#60BB46,#4a9a35)', borderRadius:10, width:48, height:48, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:13 }}>e</div>
    ),
    UI: ({ form, setForm }) => (
      <div style={ms.esewaBox}>
        <div style={ms.esewaHeader}>
          <div style={{ background:'linear-gradient(135deg,#60BB46,#4a9a35)', borderRadius:12, padding:'8px 20px', display:'inline-flex', alignItems:'center', gap:8 }}>
            <div style={{ width:28, height:28, background:'#fff', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', color:'#60BB46', fontWeight:900, fontSize:14 }}>e</div>
            <span style={{ color:'#fff', fontWeight:700, fontSize:16 }}>eSewa</span>
          </div>
          <div style={{ color:'#86efac', fontSize:12, marginTop:8 }}>Nepal's #1 Digital Payment</div>
        </div>
        <div style={ms.esewaField}>
          <label style={{ ...ms.fieldLabel, color:'#86efac' }}>📱 eSewa ID (Phone/Email) *</label>
          <input style={{ ...ms.esewaInput }} placeholder="9800000000 or email@example.com"
            value={form.customer_phone || ''}
            onChange={e => setForm({...form, customer_phone:e.target.value})}/>
        </div>
        <div style={ms.esewaField}>
          <label style={{ ...ms.fieldLabel, color:'#86efac' }}>👤 Account Name</label>
          <input style={ms.esewaInput} placeholder="Name on eSewa account"
            value={form.customer_name || ''}
            onChange={e => setForm({...form, customer_name:e.target.value})}/>
        </div>
        <div style={ms.esewaBreakdown}>
          <div style={ms.breakdownRow}>
            <span style={{ color:'#86efac' }}>Amount</span>
            <span style={{ color:'#fff', fontWeight:600 }}>${parseFloat(form.amount||0).toFixed(2)}</span>
          </div>
          <div style={ms.breakdownRow}>
            <span style={{ color:'#86efac' }}>Service Fee</span>
            <span style={{ color:'#fbbf24' }}>$0.00</span>
          </div>
          <div style={{ ...ms.breakdownRow, borderTop:'1px solid rgba(96,187,70,0.3)', paddingTop:8, marginTop:4 }}>
            <span style={{ color:'#fff', fontWeight:700 }}>Total (incl. 13% VAT)</span>
            <span style={{ color:'#60BB46', fontWeight:800, fontSize:16 }}>${(parseFloat(form.amount||0)*1.13).toFixed(2)}</span>
          </div>
        </div>
        <div style={ms.esewaInfo}>
          <span>🔒 256-bit SSL Secured</span>
          <span>🇳🇵 Nepal Rastra Bank Approved</span>
        </div>
      </div>
    )
  },
  card: {
    label:'Stripe', color:'#635BFF', bg:'#1a1870',
    gradient:'linear-gradient(135deg,#635BFF,#0073E6)',
    icon: () => (
      <div style={{ background:'linear-gradient(135deg,#635BFF,#0073E6)', borderRadius:10, width:48, height:48, display:'flex', alignItems:'center', justifyContent:'center' }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
          <path d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.591-7.305z"/>
        </svg>
      </div>
    ),
    UI: ({ form, setForm }) => {
      const [cardNum, setCardNum] = useState('');
      const [expiry,  setExpiry]  = useState('');
      const [cvc,     setCvc]     = useState('');
      const [name,    setName]    = useState('');

      const formatCard = v => v.replace(/\s/g,'').replace(/(.{4})/g,'$1 ').trim().slice(0,19);
      const formatExp  = v => v.replace(/\D/g,'').replace(/(\d{2})(\d)/,'$1/$2').slice(0,5);

      const cardBrand = cardNum.startsWith('4') ? '💳 Visa' : cardNum.startsWith('5') ? '💳 Mastercard' : cardNum.startsWith('3') ? '💳 Amex' : '💳 Card';

      return (
        <div style={ms.stripeBox}>
          {/* Card preview */}
          <div style={ms.cardPreview}>
            <div style={ms.cardChip}>
              <div style={ms.chip}/>
            </div>
            <div style={ms.cardNum}>{cardNum || '•••• •••• •••• ••••'}</div>
            <div style={ms.cardBottom}>
              <div>
                <div style={ms.cardSubLabel}>Card Holder</div>
                <div style={ms.cardSubVal}>{name || 'YOUR NAME'}</div>
              </div>
              <div style={{ textAlign:'right' }}>
                <div style={ms.cardSubLabel}>Expires</div>
                <div style={ms.cardSubVal}>{expiry || 'MM/YY'}</div>
              </div>
              <div style={ms.cardBrand}>{cardBrand}</div>
            </div>
          </div>

          {/* Card form */}
          <div style={ms.stripeField}>
            <label style={ms.stripeLabel}>Card Number</label>
            <input style={ms.stripeInput} placeholder="1234 5678 9012 3456" maxLength={19}
              value={cardNum} onChange={e => setCardNum(formatCard(e.target.value))}/>
          </div>
          <div style={ms.stripeField}>
            <label style={ms.stripeLabel}>Cardholder Name</label>
            <input style={ms.stripeInput} placeholder="Name on card"
              value={name}
              onChange={e => { setName(e.target.value); setForm({...form, customer_name:e.target.value}); }}/>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <div style={ms.stripeField}>
              <label style={ms.stripeLabel}>Expiry Date</label>
              <input style={ms.stripeInput} placeholder="MM/YY" maxLength={5}
                value={expiry} onChange={e => setExpiry(formatExp(e.target.value))}/>
            </div>
            <div style={ms.stripeField}>
              <label style={ms.stripeLabel}>CVC</label>
              <input style={ms.stripeInput} placeholder="•••" maxLength={4} type="password"
                value={cvc} onChange={e => setCvc(e.target.value.slice(0,4))}/>
            </div>
          </div>
          <div style={ms.stripeSecure}>
            <span>🔒</span>
            <span style={{ fontSize:11, color:'#94a3b8' }}>Secured by Stripe · 256-bit SSL encryption</span>
            <span style={{ marginLeft:'auto', fontSize:10, color:'#635BFF' }}>TEST: 4242 4242 4242 4242</span>
          </div>
        </div>
      );
    }
  }
};

const STATUS_STYLE = {
  success:{ color:'#10b981', bg:'rgba(16,185,129,0.15)', icon:'✅' },
  pending:{ color:'#f59e0b', bg:'rgba(245,158,11,0.15)',  icon:'⏳' },
  failed: { color:'#ef4444', bg:'rgba(239,68,68,0.15)',   icon:'❌' },
};

export default function Payments() {
  const [payments,    setPayments]    = useState([]);
  const [stats,       setStats]       = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [showModal,   setShowModal]   = useState(false);
  const [showInvoice, setShowInvoice] = useState(null);
  const [activeTab,   setActiveTab]   = useState('all');
  const [payStep,     setPayStep]     = useState(1);
  const [processing,  setProcessing]  = useState(false);
  const [paySuccess,  setPaySuccess]  = useState(null);

  const [form, setForm] = useState({
    method:'cash', amount:'', description:'',
    customer_name:'', customer_email:'', customer_phone:'',
    sale_id:'', order_id:'',
  });

  const load = async () => {
    setLoading(true);
    const [p, s] = await Promise.all([
      API.get('/payments'),
      API.get('/payments/stats').catch(() => ({ data:{} })),
    ]);
    setPayments(p.data.items || []);
    setStats(s.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const fmt = n => `$${Number(n||0).toLocaleString('en',{maximumFractionDigits:2})}`;

  const processPayment = async () => {
    if (!form.amount || parseFloat(form.amount) <= 0) {
      toast.error('Enter a valid amount'); return;
    }
    setProcessing(true);
    try {
      let result;
      if (form.method === 'cash') {
        const res = await API.post('/payments/cash', form);
        result = res.data;
        setPaySuccess({ method:'cash', txn_id:result.txn_id, amount:form.amount, name:form.customer_name||'Walk-in' });
        setPayStep(3);
        toast.success('✅ Cash payment recorded!');
        load();
      } else if (form.method === 'khalti') {
        const res = await API.post('/payments/khalti/initiate', form);
        if (res.data.payment_url) {
          window.open(res.data.payment_url, '_blank');
          setPaySuccess({ method:'khalti', txn_id:res.data.pidx, amount:form.amount, name:form.customer_name });
          setPayStep(3);
          toast.success('Redirecting to Khalti...');
        }
      } else if (form.method === 'esewa') {
        const res = await API.post('/payments/esewa/initiate', form);
        if (res.data.esewa_url) {
          const formEl = document.createElement('form');
          formEl.method = 'POST'; formEl.action = res.data.esewa_url;
          Object.entries(res.data.form_data).forEach(([k,v]) => {
            const inp = document.createElement('input');
            inp.type='hidden'; inp.name=k; inp.value=v;
            formEl.appendChild(inp);
          });
          document.body.appendChild(formEl);
          setPaySuccess({ method:'esewa', txn_id:res.data.txn_id, amount:res.data.total, name:form.customer_name });
          toast.success('Redirecting to eSewa...');
          formEl.submit();
        }
      } else if (form.method === 'card') {
        const res = await API.post('/payments/stripe/create-intent', form);
        if (res.data.client_secret) {
          setPaySuccess({ method:'card', txn_id:res.data.intent_id, amount:form.amount, name:form.customer_name });
          setPayStep(3);
          toast.success('Payment intent created!');
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  const filteredPayments = activeTab === 'all'
    ? payments
    : payments.filter(p => p.status === activeTab || p.method === activeTab);

  const MethodUI = form.method && METHODS[form.method]?.UI;

  return (
    <div style={s.page}>

      {/* Header */}
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>💳 Payment Management</h1>
          <p style={s.sub}>Cash · Khalti · eSewa · Stripe — All in one place</p>
        </div>
        <button onClick={() => { setShowModal(true); setPayStep(1); setPaySuccess(null); }} style={s.btnP}>
          + New Payment
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div style={s.statsRow}>
          {[
            { label:'Total Collected', val:fmt(stats.total_collected||0), color:'#10b981', icon:'💰', sub:'All successful' },
            { label:'Pending',         val:fmt(stats.pending_amount||0),  color:'#f59e0b', icon:'⏳', sub:'Awaiting confirmation' },
            { label:'Failed',          val:stats.failed_count||0,         color:'#ef4444', icon:'❌', sub:'Transactions' },
            { label:'Total Records',   val:payments.length,               color:'#3b82f6', icon:'📋', sub:'All payments' },
          ].map(c => (
            <div key={c.label} style={{ ...s.statCard, borderTop:`3px solid ${c.color}` }}>
              <div style={s.statTop}>
                <span style={{ fontSize:24 }}>{c.icon}</span>
                <div style={{ ...s.statVal, color:c.color }}>{c.val}</div>
              </div>
              <div style={s.statLabel}>{c.label}</div>
              <div style={s.statSub}>{c.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* Method cards */}
      <div style={s.methodStrip}>
        {Object.entries(METHODS).map(([key, m]) => {
          const stat = stats?.by_method?.find(x => x.method===key);
          return (
            <div key={key} style={{ ...s.methodCard, background:m.gradient }}>
              <div style={s.methodCardTop}>
                <div style={{ fontSize:22 }}>
                  {key==='cash'?'💵':key==='khalti'?'🟣':key==='esewa'?'🟢':'💳'}
                </div>
                <div style={{ color:'rgba(255,255,255,0.7)', fontSize:11 }}>{stat?.count||0} txns</div>
              </div>
              <div style={{ color:'#fff', fontWeight:700, fontSize:15 }}>{m.label}</div>
              <div style={{ color:'rgba(255,255,255,0.8)', fontSize:14, fontWeight:600, marginTop:4 }}>
                {fmt(stat?.total||0)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter tabs */}
      <div style={s.tabs}>
        {[['all','📋 All'],['success','✅ Success'],['pending','⏳ Pending'],['failed','❌ Failed'],
          ['cash','💵 Cash'],['khalti','🟣 Khalti'],['esewa','🟢 eSewa'],['card','💳 Stripe']
        ].map(([val,label]) => (
          <button key={val} onClick={() => setActiveTab(val)}
            style={{ ...s.tab, ...(activeTab===val?s.tabActive:{}) }}>{label}</button>
        ))}
      </div>

      {/* Table */}
      <div style={s.tableWrap}>
        {loading ? <div style={s.loading}>Loading...</div> : (
          <table style={s.table}>
            <thead><tr>
              {['ID','TXN ID','Amount','Method','Status','Description','Date','Invoice'].map(h =>
                <th key={h} style={s.th}>{h}</th>
              )}
            </tr></thead>
            <tbody>
              {filteredPayments.map(p => {
                const m  = METHODS[p.method] || METHODS.cash;
                const st = STATUS_STYLE[p.status] || STATUS_STYLE.pending;
                return (
                  <tr key={p.id} style={s.tr}>
                    <td style={{ ...s.td, color:'#64748b' }}>#{p.id}</td>
                    <td style={{ ...s.td, fontFamily:'monospace', fontSize:11, color:'#60a5fa' }}>{p.txn_id?.slice(0,20)}...</td>
                    <td style={{ ...s.td, color:'#10b981', fontWeight:700 }}>{fmt(p.amount)}</td>
                    <td style={s.td}>
                      <span style={{ ...s.badge, background:m.color+'22', color:m.color }}>
                        {p.method==='cash'?'💵':p.method==='khalti'?'🟣':p.method==='esewa'?'🟢':'💳'} {m.label}
                      </span>
                    </td>
                    <td style={s.td}>
                      <span style={{ ...s.badge, background:st.bg, color:st.color }}>
                        {st.icon} {p.status}
                      </span>
                    </td>
                    <td style={{ ...s.td, color:'#94a3b8', fontSize:12 }}>{p.description||'—'}</td>
                    <td style={{ ...s.td, color:'#64748b', fontSize:12 }}>{new Date(p.created_at).toLocaleString()}</td>
                    <td style={s.td}>
                      <button onClick={() => setShowInvoice(p)} style={s.invoiceBtn}>🧾 View</button>
                    </td>
                  </tr>
                );
              })}
              {filteredPayments.length===0 &&
                <tr><td colSpan={8} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No payments found</td></tr>
              }
            </tbody>
          </table>
        )}
      </div>

      {/* ── PAYMENT MODAL ── */}
      {showModal && (
        <div style={s.overlay} onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>💳 New Payment</h3>
              <button onClick={() => setShowModal(false)} style={s.cb}>✕</button>
            </div>

            {/* Progress bar */}
            <div style={s.progressWrap}>
              {['Method','Details','Complete'].map((l,i) => (
                <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                  <div style={{ ...s.progressDot, background: payStep>i?'#10b981':payStep===i+1?METHODS[form.method]?.color:'#334155' }}>
                    {payStep>i ? '✓' : i+1}
                  </div>
                  <span style={{ fontSize:10, color:payStep===i+1?'#f1f5f9':'#64748b' }}>{l}</span>
                </div>
              ))}
              <div style={s.progressLine}>
                <div style={{ ...s.progressFill, width:`${(payStep-1)*50}%`, background: METHODS[form.method]?.color }}/>
              </div>
            </div>

            {/* ── STEP 1: Method Selection ── */}
            {payStep===1 && (
              <div style={s.mf}>
                <p style={{ color:'#94a3b8', fontSize:13, margin:'0 0 16px' }}>Select your preferred payment method:</p>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  {[
                    { key:'cash',   bg:'linear-gradient(135deg,#064e3b,#065f46)', icon:'💵', label:'Cash',   sub:'Instant · No fees',     badge:'MANUAL' },
                    { key:'khalti', bg:'linear-gradient(135deg,#3b1a7a,#5C2D91)', icon:'🟣', label:'Khalti', sub:'Nepal Digital Wallet',   badge:'POPULAR' },
                    { key:'esewa',  bg:'linear-gradient(135deg,#1a3a12,#2d5a1b)', icon:'🟢', label:'eSewa',  sub:"Nepal's #1 Payment",     badge:'TRUSTED' },
                    { key:'card',   bg:'linear-gradient(135deg,#1a1870,#635BFF)', icon:'💳', label:'Stripe', sub:'International Cards',    badge:'SECURE'  },
                  ].map(m => (
                    <div key={m.key} onClick={() => setForm({...form, method:m.key})}
                      style={{ ...s.methodTile, background:m.bg, outline: form.method===m.key?`2px solid ${METHODS[m.key]?.color}`:'2px solid transparent', transform: form.method===m.key?'scale(1.02)':'scale(1)' }}>
                      <div style={s.methodTileTop}>
                        <span style={{ fontSize:28 }}>{m.icon}</span>
                        <span style={{ ...s.methodBadge2, background: form.method===m.key?METHODS[m.key]?.color:'rgba(255,255,255,0.15)' }}>{m.badge}</span>
                      </div>
                      <div style={{ color:'#fff', fontWeight:700, fontSize:15, marginTop:8 }}>{m.label}</div>
                      <div style={{ color:'rgba(255,255,255,0.6)', fontSize:11, marginTop:3 }}>{m.sub}</div>
                      {form.method===m.key && <div style={s.selectedCheck}>✓</div>}
                    </div>
                  ))}
                </div>
                <div style={s.amountSection}>
                  <label style={s.fieldLabel2}>💵 Amount *</label>
                  <div style={s.amountInput}>
                    <span style={s.currency}>$</span>
                    <input style={s.amountInner} type="number" step="0.01" placeholder="0.00"
                      value={form.amount} onChange={e => setForm({...form, amount:e.target.value})}/>
                  </div>
                  <div style={s.fieldRow}>
                    <div style={s.halfField}>
                      <label style={s.fieldLabel2}>Description</label>
                      <input style={s.smallInput} placeholder="What is this for?"
                        value={form.description} onChange={e => setForm({...form, description:e.target.value})}/>
                    </div>
                    <div style={s.halfField}>
                      <label style={s.fieldLabel2}>Email (optional)</label>
                      <input style={s.smallInput} type="email" placeholder="customer@email.com"
                        value={form.customer_email} onChange={e => setForm({...form, customer_email:e.target.value})}/>
                    </div>
                  </div>
                </div>
                <button onClick={() => setPayStep(2)} disabled={!form.amount||parseFloat(form.amount)<=0}
                  style={{ ...s.nextBtn, background:METHODS[form.method]?.gradient, opacity:!form.amount||parseFloat(form.amount)<=0?0.5:1 }}>
                  Continue with {METHODS[form.method]?.label} →
                </button>
              </div>
            )}

            {/* ── STEP 2: Method-specific UI ── */}
            {payStep===2 && MethodUI && (
              <div style={s.mf}>
                <MethodUI form={form} setForm={setForm}/>
                <div style={s.amountBanner}>
                  <span style={{ color:'#94a3b8' }}>Paying</span>
                  <span style={{ color:METHODS[form.method]?.color, fontSize:22, fontWeight:800 }}>
                    {form.method==='esewa' ? fmt(parseFloat(form.amount||0)*1.13) : fmt(form.amount)}
                  </span>
                  <span style={{ color:'#64748b', fontSize:12 }}>via {METHODS[form.method]?.label}</span>
                </div>
                <div style={s.btnRow}>
                  <button onClick={() => setPayStep(1)} style={s.backBtn}>← Back</button>
                  <button onClick={processPayment} disabled={processing}
                    style={{ ...s.payNowBtn, background:METHODS[form.method]?.gradient }}>
                    {processing
                      ? <><span style={s.btnSpinner}/> Processing...</>
                      : `Pay ${form.method==='esewa'?fmt(parseFloat(form.amount||0)*1.13):fmt(form.amount)} via ${METHODS[form.method]?.label}`
                    }
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 3: Success/Redirect ── */}
            {payStep===3 && paySuccess && (
              <div style={s.successBox}>
                {form.method==='cash' ? (
                  <>
                    <div style={s.successIcon}>✅</div>
                    <h3 style={{ color:'#10b981', margin:'12px 0 4px' }}>Payment Successful!</h3>
                    <p style={{ color:'#64748b', fontSize:13 }}>Cash payment has been recorded</p>
                    <div style={s.receiptCard}>
                      <div style={s.receiptTitle}>🧾 PAYMENT RECEIPT</div>
                      <div style={s.receiptRow}><span>TXN ID</span><span style={{ fontFamily:'monospace', color:'#60a5fa' }}>{paySuccess.txn_id}</span></div>
                      <div style={s.receiptRow}><span>Amount</span><span style={{ color:'#10b981', fontWeight:700 }}>{fmt(paySuccess.amount)}</span></div>
                      <div style={s.receiptRow}><span>Method</span><span>💵 Cash</span></div>
                      <div style={s.receiptRow}><span>Status</span><span style={{ color:'#10b981' }}>✅ Paid</span></div>
                      <div style={s.receiptRow}><span>Date</span><span>{new Date().toLocaleString()}</span></div>
                    </div>
                  </>
                ) : form.method==='khalti' ? (
                  <>
                    <div style={{ ...s.successIcon, background:'linear-gradient(135deg,#5C2D91,#7B3FAD)' }}>🟣</div>
                    <h3 style={{ color:'#a78bfa', margin:'12px 0 4px' }}>Khalti Payment Initiated</h3>
                    <p style={{ color:'#64748b', fontSize:13, maxWidth:280, textAlign:'center' }}>
                      A new tab has opened with the Khalti payment page. Complete your payment there.
                    </p>
                    <div style={s.khaltiSteps}>
                      {['Open Khalti app or browser tab','Enter your Khalti PIN','Confirm payment','Return here and refresh'].map((step,i) => (
                        <div key={i} style={s.khaltiStep}>
                          <div style={{ ...s.stepNum2, background:'#5C2D91' }}>{i+1}</div>
                          <span style={{ color:'#c4b5fd', fontSize:13 }}>{step}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : form.method==='card' ? (
                  <>
                    <div style={{ ...s.successIcon, background:'linear-gradient(135deg,#635BFF,#0073E6)' }}>💳</div>
                    <h3 style={{ color:'#a5b4fc', margin:'12px 0 4px' }}>Stripe Payment Ready</h3>
                    <p style={{ color:'#64748b', fontSize:13, maxWidth:300, textAlign:'center' }}>
                      Payment intent created. Use test card below.
                    </p>
                    <div style={s.testCard}>
                      <div style={s.testCardLabel}>Test Card Details</div>
                      <div style={s.testCardRow}><span>Number:</span><span style={{ fontFamily:'monospace', color:'#818cf8' }}>4242 4242 4242 4242</span></div>
                      <div style={s.testCardRow}><span>Expiry:</span><span style={{ fontFamily:'monospace', color:'#818cf8' }}>12/34</span></div>
                      <div style={s.testCardRow}><span>CVC:</span><span style={{ fontFamily:'monospace', color:'#818cf8' }}>123</span></div>
                    </div>
                  </>
                ) : null}
                <div style={{ display:'flex', gap:10, marginTop:20, width:'100%' }}>
                  <button onClick={() => { setShowModal(false); load(); }} style={s.doneBtn}>✅ Done</button>
                  <button onClick={() => setShowInvoice({ ...paySuccess, method:form.method, created_at:new Date().toISOString(), status:'success' })} style={s.invoiceDoneBtn}>🧾 View Invoice</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── INVOICE MODAL ── */}
      {showInvoice && (
        <div style={s.overlay} onClick={e => e.target===e.currentTarget && setShowInvoice(null)}>
          <div style={s.invoiceModal}>
            <div style={s.invoiceDoc} id="invoice-print">
              {/* Invoice header */}
              <div style={s.invHeader}>
                <div>
                  <div style={s.invCompany}>📦 SCM System</div>
                  <div style={s.invAddress}>Supply Chain Optimization · Nepal</div>
                  <div style={s.invAddress}>support@scmsystem.com</div>
                </div>
                <div style={{ textAlign:'right' }}>
                  <div style={s.invTitle}>INVOICE</div>
                  <div style={s.invNum}>#{String(showInvoice.id||'0').padStart(6,'0')}</div>
                  <div style={{ ...s.invStatus, background: showInvoice.status==='success'?'#10b981':'#f59e0b' }}>
                    {showInvoice.status==='success'?'✅ PAID':'⏳ PENDING'}
                  </div>
                </div>
              </div>

              <div style={s.invDivider}/>

              {/* Bill to + payment info */}
              <div style={s.invMeta}>
                <div>
                  <div style={s.invMetaLabel}>BILL TO</div>
                  <div style={s.invMetaVal}>{showInvoice.customer_name||showInvoice.name||'Customer'}</div>
                  {showInvoice.customer_email && <div style={s.invMetaSmall}>{showInvoice.customer_email}</div>}
                </div>
                <div style={{ textAlign:'right' }}>
                  <div style={s.invMetaLabel}>PAYMENT METHOD</div>
                  <div style={s.invMetaVal}>
                    {showInvoice.method==='cash'?'💵 Cash':showInvoice.method==='khalti'?'🟣 Khalti':showInvoice.method==='esewa'?'🟢 eSewa':'💳 Stripe'}
                  </div>
                  <div style={s.invMetaLabel2}>DATE: {new Date(showInvoice.created_at).toLocaleDateString()}</div>
                </div>
              </div>

              <div style={s.invDivider}/>

              {/* Line items */}
              <table style={s.invTable}>
                <thead>
                  <tr style={{ background:'#f8fafc' }}>
                    <th style={s.invTh}>Description</th>
                    <th style={{ ...s.invTh, textAlign:'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={s.invTd}>{showInvoice.description||'Payment for services'}</td>
                    <td style={{ ...s.invTd, textAlign:'right' }}>${parseFloat(showInvoice.amount||0).toFixed(2)}</td>
                  </tr>
                  {showInvoice.method==='esewa' && (
                    <tr>
                      <td style={s.invTd}>VAT (13%)</td>
                      <td style={{ ...s.invTd, textAlign:'right' }}>${(parseFloat(showInvoice.amount||0)*0.13).toFixed(2)}</td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Total */}
              <div style={s.invTotal}>
                <div style={s.invTotalRow}>
                  <span style={{ color:'#64748b' }}>Subtotal</span>
                  <span>${parseFloat(showInvoice.amount||0).toFixed(2)}</span>
                </div>
                {showInvoice.method==='esewa' && (
                  <div style={s.invTotalRow}>
                    <span style={{ color:'#64748b' }}>VAT (13%)</span>
                    <span>${(parseFloat(showInvoice.amount||0)*0.13).toFixed(2)}</span>
                  </div>
                )}
                <div style={{ ...s.invTotalRow, ...s.invGrandTotal }}>
                  <span>TOTAL PAID</span>
                  <span style={{ color:'#10b981' }}>
                    ${showInvoice.method==='esewa'
                      ?(parseFloat(showInvoice.amount||0)*1.13).toFixed(2)
                      :parseFloat(showInvoice.amount||0).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* TXN footer */}
              <div style={s.invFooter}>
                <div style={s.invTxn}>TXN: {showInvoice.txn_id}</div>
                <div style={s.invThank}>Thank you for your payment! 🙏</div>
              </div>
            </div>

            {/* Action buttons */}
            <div style={s.invActions}>
              <button onClick={() => window.print()} style={s.printBtn}>🖨️ Print</button>
              <button onClick={() => setShowInvoice(null)} style={s.closeInvBtn}>✕ Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Method-specific styles ──
const ms = {
  cashBox:{background:'rgba(16,185,129,0.06)',border:'1px solid rgba(16,185,129,0.2)',borderRadius:12,padding:16},
  cashHeader:{display:'flex',alignItems:'center',gap:12,marginBottom:12},
  cashIcon:{fontSize:36},
  cashTitle:{fontSize:16,fontWeight:700,color:'#10b981'},
  cashSub:{fontSize:12,color:'#64748b',marginTop:2},
  cashNote:{background:'rgba(16,185,129,0.1)',border:'1px solid rgba(16,185,129,0.2)',borderRadius:8,padding:12,fontSize:12,color:'#6ee7b7',lineHeight:1.6},
  khaltiBox:{background:'rgba(92,45,145,0.08)',border:'1px solid rgba(92,45,145,0.25)',borderRadius:12,padding:16},
  khaltiHeader:{textAlign:'center',marginBottom:16},
  khaltiField:{marginBottom:12},
  fieldLabel:{fontSize:12,color:'#94a3b8',fontWeight:500,marginBottom:6,display:'block'},
  phoneInput:{display:'flex',border:'1px solid #334155',borderRadius:8,overflow:'hidden'},
  phonePrefix:{background:'#334155',color:'#94a3b8',padding:'10px 12px',fontSize:13,display:'flex',alignItems:'center'},
  phoneInner:{flex:1,background:'#0f172a',border:'none',color:'#f1f5f9',padding:'10px 12px',fontSize:13,outline:'none'},
  khaltiInput:{width:'100%',background:'#0f172a',border:'1px solid rgba(92,45,145,0.4)',borderRadius:8,color:'#f1f5f9',padding:'10px 12px',fontSize:13,outline:'none',boxSizing:'border-box'},
  khaltiInfo:{background:'rgba(92,45,145,0.1)',borderRadius:8,padding:12,marginTop:8},
  infoRow:{fontSize:12,color:'#c4b5fd',marginBottom:4},
  esewaBox:{background:'rgba(96,187,70,0.06)',border:'1px solid rgba(96,187,70,0.2)',borderRadius:12,padding:16},
  esewaHeader:{textAlign:'center',marginBottom:16},
  esewaField:{marginBottom:12},
  esewaInput:{width:'100%',background:'#0f172a',border:'1px solid rgba(96,187,70,0.3)',borderRadius:8,color:'#f1f5f9',padding:'10px 12px',fontSize:13,outline:'none',boxSizing:'border-box'},
  esewaBreakdown:{background:'rgba(96,187,70,0.08)',border:'1px solid rgba(96,187,70,0.2)',borderRadius:8,padding:12,marginTop:8},
  breakdownRow:{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:13},
  esewaInfo:{display:'flex',justifyContent:'space-between',fontSize:11,color:'#64748b',marginTop:8},
  stripeBox:{background:'rgba(99,91,255,0.06)',border:'1px solid rgba(99,91,255,0.2)',borderRadius:12,padding:16},
  cardPreview:{background:'linear-gradient(135deg,#1a1870,#635BFF)',borderRadius:14,padding:'20px 24px',marginBottom:16,position:'relative',overflow:'hidden',minHeight:140},
  cardChip:{marginBottom:16},
  chip:{width:32,height:24,background:'linear-gradient(135deg,#ffd700,#ffa500)',borderRadius:4},
  cardNum:{color:'#fff',fontFamily:'monospace',fontSize:16,letterSpacing:2,marginBottom:16},
  cardBottom:{display:'flex',alignItems:'flex-end',justifyContent:'space-between'},
  cardSubLabel:{color:'rgba(255,255,255,0.5)',fontSize:9,letterSpacing:1,textTransform:'uppercase'},
  cardSubVal:{color:'#fff',fontWeight:600,fontSize:13,marginTop:2},
  cardBrand:{color:'rgba(255,255,255,0.8)',fontSize:13,fontWeight:700},
  stripeField:{marginBottom:12},
  stripeLabel:{fontSize:12,color:'#94a3b8',fontWeight:500,marginBottom:6,display:'block'},
  stripeInput:{width:'100%',background:'#0f172a',border:'1px solid rgba(99,91,255,0.3)',borderRadius:8,color:'#f1f5f9',padding:'10px 12px',fontSize:13,outline:'none',boxSizing:'border-box'},
  stripeSecure:{display:'flex',alignItems:'center',gap:8,marginTop:8,padding:'8px 12px',background:'rgba(99,91,255,0.05)',borderRadius:8},
};

const s = {
  page:{fontFamily:'Inter,sans-serif'},
  header:{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:20},
  h1:{fontSize:22,fontWeight:700,color:'#f1f5f9',margin:'0 0 4px'},
  sub:{fontSize:13,color:'#64748b',margin:0},
  btnP:{padding:'10px 20px',borderRadius:10,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer'},
  statsRow:{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14,marginBottom:20},
  statCard:{background:'#1e293b',borderRadius:12,padding:18,border:'1px solid #334155'},
  statTop:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:6},
  statVal:{fontSize:20,fontWeight:700},
  statLabel:{fontSize:13,color:'#94a3b8',fontWeight:500},
  statSub:{fontSize:11,color:'#475569',marginTop:2},
  methodStrip:{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:20},
  methodCard:{borderRadius:12,padding:16,border:'1px solid rgba(255,255,255,0.08)',position:'relative'},
  methodCardTop:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8},
  tabs:{display:'flex',gap:6,flexWrap:'wrap',marginBottom:16},
  tab:{padding:'6px 14px',borderRadius:20,border:'1px solid #334155',background:'transparent',color:'#64748b',fontSize:12,cursor:'pointer'},
  tabActive:{background:'rgba(59,130,246,0.15)',border:'1px solid rgba(59,130,246,0.3)',color:'#60a5fa',fontWeight:600},
  tableWrap:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',overflow:'auto'},
  loading:{color:'#64748b',textAlign:'center',padding:40},
  table:{width:'100%',borderCollapse:'collapse',minWidth:800},
  th:{padding:'11px 14px',textAlign:'left',fontSize:11,color:'#64748b',fontWeight:600,borderBottom:'1px solid #334155'},
  tr:{borderBottom:'1px solid rgba(51,65,85,0.5)'},
  td:{padding:'10px 14px',fontSize:12,color:'#cbd5e1'},
  badge:{padding:'3px 10px',borderRadius:10,fontSize:11,fontWeight:600},
  invoiceBtn:{padding:'4px 10px',borderRadius:6,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:11},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.85)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000},
  modal:{background:'#1e293b',borderRadius:16,border:'1px solid #334155',width:'100%',maxWidth:520,maxHeight:'92vh',overflowY:'auto'},
  mh:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 24px',borderBottom:'1px solid #334155'},
  mt:{fontSize:17,fontWeight:700,color:'#f1f5f9',margin:0},
  cb:{background:'transparent',border:'none',color:'#64748b',cursor:'pointer',fontSize:20},
  progressWrap:{display:'flex',padding:'16px 24px',borderBottom:'1px solid #334155',position:'relative',justifyContent:'space-between'},
  progressDot:{width:28,height:28,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,color:'#fff',zIndex:1},
  progressLine:{position:'absolute',top:28,left:'15%',right:'15%',height:3,background:'#334155',zIndex:0},
  progressFill:{height:'100%',borderRadius:10,transition:'width 0.3s'},
  mf:{padding:24,display:'flex',flexDirection:'column',gap:14},
  methodTile:{borderRadius:14,padding:16,cursor:'pointer',transition:'all .2s',position:'relative',overflow:'hidden'},
  methodTileTop:{display:'flex',justifyContent:'space-between',alignItems:'flex-start'},
  methodBadge2:{fontSize:9,fontWeight:700,color:'#fff',padding:'2px 7px',borderRadius:10,letterSpacing:'0.05em'},
  selectedCheck:{position:'absolute',bottom:10,right:10,width:22,height:22,background:'#10b981',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,color:'#fff',fontWeight:700},
  amountSection:{background:'#0f172a',borderRadius:12,padding:16,border:'1px solid #334155'},
  fieldLabel2:{fontSize:12,color:'#94a3b8',fontWeight:500,marginBottom:8,display:'block'},
  amountInput:{display:'flex',border:'1px solid #334155',borderRadius:10,overflow:'hidden',marginBottom:12},
  currency:{background:'#1e293b',color:'#64748b',padding:'12px 14px',fontSize:16,display:'flex',alignItems:'center',fontWeight:700},
  amountInner:{flex:1,background:'#0f172a',border:'none',color:'#10b981',padding:'12px 14px',fontSize:22,fontWeight:700,outline:'none'},
  fieldRow:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10},
  halfField:{display:'flex',flexDirection:'column',gap:4},
  smallInput:{background:'#0f172a',border:'1px solid #334155',borderRadius:8,color:'#f1f5f9',padding:'8px 10px',fontSize:12,outline:'none'},
  nextBtn:{padding:'13px',borderRadius:10,border:'none',color:'#fff',fontSize:14,fontWeight:700,cursor:'pointer'},
  amountBanner:{display:'flex',alignItems:'center',justifyContent:'center',gap:10,background:'#0f172a',borderRadius:10,padding:'14px',border:'1px solid #334155',flexWrap:'wrap'},
  btnRow:{display:'flex',gap:10},
  backBtn:{padding:'11px 18px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:13},
  payNowBtn:{flex:1,padding:'13px',borderRadius:10,border:'none',color:'#fff',fontSize:14,fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:8},
  btnSpinner:{width:16,height:16,border:'2px solid rgba(255,255,255,0.3)',borderTopColor:'#fff',borderRadius:'50%',animation:'spin 0.8s linear infinite'},
  successBox:{padding:'32px 24px',textAlign:'center',display:'flex',flexDirection:'column',alignItems:'center'},
  successIcon:{width:72,height:72,borderRadius:'50%',background:'rgba(16,185,129,0.15)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:36,marginBottom:4},
  receiptCard:{background:'#0f172a',border:'1px solid #334155',borderRadius:12,padding:16,width:'100%',marginTop:16,textAlign:'left'},
  receiptTitle:{fontSize:11,fontWeight:700,color:'#64748b',letterSpacing:'0.1em',marginBottom:12,textAlign:'center'},
  receiptRow:{display:'flex',justifyContent:'space-between',fontSize:13,color:'#94a3b8',marginBottom:8},
  khaltiSteps:{marginTop:16,textAlign:'left',width:'100%'},
  khaltiStep:{display:'flex',alignItems:'center',gap:12,marginBottom:10,padding:'8px 12px',background:'rgba(92,45,145,0.1)',borderRadius:8},
  stepNum2:{width:24,height:24,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:700,color:'#fff',flexShrink:0},
  testCard:{background:'rgba(99,91,255,0.1)',border:'1px solid rgba(99,91,255,0.3)',borderRadius:12,padding:16,marginTop:16,width:'100%'},
  testCardLabel:{fontSize:11,color:'#94a3b8',marginBottom:10,letterSpacing:'0.1em',fontWeight:700},
  testCardRow:{display:'flex',justifyContent:'space-between',fontSize:13,marginBottom:6},
  doneBtn:{flex:1,padding:'11px',borderRadius:8,border:'none',background:'#10b981',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer'},
  invoiceDoneBtn:{flex:1,padding:'11px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',fontSize:13,cursor:'pointer'},
  invoiceModal:{background:'#fff',borderRadius:16,width:'100%',maxWidth:560,maxHeight:'92vh',overflowY:'auto'},
  invoiceDoc:{padding:'40px'},
  invHeader:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:24},
  invCompany:{fontSize:20,fontWeight:800,color:'#1e293b'},
  invAddress:{fontSize:12,color:'#64748b',marginTop:3},
  invTitle:{fontSize:28,fontWeight:900,color:'#1e293b',letterSpacing:'0.1em'},
  invNum:{fontSize:14,color:'#64748b',marginTop:4},
  invStatus:{display:'inline-block',color:'#fff',padding:'4px 12px',borderRadius:20,fontSize:12,fontWeight:700,marginTop:6},
  invDivider:{height:2,background:'linear-gradient(90deg,#3b82f6,#8b5cf6)',borderRadius:10,marginBottom:24},
  invMeta:{display:'flex',justifyContent:'space-between',marginBottom:24},
  invMetaLabel:{fontSize:10,color:'#94a3b8',letterSpacing:'0.1em',fontWeight:700,textTransform:'uppercase',marginBottom:4},
  invMetaVal:{fontSize:15,fontWeight:700,color:'#1e293b'},
  invMetaSmall:{fontSize:12,color:'#64748b',marginTop:2},
  invMetaLabel2:{fontSize:11,color:'#94a3b8',marginTop:6},
  invTable:{width:'100%',borderCollapse:'collapse',marginBottom:20},
  invTh:{padding:'10px 14px',textAlign:'left',fontSize:12,color:'#64748b',fontWeight:600,borderBottom:'2px solid #e2e8f0'},
  invTd:{padding:'12px 14px',fontSize:13,color:'#334155',borderBottom:'1px solid #f1f5f9'},
  invTotal:{background:'#f8fafc',borderRadius:10,padding:16,marginBottom:24},
  invTotalRow:{display:'flex',justifyContent:'space-between',fontSize:13,color:'#334155',marginBottom:8},
  invGrandTotal:{borderTop:'2px solid #e2e8f0',paddingTop:12,marginTop:4,fontSize:16,fontWeight:800,color:'#1e293b'},
  invFooter:{textAlign:'center',paddingTop:16,borderTop:'1px solid #e2e8f0'},
  invTxn:{fontFamily:'monospace',fontSize:11,color:'#94a3b8'},
  invThank:{fontSize:13,color:'#64748b',marginTop:6},
  invActions:{display:'flex',gap:10,padding:'16px 24px',borderTop:'1px solid #f1f5f9',background:'#f8fafc',borderRadius:'0 0 16px 16px'},
  printBtn:{flex:1,padding:'11px',borderRadius:8,border:'none',background:'#3b82f6',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer'},
  closeInvBtn:{padding:'11px 20px',borderRadius:8,border:'1px solid #e2e8f0',background:'transparent',color:'#64748b',cursor:'pointer',fontSize:13},
  
};