import { Edit2, Mail, Phone, Plus, Search, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import API from '../utils/api';

const EMPTY = { name: '', email: '', phone: '', address: '', customer_type: 'retail', credit_limit:0, credit_days:0, credit_blocked:false };

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [ageing, setAgeing] = useState([]);

  const load = () => {
    setLoading(true);
    API.get('/customers')
      .then((r) => setCustomers(r.data.items || []))
      .catch(() => toast.error('Could not load customers'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    API.get('/customers/credit-ageing')
      .then((r) => setAgeing(r.data.items || []))
      .catch(() => {});
  }, [loading]);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...c }); setShowModal(true); };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await API.put(`/customers/${editing.id}`, form);
        toast.success('Customer updated');
      } else {
        await API.post('/customers', form);
        toast.success('Customer added');
      }
      setShowModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save customer');
    } finally {
      setSaving(false);
    }
  };

  const del = async (c) => {
    if (!window.confirm(`Delete "${c.name}"?`)) return;
    try {
      await API.delete(`/customers/${c.id}`);
      toast.success('Customer removed');
      load();
    } catch {
      toast.error('Delete failed');
    }
  };

  const filtered = customers.filter((c) => {
    const text = `${c.name || ''} ${c.email || ''} ${c.phone || ''} ${c.address || ''}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (typeFilter === 'all' || c.customer_type === typeFilter);
  });

  const wholesaleCount = customers.filter((c) => c.customer_type === 'wholesale').length;
  const retailCount = customers.filter((c) => c.customer_type === 'retail').length;

  return (
    <div className="scm-page">
      <div className="scm-header">
        <div>
          <h1 className="scm-title">Customers &amp; Dealers</h1>
          <p className="scm-subtitle">Manage wholesale dealers, retail stores, and direct buyers</p>
        </div>
        <button type="button" onClick={openAdd} className="scm-btn-primary">
          <Plus size={14} />
          <span>Add Customer</span>
        </button>
      </div>

      <section style={s.kpiGrid}>
        <div style={s.kpiCard}><span style={s.kpiLbl}>Total Accounts</span><strong className="tabular" style={s.kpiVal}>{customers.length}</strong></div>
        <div style={s.kpiCard}><span style={s.kpiLbl}>Wholesale / Dealers</span><strong className="tabular" style={{ ...s.kpiVal, color: '#0f5a8a' }}>{wholesaleCount}</strong></div>
        <div style={s.kpiCard}><span style={s.kpiLbl}>Retail / Direct</span><strong className="tabular" style={{ ...s.kpiVal, color: '#0f766e' }}>{retailCount}</strong></div>
      </section>

      {ageing.length > 0 && (
        <div style={s.ageingPanel}>
          <strong style={s.ageingTitle}>Credit &amp; Overdue Ageing</strong>
          <div style={s.ageingList}>
            {ageing.slice(0, 8).map((row) => (
              <div key={row.id} style={s.ageingRow}>
                <div>
                  <strong style={s.ageingName}>{row.name}</strong>
                  <div style={s.ageingMeta}>Outstanding Rs. {Number(row.outstanding || 0).toLocaleString()}</div>
                </div>
                <div style={s.ageingBuckets}>
                  <span>31–60: {Number(row.days_31_60 || 0).toLocaleString()}</span>
                  <span>61–90: {Number(row.days_61_90 || 0).toLocaleString()}</span>
                  <span>90+: {Number(row.days_over_90 || 0).toLocaleString()}</span>
                </div>
                <strong style={{ ...s.ageingBalance, color: row.over_limit ? '#b42318' : '#0f766e' }}>
                  {row.over_limit ? 'Over limit' : `Available ${Number(row.available_credit || 0).toLocaleString()}`}
                </strong>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={s.toolbar}>
        <div style={s.searchBox}>
          <Search size={14} color="#667788" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, or city..."
            style={s.searchInput}
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="scm-input" style={{ width: 170 }}>
          <option value="all">All buyer types</option>
          <option value="wholesale">Wholesale / Dealer</option>
          <option value="retail">Retail / Direct</option>
        </select>
      </div>

      <div className="scm-panel">
        <div style={{ overflowX: 'auto' }}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Code</th>
                <th style={s.th}>Name</th>
                <th style={s.th}>Contact</th>
                <th style={s.th}>Address / City</th>
                <th style={s.th}>Type</th>
                <th style={{ ...s.th, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={s.empty}>Loading customers...</td></tr>
              ) : filtered.map((c) => {
                const isWholesale = c.customer_type === 'wholesale';
                return (
                  <tr key={c.id} style={s.tr}>
                    <td className="mono" style={{ ...s.td, fontSize: 11.5, color: '#667788' }}>CUST-{String(c.id).padStart(4, '0')}</td>
                    <td style={s.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={s.avatar}>{c.name?.[0]?.toUpperCase() || 'C'}</div>
                        <span style={{ fontWeight: 600, color: '#10202e' }}>{c.name}</span>
                      </div>
                    </td>
                    <td style={s.td}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 12 }}>
                        {c.email && <span style={s.contactRow}><Mail size={12} color="#667788" />{c.email}</span>}
                        {c.phone && <span style={s.contactRow}><Phone size={12} color="#667788" />{c.phone}</span>}
                        {!c.email && !c.phone && <span style={{ color: '#667788' }}>—</span>}
                      </div>
                    </td>
                    <td style={{ ...s.td, color: '#435364' }}>{c.address || '—'}</td>
                    <td style={s.td}>
                      <span
                        style={{
                          ...s.badge,
                          background: isWholesale ? '#edf5fa' : '#ecf7f5',
                          color: isWholesale ? '#0f5a8a' : '#0f766e',
                          borderColor: isWholesale ? '#c4dced' : '#bde0da',
                        }}
                      >
                        {isWholesale ? 'Wholesale' : 'Retail'}
                      </span>
                    </td>
                    <td style={{ ...s.td, textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button type="button" onClick={() => openEdit(c)} style={s.editBtn} title="Edit"><Edit2 size={13} /></button>
                        <button type="button" onClick={() => del(c)} style={s.delBtn} title="Delete"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={6} style={s.empty}>No customers match your filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div style={s.overlay} onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.mh}>
              <h3 style={s.mt}>{editing ? 'Edit Customer' : 'Add Customer'}</h3>
              <button type="button" onClick={() => setShowModal(false)} style={s.cb}><X size={16} /></button>
            </div>
            <form onSubmit={save} style={s.mf}>
              <div style={s.fgrid}>
                <div style={s.field}>
                  <label style={s.label}>Full / Firm Name *</label>
                  <input className="scm-input" required value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Customer or business name" />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Buyer Type</label>
                  <select className="scm-input" value={form.customer_type || 'retail'} onChange={(e) => setForm({ ...form, customer_type: e.target.value })}>
                    <option value="wholesale">Wholesale / Dealer</option>
                    <option value="retail">Retail / Direct</option>
                  </select>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Email</label>
                  <input className="scm-input" type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="buyer@company.com" />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Phone</label>
                  <input className="scm-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+977 98..." />
                </div>
                <div style={{ ...s.field, gridColumn: '1 / -1' }}>
                  <label style={s.label}>Address / City</label>
                  <input className="scm-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="e.g. Kuleshwor, Kathmandu" />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Credit Limit</label>
                  <input className="scm-input" type="number" min="0" step="0.01" value={form.credit_limit || 0} onChange={(e) => setForm({ ...form, credit_limit:e.target.value })} />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Credit Days</label>
                  <input className="scm-input" type="number" min="0" step="1" value={form.credit_days || 0} onChange={(e) => setForm({ ...form, credit_days:e.target.value })} />
                </div>
                <label style={{ ...s.field, gridColumn:'1 / -1', flexDirection:'row', alignItems:'center', gap:8 }}>
                  <input type="checkbox" checked={Boolean(form.credit_blocked)} onChange={(e) => setForm({ ...form, credit_blocked:e.target.checked })} />
                  <span style={s.label}>Block credit sales</span>
                </label>
              </div>
              <div style={s.mfoot}>
                <button type="button" onClick={() => setShowModal(false)} className="scm-btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="scm-btn-primary">
                  {saving ? 'Saving...' : editing ? 'Update Customer' : 'Add Customer'}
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
  kpiGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 14 },
  kpiCard: { background: '#ffffff', border: '1px solid #d8dee6', borderRadius: 4, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 4 },
  kpiLbl: { fontSize: 11, fontWeight: 700, color: '#516172', textTransform: 'uppercase', letterSpacing: '0.04em' },
  kpiVal: { fontSize: 22, fontWeight: 700, color: '#10202e' },
  ageingPanel: { background:'#ffffff', border:'1px solid #d8dee6', borderRadius:4, padding:'12px 14px', marginBottom:12 },
  ageingTitle: { fontSize:12, color:'#10202e' },
  ageingList: { display:'flex', flexDirection:'column', gap:6, marginTop:8 },
  ageingRow: { display:'grid', gridTemplateColumns:'1.2fr 2fr 1fr', alignItems:'center', gap:12, padding:'8px 0', borderTop:'1px solid #edf0f4' },
  ageingName: { fontSize:12, color:'#10202e' },
  ageingMeta: { fontSize:11, color:'#667788', marginTop:2 },
  ageingBuckets: { display:'flex', gap:12, fontSize:11, color:'#516172' },
  ageingBalance: { fontSize:12, textAlign:'right' },
  toolbar: { display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 },
  searchBox: { flex: '1 1 260px', display: 'flex', alignItems: 'center', gap: 8, padding: '0 11px', background: '#ffffff', border: '1px solid #bfc9d4', borderRadius: 3 },
  searchInput: { flex: 1, border: 'none', outline: 'none', padding: '9px 0', fontSize: 13, color: '#162330', background: 'transparent' },
  table: { width: '100%', borderCollapse: 'collapse', minWidth: 720 },
  th: { textAlign: 'left', padding: '9px 14px', fontSize: 11, fontWeight: 600, color: '#516172', background: '#f4f6f8', borderBottom: '1px solid #d8dee6', whiteSpace: 'nowrap' },
  tr: { borderBottom: '1px solid #edf0f4' },
  td: { padding: '10px 14px', fontSize: 12.5, color: '#314152', verticalAlign: 'middle' },
  empty: { padding: '32px 14px', textAlign: 'center', fontSize: 13, color: '#667788' },
  avatar: { width: 28, height: 28, borderRadius: 3, background: '#10202e', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 },
  contactRow: { display: 'inline-flex', alignItems: 'center', gap: 5, color: '#435364' },
  badge: { display: 'inline-block', padding: '2px 8px', borderRadius: 2, border: '1px solid transparent', fontSize: 10.5, fontWeight: 600, textTransform: 'uppercase' },
  editBtn: { width: 28, height: 28, borderRadius: 3, border: '1px solid #c4dced', background: '#edf5fa', color: '#0f5a8a', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
  delBtn: { width: 28, height: 28, borderRadius: 3, border: '1px solid #f0b8b5', background: '#fef2f1', color: '#b42318', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(16,32,46,0.48)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 },
  modal: { background: '#ffffff', border: '1px solid #c4cdd6', borderRadius: 4, width: '100%', maxWidth: 520, boxShadow: '0 16px 40px rgba(16,32,46,0.2)' },
  mh: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #e9edf2' },
  mt: { fontSize: 15, fontWeight: 700, color: '#10202e', margin: 0 },
  cb: { background: 'transparent', border: 'none', color: '#667788', display: 'flex', padding: 4 },
  mf: { padding: 20 },
  fgrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  field: { display: 'flex', flexDirection: 'column', gap: 5 },
  label: { fontSize: 12, fontWeight: 600, color: '#2c3d4e' },
  mfoot: { display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 14, marginTop: 16, borderTop: '1px solid #e9edf2' },
};
