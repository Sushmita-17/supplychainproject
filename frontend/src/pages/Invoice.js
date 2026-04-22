import { ArrowLeft, Building2, CheckCircle2, Download, Plus, Printer, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import API from '../utils/api';

function getUserRole() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return '';
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.role || '';
  } catch {
    return '';
  }
}

function InvoiceDocument({ invoice, onClose }) {
  const invoiceRef = useRef();

  const handlePrint = () => window.print();

  const subtotal = parseFloat(invoice.subtotal || invoice.amount || 0);
  const discount = parseFloat(invoice.discount || 0);
  const vat      = parseFloat(invoice.vat || subtotal * 0.13);
  const total    = parseFloat(invoice.total || subtotal + vat - discount);

  const methodIcon = {
    cash: '💵', khalti: '🟣', esewa: '🟢',
    card: '💳', transfer: '🏦',
  }[invoice.method || invoice.payment_method] || '💳';

  const methodLabel = {
    cash: 'Cash', khalti: 'Khalti', esewa: 'eSewa',
    card: 'Stripe', transfer: 'Bank Transfer',
  }[invoice.method || invoice.payment_method] || 'Digital Payment';

  return (
    <div style={id.overlay}>
      <div style={id.actionBar} className="no-print">
        <button onClick={onClose} style={id.backBtn}>
          <ArrowLeft size={16}/> Back
        </button>
        <div style={id.actionRight}>
          <button onClick={handlePrint} style={id.printBtn}>
            <Printer size={18}/>
          </button>
          <button onClick={handlePrint} style={id.downloadBtn}>
            <Download size={16}/> Download PDF
          </button>
        </div>
      </div>

      <div ref={invoiceRef} style={id.doc} id="invoice-print">
        <div style={id.watermark}>
          <Building2 size={400} color="#94a3b8" opacity="0.06"/>
        </div>

        <div style={id.header}>
          <div>
            <div style={id.logoBox}>S</div>
            <h1 style={id.invoiceTitle}>INVOICE</h1>
            <p style={id.companyName}>SCM Supply Chain System</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={id.invNum}>#{String(invoice.invoice_number || invoice.id || '000001').padStart(6, '0')}</div>
            <p style={id.invDate}>Issued: {new Date(invoice.issued_date || invoice.created_at || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
            {invoice.due_date && <p style={id.invDate}>Due: {new Date(invoice.due_date).toLocaleDateString()}</p>}
            <div style={{ ...id.statusBadge, background: invoice.status === 'paid' || invoice.status === 'success' ? '#dcfce7' : '#fef9c3', color: invoice.status === 'paid' || invoice.status === 'success' ? '#166534' : '#854d0e', border: `1px solid ${invoice.status === 'paid' || invoice.status === 'success' ? '#bbf7d0' : '#fde68a'}` }}>
              <CheckCircle2 size={12}/>
              {invoice.status === 'paid' || invoice.status === 'success' ? `Paid via ${methodIcon} ${methodLabel}` : invoice.status?.toUpperCase() || 'PENDING'}
            </div>
          </div>
        </div>

        <div style={id.divider}/>

        <div style={id.billingRow}>
          <div>
            <div style={id.billingLabel}>BILLED TO</div>
            <div style={id.billingName}>{invoice.customer_name || 'Customer'}</div>
            {invoice.customer_email && <div style={id.billingDetail}>{invoice.customer_email}</div>}
            {invoice.customer_phone && <div style={id.billingDetail}>{invoice.customer_phone}</div>}
            <div style={id.billingDetail}>Kathmandu Metropolitan City<br/>Bagmati Province, Nepal</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={id.billingLabel}>FROM</div>
            <div style={id.billingName}>SCM Central Warehouse</div>
            <div style={id.billingDetail}>New Baneshwor, Kathmandu<br/>Tax ID: 009281-NP<br/>support@scmsystem.com</div>
          </div>
        </div>

        <div style={id.divider}/>

        <table style={id.table}>
          <thead>
            <tr style={id.thead}>
              <th style={id.th}>Description</th>
              <th style={{ ...id.th, textAlign: 'center' }}>Qty</th>
              <th style={{ ...id.th, textAlign: 'right' }}>Unit Price</th>
              <th style={{ ...id.th, textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items?.length > 0
              ? invoice.items.map((item, i) => (
                  <tr key={i} style={id.trow}>
                    <td style={id.td}>{item.name || item.description || 'Product'}</td>
                    <td style={{ ...id.td, textAlign: 'center' }}>{item.qty || item.quantity || 1}</td>
                    <td style={{ ...id.td, textAlign: 'right' }}>${parseFloat(item.price || item.unit_price || 0).toFixed(2)}</td>
                    <td style={{ ...id.td, textAlign: 'right', fontWeight: 700, color: '#1e293b' }}>
                      ${((item.qty || item.quantity || 1) * parseFloat(item.price || item.unit_price || 0)).toFixed(2)}
                    </td>
                  </tr>
                ))
              : (
                <tr style={id.trow}>
                  <td style={id.td}>{invoice.description || 'Supply Chain Services'}</td>
                  <td style={{ ...id.td, textAlign: 'center' }}>1</td>
                  <td style={{ ...id.td, textAlign: 'right' }}>${subtotal.toFixed(2)}</td>
                  <td style={{ ...id.td, textAlign: 'right', fontWeight: 700, color: '#1e293b' }}>${subtotal.toFixed(2)}</td>
                </tr>
              )
            }
          </tbody>
        </table>

        <div style={id.totalsWrap}>
          <div style={id.totalsBox}>
            <div style={id.totalRow}>
              <span style={id.totalLabel}>Subtotal</span>
              <span style={id.totalVal}>${subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div style={id.totalRow}>
                <span style={id.totalLabel}>Discount</span>
                <span style={{ ...id.totalVal, color: '#10b981' }}>-${discount.toFixed(2)}</span>
              </div>
            )}
            <div style={id.totalRow}>
              <span style={id.totalLabel}>VAT (13%)</span>
              <span style={id.totalVal}>${vat.toFixed(2)}</span>
            </div>
            <div style={id.grandRow}>
              <span style={id.grandLabel}>TOTAL DUE</span>
              <span style={id.grandVal}>${total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div style={id.paymentBadge}>
          <span style={{ fontSize: 20 }}>{methodIcon}</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: '#1e293b' }}>Payment Method: {methodLabel}</div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
              TXN: {invoice.txn_id || invoice.invoice_number || '—'}
            </div>
          </div>
          {(invoice.status === 'paid' || invoice.status === 'success') && (
            <div style={id.paidStamp}>PAID</div>
          )}
        </div>

        <div style={id.footer}>
          <p style={id.footerText}>Thank you for using SCM Supply Chain Solution 🙏</p>
          <p style={id.footerSub}>This is a computer-generated invoice. No signature required.</p>
        </div>
      </div>
    </div>
  );
}

export default function Invoices() {
  const [invoices,  setInvoices]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [selected,  setSelected]  = useState(null);
  const [showNew,   setShowNew]   = useState(false);
  const [search,    setSearch]    = useState('');
  const [filter,    setFilter]    = useState('all');
  const [saving,    setSaving]    = useState(false);
  const [form, setForm] = useState({
    customer_name: '', sale_id: '', order_id: '',
    subtotal: '', discount: '0', notes: '', due_date: '',
  });

  const role = getUserRole();
  const isPrivileged = ['admin', 'staff', 'manager'].includes(role);

  const load = async () => {
    setLoading(true);
    try {
      const res = await API.get('/invoices');
      setInvoices(res.data.items || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load invoices');
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createInvoice = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await API.post('/invoices', form);
      toast.success(`Invoice ${res.data.invoice_number} created!`);
      setShowNew(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error creating invoice');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await API.put(`/invoices/${id}`, { status });
      toast.success('Status updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update status');
    }
  };

  const fmt = n => `$${Number(n || 0).toLocaleString('en', { maximumFractionDigits: 2 })}`;

  const filtered = invoices.filter(inv => {
    const matchSearch = inv.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
                        inv.invoice_number?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || inv.status === filter;
    return matchSearch && matchFilter;
  });

  const STATUS = {
    draft:   { color: '#64748b', bg: 'rgba(100,116,139,0.15)', label: 'Draft'   },
    sent:    { color: '#3b82f6', bg: 'rgba(59,130,246,0.15)',  label: 'Sent'    },
    paid:    { color: '#10b981', bg: 'rgba(16,185,129,0.15)',  label: 'Paid'    },
    overdue: { color: '#ef4444', bg: 'rgba(239,68,68,0.15)',   label: 'Overdue' },
  };

  const totalPaid    = invoices.filter(i => i.status === 'paid').reduce((a, i) => a + parseFloat(i.total || 0), 0);
  const totalPending = invoices.filter(i => i.status === 'sent').reduce((a, i) => a + parseFloat(i.total || 0), 0);
  const totalOverdue = invoices.filter(i => i.status === 'overdue').reduce((a, i) => a + parseFloat(i.total || 0), 0);

  if (selected) return <InvoiceDocument invoice={selected} onClose={() => setSelected(null)}/>;

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>🧾 Invoices</h1>
          <p style={s.sub}>{isPrivileged ? 'Generate, manage and track all invoices' : 'View your invoices'}</p>
        </div>
        <div style={s.headerRight}>
          <div style={s.searchWrap}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#475569' }}/>
            <input style={s.searchInput} placeholder="Search invoices..."
              value={search} onChange={e => setSearch(e.target.value)}/>
          </div>
          {isPrivileged && (
            <button onClick={() => setShowNew(true)} style={s.btnP}>
              <Plus size={16}/> New Invoice
            </button>
          )}
        </div>
      </div>

      <div style={s.statsRow}>
        {[
          { label: 'Total Invoices', val: invoices.length,   color: '#3b82f6', icon: '📋' },
          { label: 'Total Paid',     val: fmt(totalPaid),    color: '#10b981', icon: '✅' },
          { label: 'Pending',        val: fmt(totalPending), color: '#f59e0b', icon: '⏳' },
          { label: 'Overdue',        val: fmt(totalOverdue), color: '#ef4444', icon: '🚨' },
        ].map(c => (
          <div key={c.label} style={{ ...s.statCard, borderTop: `3px solid ${c.color}` }}>
            <div style={s.statTop}>
              <span style={{ fontSize: 22 }}>{c.icon}</span>
              <div style={{ ...s.statVal, color: c.color }}>{c.val}</div>
            </div>
            <div style={s.statLabel}>{c.label}</div>
          </div>
        ))}
      </div>

      <div style={s.tabs}>
        {[['all', '📋 All'], ['draft', '✏️ Draft'], ['sent', '📤 Sent'], ['paid', '✅ Paid'], ['overdue', '🚨 Overdue']].map(([val, label]) => (
          <button key={val} onClick={() => setFilter(val)}
            style={{ ...s.tab, ...(filter === val ? s.tabActive : {}) }}>{label}</button>
        ))}
      </div>

      <div style={s.tableWrap}>
        {loading ? <div style={s.loading}>Loading invoices...</div> : (
          <table style={s.table}>
            <thead><tr>
              {['Invoice #', 'Customer', 'Subtotal', 'Discount', 'VAT', 'Total', 'Status', 'Issued', 'Actions'].map(h =>
                <th key={h} style={s.th}>{h}</th>
              )}
            </tr></thead>
            <tbody>
              {filtered.map(inv => {
                const st = STATUS[inv.status] || STATUS.draft;
                return (
                  <tr key={inv.id} style={s.tr}>
                    <td style={{ ...s.td, fontFamily: 'monospace', color: '#60a5fa', fontWeight: 600 }}>
                      {inv.invoice_number}
                    </td>
                    <td style={{ ...s.td, fontWeight: 600 }}>{inv.customer_name || '—'}</td>
                    <td style={s.td}>{fmt(inv.subtotal)}</td>
                    <td style={{ ...s.td, color: '#10b981' }}>-{fmt(inv.discount)}</td>
                    <td style={{ ...s.td, color: '#f59e0b' }}>{fmt(inv.vat)}</td>
                    <td style={{ ...s.td, color: '#f1f5f9', fontWeight: 700 }}>{fmt(inv.total)}</td>
                    <td style={s.td}>
                      {isPrivileged ? (
                        <select value={inv.status} onChange={e => updateStatus(inv.id, e.target.value)}
                          style={{ ...s.statusSelect, background: st.bg, color: st.color }}>
                          {['draft', 'sent', 'paid', 'overdue'].map(st =>
                            <option key={st} value={st}>{st.charAt(0).toUpperCase() + st.slice(1)}</option>
                          )}
                        </select>
                      ) : (
                        <span style={{ ...s.statusBadge, background: st.bg, color: st.color }}>
                          {st.label}
                        </span>
                      )}
                    </td>
                    <td style={{ ...s.td, color: '#64748b', fontSize: 12 }}>
                      {inv.issued_date ? new Date(inv.issued_date).toLocaleDateString() : '—'}
                    </td>
                    <td style={s.td}>
                      <button onClick={() => setSelected(inv)} style={s.viewBtn}>
                        🧾 View
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 &&
                <tr><td colSpan={9} style={{ ...s.td, textAlign: 'center', color: '#475569', padding: 40 }}>
                  No invoices found
                </td></tr>
              }
            </tbody>
          </table>
        )}
      </div>

      {showNew && isPrivileged && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setShowNew(false)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>🧾 Create New Invoice</h3>
              <button onClick={() => setShowNew(false)} style={s.cb}>✕</button>
            </div>
            <form onSubmit={createInvoice} style={s.mf}>
              <div style={s.fgrid}>
                <div style={{ ...s.field, gridColumn: '1/-1' }}>
                  <label style={s.label}>Customer Name *</label>
                  <input style={s.input} required placeholder="Customer full name"
                    value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })}/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Sale ID (optional)</label>
                  <input style={s.input} placeholder="Sale #"
                    value={form.sale_id} onChange={e => setForm({ ...form, sale_id: e.target.value })}/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Order ID (optional)</label>
                  <input style={s.input} placeholder="Order #"
                    value={form.order_id} onChange={e => setForm({ ...form, order_id: e.target.value })}/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Subtotal (USD) *</label>
                  <input style={s.input} type="number" step="0.01" required placeholder="0.00"
                    value={form.subtotal} onChange={e => setForm({ ...form, subtotal: e.target.value })}/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Discount</label>
                  <input style={s.input} type="number" step="0.01" placeholder="0.00"
                    value={form.discount} onChange={e => setForm({ ...form, discount: e.target.value })}/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Due Date</label>
                  <input style={s.input} type="date"
                    value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })}/>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Notes</label>
                  <input style={s.input} placeholder="Additional notes"
                    value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}/>
                </div>
              </div>

              {form.subtotal && (
                <div style={s.preview}>
                  <div style={s.prevTitle}>Invoice Preview</div>
                  {[
                    ['Subtotal', `$${parseFloat(form.subtotal || 0).toFixed(2)}`, '#f1f5f9'],
                    ['Discount', `-$${parseFloat(form.discount || 0).toFixed(2)}`, '#10b981'],
                    ['VAT (13%)', `$${((parseFloat(form.subtotal || 0) - parseFloat(form.discount || 0)) * 0.13).toFixed(2)}`, '#f59e0b'],
                  ].map(([l, v, c]) => (
                    <div key={l} style={s.prevRow}>
                      <span style={{ color: '#64748b' }}>{l}</span>
                      <span style={{ color: c }}>{v}</span>
                    </div>
                  ))}
                  <div style={{ ...s.prevRow, borderTop: '1px solid #334155', paddingTop: 8, marginTop: 4 }}>
                    <span style={{ color: '#f1f5f9', fontWeight: 700 }}>Total</span>
                    <span style={{ color: '#10b981', fontWeight: 800, fontSize: 16 }}>
                      ${((parseFloat(form.subtotal || 0) - parseFloat(form.discount || 0)) * 1.13).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              <div style={s.mfoot}>
                <button type="button" onClick={() => setShowNew(false)} style={s.cancelBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={s.saveBtn}>
                  {saving ? '⏳ Creating...' : '🧾 Create Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const id = {
  overlay:      { position: 'fixed', inset: 0, background: '#f1f5f9', overflowY: 'auto', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 20px 60px', fontFamily: 'Inter,sans-serif' },
  actionBar:    { width: '100%', maxWidth: 840, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '12px 16px', borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0' },
  backBtn:      { display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  actionRight:  { display: 'flex', gap: 10 },
  printBtn:     { background: '#f1f5f9', border: 'none', borderRadius: 10, padding: '10px 12px', color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center' },
  downloadBtn:  { background: '#1e293b', border: 'none', borderRadius: 10, padding: '10px 20px', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 },
  doc:          { width: '100%', maxWidth: 840, background: '#fff', borderRadius: 32, boxShadow: '0 20px 60px rgba(0,0,0,0.12)', padding: '60px', position: 'relative', overflow: 'hidden', border: '1px solid #e2e8f0' },
  watermark:    { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%) rotate(-45deg)', pointerEvents: 'none', userSelect: 'none' },
  header:       { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 40, position: 'relative', zIndex: 1 },
  logoBox:      { width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 900, fontSize: 20, marginBottom: 12, boxShadow: '0 4px 14px rgba(59,130,246,0.4)' },
  invoiceTitle: { fontSize: 32, fontWeight: 900, color: '#0f172a', letterSpacing: '0.05em', textTransform: 'uppercase', margin: '0 0 4px' },
  companyName:  { fontSize: 11, fontWeight: 700, color: '#3b82f6', letterSpacing: '0.15em', textTransform: 'uppercase' },
  invNum:       { fontSize: 15, fontWeight: 800, color: '#0f172a' },
  invDate:      { fontSize: 12, color: '#64748b', marginTop: 4 },
  statusBadge:  { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 20, fontSize: 11, fontWeight: 700, marginTop: 10 },
  divider:      { height: 2, background: 'linear-gradient(90deg,#3b82f6,#8b5cf6,#ec4899)', borderRadius: 10, margin: '24px 0', position: 'relative', zIndex: 1 },
  billingRow:   { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, marginBottom: 32, position: 'relative', zIndex: 1 },
  billingLabel: { fontSize: 10, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 8 },
  billingName:  { fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 4 },
  billingDetail:{ fontSize: 12, color: '#64748b', lineHeight: 1.6 },
  table:        { width: '100%', borderCollapse: 'collapse', marginBottom: 32, position: 'relative', zIndex: 1 },
  thead:        { background: '#f8fafc', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' },
  th:           { padding: '12px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.1em', textTransform: 'uppercase' },
  trow:         { borderBottom: '1px solid #f8fafc' },
  td:           { padding: '14px 16px', fontSize: 13, color: '#334155', fontWeight: 500 },
  totalsWrap:   { display: 'flex', justifyContent: 'flex-end', marginBottom: 24, position: 'relative', zIndex: 1 },
  totalsBox:    { width: 320 },
  totalRow:     { display: 'flex', justifyContent: 'space-between', marginBottom: 10 },
  totalLabel:   { fontSize: 12, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' },
  totalVal:     { fontSize: 13, fontWeight: 700, color: '#334155' },
  grandRow:     { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '2px solid #e2e8f0', paddingTop: 14, marginTop: 4 },
  grandLabel:   { fontSize: 13, fontWeight: 900, color: '#3b82f6', textTransform: 'uppercase', fontStyle: 'italic', letterSpacing: '0.05em' },
  grandVal:     { fontSize: 32, fontWeight: 900, color: '#0f172a' },
  paymentBadge: { display: 'flex', alignItems: 'center', gap: 14, background: '#f8fafc', borderRadius: 14, padding: '14px 20px', border: '1px solid #e2e8f0', marginBottom: 32, position: 'relative', zIndex: 1 },
  paidStamp:    { marginLeft: 'auto', fontSize: 13, fontWeight: 900, color: '#10b981', border: '3px solid #10b981', borderRadius: 8, padding: '4px 12px', letterSpacing: '0.15em', transform: 'rotate(-3deg)' },
  footer:       { textAlign: 'center', borderTop: '1px solid #f1f5f9', paddingTop: 24, position: 'relative', zIndex: 1 },
  footerText:   { fontSize: 12, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.2em', textTransform: 'uppercase' },
  footerSub:    { fontSize: 11, color: '#cbd5e1', marginTop: 6 },
};

const s = {
  page:        { fontFamily: 'Inter,sans-serif' },
  header:      { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 },
  h1:          { fontSize: 22, fontWeight: 700, color: '#f1f5f9', margin: '0 0 4px' },
  sub:         { fontSize: 13, color: '#64748b', margin: 0 },
  headerRight: { display: 'flex', alignItems: 'center', gap: 10 },
  searchWrap:  { position: 'relative' },
  searchInput: { padding: '9px 12px 9px 36px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 13, outline: 'none', width: 220 },
  btnP:        { display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  statsRow:    { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 },
  statCard:    { background: '#1e293b', borderRadius: 12, padding: 18, border: '1px solid #334155' },
  statTop:     { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  statVal:     { fontSize: 20, fontWeight: 700 },
  statLabel:   { fontSize: 12, color: '#64748b' },
  tabs:        { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 },
  tab:         { padding: '6px 14px', borderRadius: 20, border: '1px solid #334155', background: 'transparent', color: '#64748b', fontSize: 12, cursor: 'pointer' },
  tabActive:   { background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)', color: '#60a5fa', fontWeight: 600 },
  tableWrap:   { background: '#1e293b', borderRadius: 12, border: '1px solid #334155', overflow: 'auto' },
  loading:     { color: '#64748b', textAlign: 'center', padding: 40 },
  table:       { width: '100%', borderCollapse: 'collapse', minWidth: 900 },
  th:          { padding: '11px 14px', textAlign: 'left', fontSize: 11, color: '#64748b', fontWeight: 600, borderBottom: '1px solid #334155' },
  tr:          { borderBottom: '1px solid rgba(51,65,85,0.5)' },
  td:          { padding: '10px 14px', fontSize: 13, color: '#cbd5e1' },
  statusSelect:{ padding: '4px 8px', borderRadius: 8, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', outline: 'none' },
  statusBadge: { display: 'inline-block', padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600 },
  viewBtn:     { padding: '5px 12px', borderRadius: 6, border: '1px solid #334155', background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontSize: 12 },
  overlay:     { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal:       { background: '#1e293b', borderRadius: 16, border: '1px solid #334155', width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' },
  mh:          { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid #334155' },
  mt:          { fontSize: 17, fontWeight: 700, color: '#f1f5f9', margin: 0 },
  cb:          { background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 18 },
  mf:          { padding: 24, display: 'flex', flexDirection: 'column', gap: 14 },
  fgrid:       { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  field:       { display: 'flex', flexDirection: 'column', gap: 5 },
  label:       { fontSize: 12, fontWeight: 500, color: '#94a3b8' },
  input:       { padding: '9px 12px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 13, outline: 'none' },
  preview:     { background: '#0f172a', borderRadius: 10, padding: 14, border: '1px solid #334155' },
  prevTitle:   { fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 10, letterSpacing: '0.05em', textTransform: 'uppercase' },
  prevRow:     { display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 },
  mfoot:       { display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 8 },
  cancelBtn:   { padding: '9px 20px', borderRadius: 8, border: '1px solid #334155', background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontSize: 13 },
  saveBtn:     { padding: '9px 20px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 },
};