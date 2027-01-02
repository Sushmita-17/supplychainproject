import { CreditCard, RefreshCw, ShoppingCart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDateTime, formatMoney } from '../config/brand';
import API from '../utils/api';

const money = value => formatMoney(value, { decimals: 2 });

const dateLabel = value => formatDateTime(value);

export default function Payments() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [settlements, setSettlements] = useState([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([API.get('/payments'), API.get('/payments/stats')])
      .then(([paymentResponse, statsResponse]) => {
        if (!active) return;
        setItems(paymentResponse.data.items || []);
        setStats(statsResponse.data || {});
      })
      .catch(requestError => {
        if (active) setError(requestError.response?.data?.error || 'Could not load payments.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [reloadKey]);

  useEffect(() => {
    API.get('/shipments/cod-settlements')
      .then(response => setSettlements(response.data.items || []))
      .catch(() => {});
  }, [reloadKey]);

  const filteredItems = items.filter(item => {
    const text = `${item.txn_id || ''} ${item.description || ''} ${item.method || ''}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (statusFilter === 'all' || item.status === statusFilter);
  });

  return (
    <div style={s.page}>
      <header style={s.header}>
        <div>
          <h1 style={s.title}>Payments</h1>
          <p style={s.subtitle}>Payment transactions and collection status</p>
        </div>
        <div style={s.actions}>
          <button type="button" style={s.secondaryButton} onClick={() => setReloadKey(value => value + 1)} disabled={loading}>
            <RefreshCw size={16} /> Refresh
          </button>
          <Link to="/sales" style={s.primaryButton}><ShoppingCart size={16} /> Record Sale</Link>
        </div>
      </header>

      {error && <div role="alert" style={s.error}>{error}</div>}

      <section style={s.metrics} aria-label="Payment summary">
        <article style={s.metric}><span>Collected</span><strong>{money(stats.total_collected)}</strong></article>
        <article style={s.metric}><span>Pending</span><strong>{money(stats.pending_amount)}</strong></article>
        <article style={s.metric}><span>Failed</span><strong>{Number(stats.failed_count) || 0}</strong></article>
        <article style={s.metric}><span>Transactions</span><strong>{items.length}</strong></article>
      </section>

      <section style={s.panel}>
        <div style={{ padding:'12px 14px', borderBottom:'1px solid #e2e8f0' }}>
          <strong style={{ fontSize:13, color:'#10202e' }}>Courier COD Settlements</strong>
        </div>
        {settlements.length === 0 ? (
          <div style={s.empty}>No COD settlements yet.</div>
        ) : (
          <div style={s.scroll}>
            <table style={s.table}>
              <thead>
                <tr>{['Settlement','Courier','Date','Collected','Deductions','Net Payable','Status'].map(label => <th key={label} style={s.th}>{label}</th>)}</tr>
              </thead>
              <tbody>
                {settlements.map(settlement => (
                  <tr key={settlement.id}>
                    <td style={s.td}><strong>{settlement.settlement_number}</strong></td>
                    <td style={s.td}>{settlement.courier_name}</td>
                    <td style={s.td}>{settlement.settlement_date ? dateLabel(settlement.settlement_date) : '—'}</td>
                    <td style={s.td}>{money(settlement.collected_amount)}</td>
                    <td style={s.td}>{money(settlement.courier_deductions)}</td>
                    <td style={s.td}><strong>{money(settlement.net_payable)}</strong></td>
                    <td style={s.td}>{settlement.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={s.toolbar}>
        <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search transaction, description, or method" style={s.search} />
        <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} style={s.select} aria-label="Filter by payment status">
          <option value="all">All statuses</option>
          {['success', 'pending', 'failed'].map(status => <option key={status} value={status}>{status}</option>)}
        </select>
      </section>

      <section style={s.panel}>
        {loading ? <div style={s.empty}>Loading payments...</div> : (
          <div style={s.scroll}>
            <table style={s.table}>
              <thead><tr>{['Transaction', 'Description', 'Method', 'Date', 'Amount', 'Status'].map(label => <th key={label} style={s.th}>{label}</th>)}</tr></thead>
              <tbody>
                {filteredItems.map(payment => (
                  <tr key={payment.id}>
                    <td style={s.td}><strong>{payment.txn_id || `PAY-${payment.id}`}</strong></td>
                    <td style={s.td}>{payment.description || '—'}</td>
                    <td style={s.td}><span style={s.method}><CreditCard size={14} />{payment.method || '—'}</span></td>
                    <td style={s.td}>{dateLabel(payment.created_at)}</td>
                    <td style={s.td}>{money(payment.amount)}</td>
                    <td style={s.td}><span style={{ ...s.badge, ...(payment.status === 'success' ? s.success : payment.status === 'failed' ? s.failed : s.pending) }}>{payment.status || 'unknown'}</span></td>
                  </tr>
                ))}
                {!filteredItems.length && <tr><td colSpan={6} style={s.empty}>{items.length ? 'No payments match these filters.' : 'No payment transactions yet.'}</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

const s = {
  page: { padding: '20px 24px 32px', background: '#f3f5f7', minHeight: '100%' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 18, paddingBottom: 14, borderBottom: '1px solid #d8dee6' },
  title: { margin: 0, color: '#10202e', fontSize: 20, fontWeight: 700 },
  subtitle: { margin: '4px 0 0', color: '#667788', fontSize: 12 },
  actions: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  primaryButton: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 34, padding: '0 14px', color: '#fff', background: '#0f5a8a', border: '1px solid #0f5a8a', borderRadius: 3, fontSize: 12, fontWeight: 600, textDecoration: 'none' },
  secondaryButton: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 34, padding: '0 12px', color: '#162330', background: '#fff', border: '1px solid #c4cdd6', borderRadius: 3, fontSize: 12, fontWeight: 600, cursor: 'pointer' },
  metrics: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginBottom: 16 },
  metric: { display: 'grid', gap: 8, padding: 16, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, color: '#64748b', fontSize: 13 },
  toolbar: { display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 14 },
  search: { flex: '1 1 280px', minHeight: 40, padding: '0 11px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#0f172a', fontSize: 13 },
  select: { minHeight: 40, padding: '0 10px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#334155' },
  panel: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' },
  scroll: { overflowX: 'auto' },
  table: { width: '100%', minWidth: 820, borderCollapse: 'collapse' },
  th: { padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', borderBottom: '1px solid #e2e8f0' },
  td: { padding: '13px 14px', color: '#334155', fontSize: 13, borderBottom: '1px solid #f1f5f9' },
  method: { display: 'inline-flex', alignItems: 'center', gap: 6, textTransform: 'capitalize' },
  badge: { display: 'inline-flex', padding: '4px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700, textTransform: 'capitalize' },
  success: { color: '#047857', background: '#d1fae5' },
  pending: { color: '#b45309', background: '#fef3c7' },
  failed: { color: '#b91c1c', background: '#fee2e2' },
  empty: { padding: 26, textAlign: 'center', color: '#64748b', fontSize: 13 },
  error: { marginBottom: 14, padding: '12px 14px', color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, fontSize: 13 },
};