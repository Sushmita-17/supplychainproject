// src/pages/Orders.js
import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus, Search, Filter, Eye, Edit2, Trash2, Download,
  FileText, CheckCircle, Clock, XCircle, Truck, Package,
  RefreshCw, ChevronDown, ArrowUpRight
} from 'lucide-react';
import API from '../utils/api';
import toast from 'react-hot-toast';

// ── Status config ─────────────────────────────────────────
const STATUS_CFG = {
  Pending:    { color: '#f59e0b', bg: 'rgba(245,158,11,0.15)',  icon: Clock,        label: 'Pending' },
  Confirmed:  { color: '#3b82f6', bg: 'rgba(59,130,246,0.15)',  icon: CheckCircle,  label: 'Confirmed' },
  Processing: { color: '#8b5cf6', bg: 'rgba(139,92,246,0.15)',  icon: Package,      label: 'Processing' },
  Shipped:    { color: '#06b6d4', bg: 'rgba(6,182,212,0.15)',   icon: Truck,        label: 'Shipped' },
  Delivered:  { color: '#10b981', bg: 'rgba(16,185,129,0.15)',  icon: CheckCircle,  label: 'Delivered' },
  Cancelled:  { color: '#ef4444', bg: 'rgba(239,68,68,0.15)',   icon: XCircle,      label: 'Cancelled' },
  Returned:   { color: '#6b7280', bg: 'rgba(107,114,128,0.15)', icon: RefreshCw,    label: 'Returned' },
};
const ALL_STATUSES = Object.keys(STATUS_CFG);

const ORDER_TYPES = ['Sales Order', 'Purchase Order'];
const PAYMENT_METHODS = ['Cash', 'Khalti', 'eSewa', 'Card', 'Bank Transfer', 'ConnectIPS'];

// ── Empty form ────────────────────────────────────────────
const EMPTY_ORDER = {
  order_type: 'Sales Order',
  customer_name: '',
  customer_email: '',
  customer_phone: '',
  customer_address: '',
  product_id: '',
  quantity: 1,
  unit_price: 0,
  discount: 0,
  payment_method: 'Cash',
  payment_status: 'Pending',
  notes: '',
  delivery_date: '',
};

// ── Modal wrapper ─────────────────────────────────────────
function Modal({ title, onClose, children, wide }) {
  return (
    <div style={s.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ ...s.modal, maxWidth: wide ? 780 : 560 }}>
        <div style={s.mHead}>
          <h3 style={s.mTitle}>{title}</h3>
          <button onClick={onClose} style={s.mClose}>✕</button>
        </div>
        <div style={s.mBody}>{children}</div>
      </div>
    </div>
  );
}

// ── Status badge ──────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = STATUS_CFG[status] || STATUS_CFG.Pending;
  const Icon = cfg.icon;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: cfg.bg, color: cfg.color }}>
      <Icon size={11} /> {cfg.label}
    </span>
  );
}

// ── Order Detail View ─────────────────────────────────────
function OrderDetail({ order, onClose, onStatusChange }) {
  const subtotal  = Number(order.quantity || 0) * Number(order.unit_price || 0);
  const discount  = subtotal * (Number(order.discount || 0) / 100);
  const vat       = (subtotal - discount) * 0.13;
  const total     = subtotal - discount + vat;

  const downloadInvoice = () => {
    const lines = [
      '=== INVOICE ===',
      `Order #${order.id}`,
      `Date: ${new Date(order.created_at || Date.now()).toLocaleString()}`,
      `Type: ${order.order_type}`,
      '',
      '--- Customer ---',
      `Name:    ${order.customer_name}`,
      `Email:   ${order.customer_email || 'N/A'}`,
      `Phone:   ${order.customer_phone || 'N/A'}`,
      `Address: ${order.customer_address || 'N/A'}`,
      '',
      '--- Items ---',
      `Product:  ${order.product_name || order.product_id}`,
      `Quantity: ${order.quantity}`,
      `Unit Price: $${Number(order.unit_price).toFixed(2)}`,
      `Subtotal:   $${subtotal.toFixed(2)}`,
      `Discount (${order.discount}%): -$${discount.toFixed(2)}`,
      `VAT (13%):  $${vat.toFixed(2)}`,
      `TOTAL:      $${total.toFixed(2)}`,
      '',
      '--- Payment ---',
      `Method: ${order.payment_method}`,
      `Status: ${order.payment_status}`,
      '',
      `Notes: ${order.notes || 'N/A'}`,
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `invoice_order_${order.id}.txt`; a.click();
    URL.revokeObjectURL(url);
    toast.success('Invoice downloaded');
  };

  return (
    <Modal title={`Order #${order.id} — Details`} onClose={onClose} wide>
      {/* Status bar */}
      <div style={s.statusBar}>
        {ALL_STATUSES.map(st => {
          const cfg = STATUS_CFG[st];
          const Icon = cfg.icon;
          const isActive = order.status === st;
          return (
            <button key={st} onClick={() => onStatusChange(order.id, st)}
              style={{ ...s.stBtn, background: isActive ? cfg.bg : 'transparent', color: isActive ? cfg.color : '#475569', border: `1px solid ${isActive ? cfg.color : '#334155'}` }}>
              <Icon size={12} /> {cfg.label}
            </button>
          );
        })}
      </div>

      <div style={s.detailGrid}>
        {/* Left */}
        <div>
          <div style={s.detailSection}>
            <div style={s.detailSectionTitle}>📋 Order Info</div>
            {[['Order ID', `#${order.id}`], ['Type', order.order_type], ['Status', ''], ['Created', new Date(order.created_at || Date.now()).toLocaleString()], ['Delivery', order.delivery_date ? new Date(order.delivery_date).toLocaleDateString() : 'N/A']].map(([l, v]) => (
              <div key={l} style={s.detailRow}>
                <span style={s.detailLabel}>{l}</span>
                {l === 'Status' ? <StatusBadge status={order.status} /> : <span style={s.detailValue}>{v}</span>}
              </div>
            ))}
          </div>

          <div style={s.detailSection}>
            <div style={s.detailSectionTitle}>👤 Customer</div>
            {[['Name', order.customer_name], ['Email', order.customer_email || 'N/A'], ['Phone', order.customer_phone || 'N/A'], ['Address', order.customer_address || 'N/A']].map(([l, v]) => (
              <div key={l} style={s.detailRow}>
                <span style={s.detailLabel}>{l}</span>
                <span style={s.detailValue}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right */}
        <div>
          <div style={s.detailSection}>
            <div style={s.detailSectionTitle}>📦 Product</div>
            {[['Product', order.product_name || `ID: ${order.product_id}`], ['Category', order.category || 'N/A'], ['Quantity', order.quantity], ['Unit Price', `$${Number(order.unit_price).toFixed(2)}`]].map(([l, v]) => (
              <div key={l} style={s.detailRow}>
                <span style={s.detailLabel}>{l}</span>
                <span style={s.detailValue}>{v}</span>
              </div>
            ))}
          </div>

          {/* Invoice summary */}
          <div style={s.invoiceBox}>
            <div style={s.detailSectionTitle}>🧾 Invoice Summary</div>
            {[['Subtotal', `$${subtotal.toFixed(2)}`], [`Discount (${order.discount || 0}%)`, `-$${discount.toFixed(2)}`], ['VAT (13%)', `$${vat.toFixed(2)}`]].map(([l, v]) => (
              <div key={l} style={s.invoiceRow}><span style={{ color: '#64748b', fontSize: 13 }}>{l}</span><span style={{ fontSize: 13, color: '#94a3b8' }}>{v}</span></div>
            ))}
            <div style={{ ...s.invoiceRow, borderTop: '1px solid #334155', marginTop: 8, paddingTop: 10 }}>
              <span style={{ fontWeight: 700, color: '#f1f5f9', fontSize: 15 }}>Total</span>
              <span style={{ fontWeight: 800, color: '#10b981', fontSize: 18 }}>${total.toFixed(2)}</span>
            </div>
            <div style={s.invoiceRow}>
              <span style={{ color: '#64748b', fontSize: 12 }}>Payment</span>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>{order.payment_method} — {order.payment_status}</span>
            </div>
          </div>

          {order.notes && (
            <div style={s.notesBox}><span style={{ color: '#64748b', fontWeight: 600 }}>Notes: </span>{order.notes}</div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: '1px solid #334155' }}>
        <button onClick={downloadInvoice} style={s.btnSecondary}><Download size={14} /> Download Invoice</button>
        <button onClick={onClose} style={s.btnPrimary}>Close</button>
      </div>
    </Modal>
  );
}

// ── Main Orders Page ──────────────────────────────────────
export default function Orders() {
  const [orders, setOrders]         = useState([]);
  const [inventory, setInventory]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [statusFilter, setStatus]   = useState('All');
  const [typeFilter, setType]       = useState('All');
  const [showModal, setShowModal]   = useState(false);
  const [viewing, setViewing]       = useState(null);
  const [editing, setEditing]       = useState(null);
  const [form, setForm]             = useState(EMPTY_ORDER);
  const [saving, setSaving]         = useState(false);
  const [page, setPage]             = useState(1);
  const PER_PAGE = 15;

  // ── Load ──────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, invRes] = await Promise.all([
        API.get('/orders').catch(() => ({ data: [] })),
        API.get('/inventory', { params: { per_page: 500 } }),
      ]);
      setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : []);
      setInventory(invRes.data?.items || []);
    } catch (e) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Filter + paginate ──────────────────────────────────
  const filtered = orders.filter(o => {
    const matchSearch = !search || [o.customer_name, o.product_name, String(o.id)].some(v => v?.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = statusFilter === 'All' || o.status === statusFilter;
    const matchType   = typeFilter === 'All'   || o.order_type === typeFilter;
    return matchSearch && matchStatus && matchType;
  });

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  // ── Summary stats ──────────────────────────────────────
  const totalRevenue = orders.reduce((a, o) => {
    const sub = Number(o.quantity || 0) * Number(o.unit_price || 0);
    return a + sub * (1 - Number(o.discount || 0) / 100) * 1.13;
  }, 0);

  const countByStatus = ALL_STATUSES.reduce((acc, st) => {
    acc[st] = orders.filter(o => o.status === st).length;
    return acc;
  }, {});

  // ── CRUD ──────────────────────────────────────────────
  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_ORDER);
    setShowModal(true);
  };

  const openEdit = o => {
    setEditing(o);
    setForm({ ...EMPTY_ORDER, ...o });
    setShowModal(true);
  };

  const handleProductChange = e => {
    const pid = e.target.value;
    const product = inventory.find(i => String(i.id) === String(pid));
    setForm(f => ({
      ...f,
      product_id: pid,
      unit_price: product ? Number(product.price).toFixed(2) : f.unit_price,
      discount: product ? Number(product.discount_percentage).toFixed(2) : f.discount,
    }));
  };

  const save = async e => {
    e.preventDefault();
    if (!form.customer_name) { toast.error('Customer name required'); return; }
    if (!form.product_id)    { toast.error('Select a product'); return; }
    setSaving(true);
    try {
      if (editing) {
        await API.put(`/orders/${editing.id}`, form);
        toast.success('Order updated');
      } else {
        await API.post('/orders', form);
        toast.success('Order created');
      }
      setShowModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error saving order');
    } finally {
      setSaving(false);
    }
  };

  const deleteOrder = async o => {
    if (!window.confirm(`Delete order #${o.id}?`)) return;
    try {
      await API.delete(`/orders/${o.id}`);
      toast.success('Order deleted');
      load();
    } catch {
      toast.error('Delete failed');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await API.put(`/orders/${id}/status`, { status });
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
      if (viewing?.id === id) setViewing(v => ({ ...v, status }));
      toast.success('Status updated');
    } catch {
      toast.error('Update failed');
    }
  };

  // ── Live price preview ─────────────────────────────────
  const subtotal  = Number(form.quantity || 0) * Number(form.unit_price || 0);
  const discAmt   = subtotal * (Number(form.discount || 0) / 100);
  const vatAmt    = (subtotal - discAmt) * 0.13;
  const totalAmt  = subtotal - discAmt + vatAmt;

  const fmt = n => `$${Number(n || 0).toFixed(2)}`;

  return (
    <div style={s.page}>
      {/* ── Header ── */}
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>📋 Order Management</h1>
          <p style={s.sub}>{orders.length} total orders • {countByStatus.Pending || 0} pending</p>
        </div>
        <div style={s.headerActions}>
          <button onClick={load} style={s.btnSecondary}><RefreshCw size={15} /> Refresh</button>
          <button onClick={() => window.open('http://localhost:5000/api/reports/export/csv?type=orders', '_blank')} style={s.btnSecondary}><Download size={15} /> Export</button>
          <button onClick={openAdd} style={s.btnPrimary}><Plus size={15} /> New Order</button>
        </div>
      </div>

      {/* ── KPI cards ── */}
      <div style={s.kpiGrid}>
        <div style={{ ...s.kpiCard, borderTop: '3px solid #3b82f6' }}>
          <div style={s.kpiVal}>📋 {orders.length}</div>
          <div style={s.kpiLabel}>Total Orders</div>
        </div>
        <div style={{ ...s.kpiCard, borderTop: '3px solid #f59e0b' }}>
          <div style={{ ...s.kpiVal, color: '#f59e0b' }}>⏳ {countByStatus.Pending || 0}</div>
          <div style={s.kpiLabel}>Pending</div>
        </div>
        <div style={{ ...s.kpiCard, borderTop: '3px solid #10b981' }}>
          <div style={{ ...s.kpiVal, color: '#10b981' }}>✅ {countByStatus.Delivered || 0}</div>
          <div style={s.kpiLabel}>Delivered</div>
        </div>
        <div style={{ ...s.kpiCard, borderTop: '3px solid #ef4444' }}>
          <div style={{ ...s.kpiVal, color: '#ef4444' }}>❌ {countByStatus.Cancelled || 0}</div>
          <div style={s.kpiLabel}>Cancelled</div>
        </div>
        <div style={{ ...s.kpiCard, borderTop: '3px solid #10b981' }}>
          <div style={{ ...s.kpiVal, color: '#10b981' }}>{fmt(totalRevenue)}</div>
          <div style={s.kpiLabel}>Total Revenue (incl. VAT)</div>
        </div>
      </div>

      {/* ── Status tabs ── */}
      <div style={s.tabs}>
        {['All', ...ALL_STATUSES].map(st => {
          const cfg = STATUS_CFG[st];
          const count = st === 'All' ? orders.length : countByStatus[st] || 0;
          return (
            <button key={st} onClick={() => { setStatus(st); setPage(1); }}
              style={{ ...s.tab, ...(statusFilter === st ? { background: cfg ? cfg.bg : 'rgba(59,130,246,0.15)', color: cfg ? cfg.color : '#60a5fa', border: `1px solid ${cfg ? cfg.color : '#3b82f6'}55` } : {}) }}>
              {st} {count > 0 && <span style={s.tabCount}>{count}</span>}
            </button>
          );
        })}
      </div>

      {/* ── Filters ── */}
      <div style={s.filters}>
        <div style={s.searchWrap}>
          <Search size={15} style={s.searchIcon} />
          <input style={s.searchInput} placeholder="Search by customer, product, order ID…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select value={typeFilter} onChange={e => { setType(e.target.value); setPage(1); }} style={s.sel}>
          <option value="All">All Types</option>
          {ORDER_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
      </div>

      {/* ── Table ── */}
      <div style={s.tableWrap}>
        {loading ? (
          <div style={s.loading}>Loading orders…</div>
        ) : (
          <table style={s.table}>
            <thead>
              <tr>{['Order #', 'Type', 'Customer', 'Product', 'Qty', 'Unit Price', 'Discount', 'Total', 'Payment', 'Status', 'Date', 'Actions'].map(h => (
                <th key={h} style={s.th}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {paginated.map(o => {
                const sub   = Number(o.quantity || 0) * Number(o.unit_price || 0);
                const disc  = sub * (Number(o.discount || 0) / 100);
                const total = (sub - disc) * 1.13;
                return (
                  <tr key={o.id} style={s.tr}>
                    <td style={{ ...s.td, color: '#64748b', fontFamily: 'monospace' }}>#{o.id}</td>
                    <td style={s.td}>
                      <span style={{ ...s.typeBadge, background: o.order_type === 'Sales Order' ? 'rgba(59,130,246,0.12)' : 'rgba(245,158,11,0.12)', color: o.order_type === 'Sales Order' ? '#60a5fa' : '#fbbf24' }}>
                        {o.order_type === 'Sales Order' ? '🛒' : '📥'} {o.order_type}
                      </span>
                    </td>
                    <td style={s.td}>
                      <div style={s.customerName}>{o.customer_name}</div>
                      {o.customer_phone && <div style={s.customerSub}>{o.customer_phone}</div>}
                    </td>
                    <td style={s.td}>
                      <div style={{ fontWeight: 600, color: '#e2e8f0', fontSize: 13 }}>{o.product_name || `Product #${o.product_id}`}</div>
                      {o.category && <div style={{ fontSize: 11, color: '#64748b' }}>{o.category}</div>}
                    </td>
                    <td style={{ ...s.td, textAlign: 'center' }}>{o.quantity}</td>
                    <td style={{ ...s.td, fontFamily: 'monospace' }}>{fmt(o.unit_price)}</td>
                    <td style={{ ...s.td, color: '#f59e0b' }}>{Number(o.discount || 0).toFixed(1)}%</td>
                    <td style={{ ...s.td, color: '#10b981', fontWeight: 700, fontFamily: 'monospace' }}>{fmt(total)}</td>
                    <td style={s.td}>
                      <div style={{ fontSize: 12 }}>{o.payment_method}</div>
                      <div style={{ fontSize: 11, color: o.payment_status === 'Paid' ? '#10b981' : '#f59e0b' }}>{o.payment_status}</div>
                    </td>
                    <td style={s.td}><StatusBadge status={o.status} /></td>
                    <td style={{ ...s.td, color: '#475569', fontSize: 11 }}>{new Date(o.created_at || Date.now()).toLocaleDateString()}</td>
                    <td style={s.td}>
                      <div style={s.rowActions}>
                        <button onClick={() => setViewing(o)} style={s.actionBtn} title="View"><Eye size={13} /></button>
                        <button onClick={() => openEdit(o)} style={s.actionBtn} title="Edit"><Edit2 size={13} /></button>
                        <button onClick={() => deleteOrder(o)} style={{ ...s.actionBtn, color: '#ef4444', background: 'rgba(239,68,68,0.1)' }} title="Delete"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {paginated.length === 0 && (
                <tr><td colSpan={12} style={{ ...s.td, textAlign: 'center', padding: 40, color: '#475569' }}>
                  {orders.length === 0 ? 'No orders yet. Create your first order!' : 'No orders match your filters.'}
                </td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div style={s.pagination}>
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} style={s.pageBtn}>← Prev</button>
          <span style={s.pageInfo}>Page {page} of {totalPages} • {filtered.length} orders</span>
          <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} style={s.pageBtn}>Next →</button>
        </div>
      )}

      {/* ── Order Detail Modal ── */}
      {viewing && (
        <OrderDetail
          order={viewing}
          onClose={() => setViewing(null)}
          onStatusChange={(id, st) => updateStatus(id, st)}
        />
      )}

      {/* ── Add / Edit Modal ── */}
      {showModal && (
        <Modal title={editing ? `Edit Order #${editing.id}` : 'Create New Order'} onClose={() => setShowModal(false)} wide>
          <form onSubmit={save}>
            {/* Order type */}
            <div style={s.formRow}>
              <div style={s.field}>
                <label style={s.label}>Order Type</label>
                <select style={s.input} value={form.order_type} onChange={e => setForm({ ...form, order_type: e.target.value })}>
                  {ORDER_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Delivery Date</label>
                <input style={s.input} type="date" value={form.delivery_date || ''} onChange={e => setForm({ ...form, delivery_date: e.target.value })} />
              </div>
            </div>

            {/* Customer info */}
            <div style={s.sectionHead}>👤 Customer Details</div>
            <div style={s.formGrid}>
              <div style={s.field}>
                <label style={s.label}>Customer Name *</label>
                <input style={s.input} required value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} placeholder="Full name" />
              </div>
              <div style={s.field}>
                <label style={s.label}>Email</label>
                <input style={s.input} type="email" value={form.customer_email || ''} onChange={e => setForm({ ...form, customer_email: e.target.value })} placeholder="email@example.com" />
              </div>
              <div style={s.field}>
                <label style={s.label}>Phone</label>
                <input style={s.input} value={form.customer_phone || ''} onChange={e => setForm({ ...form, customer_phone: e.target.value })} placeholder="+977 98XXXXXXXX" />
              </div>
              <div style={s.field}>
                <label style={s.label}>Address</label>
                <input style={s.input} value={form.customer_address || ''} onChange={e => setForm({ ...form, customer_address: e.target.value })} placeholder="Delivery address" />
              </div>
            </div>

            {/* Product */}
            <div style={s.sectionHead}>📦 Product Details</div>
            <div style={s.field}>
              <label style={s.label}>Product *</label>
              <select style={s.input} required value={form.product_id} onChange={handleProductChange}>
                <option value="">Select product…</option>
                {inventory.map(i => (
                  <option key={i.id} value={i.id}>
                    {i.name} — {i.category} — Stock: {i.stock_quantity} — ${Number(i.price).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
            <div style={s.formGrid}>
              <div style={s.field}>
                <label style={s.label}>Quantity *</label>
                <input style={s.input} type="number" min="1" required value={form.quantity} onChange={e => setForm({ ...form, quantity: parseInt(e.target.value) || 1 })} />
              </div>
              <div style={s.field}>
                <label style={s.label}>Unit Price ($)</label>
                <input style={s.input} type="number" step="0.01" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: e.target.value })} />
              </div>
              <div style={s.field}>
                <label style={s.label}>Discount (%)</label>
                <input style={s.input} type="number" step="0.01" min="0" max="100" value={form.discount} onChange={e => setForm({ ...form, discount: e.target.value })} />
              </div>
            </div>

            {/* Live price preview */}
            {form.product_id && (
              <div style={s.pricePreview}>
                <div style={s.previewRow}><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
                <div style={s.previewRow}><span>Discount ({form.discount}%)</span><span style={{ color: '#f59e0b' }}>-{fmt(discAmt)}</span></div>
                <div style={s.previewRow}><span>VAT (13%)</span><span>{fmt(vatAmt)}</span></div>
                <div style={{ ...s.previewRow, borderTop: '1px solid #334155', paddingTop: 8, marginTop: 4 }}>
                  <span style={{ fontWeight: 700, color: '#f1f5f9' }}>Total</span>
                  <span style={{ fontWeight: 800, color: '#10b981', fontSize: 16 }}>{fmt(totalAmt)}</span>
                </div>
              </div>
            )}

            {/* Payment */}
            <div style={s.sectionHead}>💳 Payment</div>
            <div style={s.formRow}>
              <div style={s.field}>
                <label style={s.label}>Payment Method</label>
                <select style={s.input} value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value })}>
                  {PAYMENT_METHODS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Payment Status</label>
                <select style={s.input} value={form.payment_status} onChange={e => setForm({ ...form, payment_status: e.target.value })}>
                  {['Pending', 'Paid', 'Partial', 'Overdue'].map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>

            {/* Notes */}
            <div style={s.field}>
              <label style={s.label}>Notes</label>
              <textarea style={{ ...s.input, minHeight: 70, resize: 'vertical' }} value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Special instructions, remarks…" />
            </div>

            <div style={s.modalFooter}>
              <button type="button" onClick={() => setShowModal(false)} style={s.btnSecondary}>Cancel</button>
              <button type="submit" disabled={saving} style={s.btnPrimary}>
                {saving ? 'Saving…' : editing ? '✔ Update Order' : '✔ Create Order'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────
const s = {
  page: { fontFamily: 'Inter, sans-serif' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 },
  h1: { fontSize: 22, fontWeight: 700, color: '#f1f5f9', margin: 0 },
  sub: { fontSize: 13, color: '#64748b', marginTop: 4 },
  headerActions: { display: 'flex', gap: 10 },
  btnPrimary: { display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  btnSecondary: { display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 8, border: '1px solid #334155', background: 'transparent', color: '#94a3b8', fontSize: 13, cursor: 'pointer' },

  kpiGrid: { display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12, marginBottom: 20 },
  kpiCard: { background: '#1e293b', borderRadius: 10, padding: '14px 16px', border: '1px solid #334155' },
  kpiVal: { fontSize: 20, fontWeight: 800, color: '#f1f5f9', marginBottom: 4 },
  kpiLabel: { fontSize: 11, color: '#64748b', fontWeight: 500 },

  tabs: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  tab: { padding: '6px 13px', borderRadius: 20, border: '1px solid #334155', background: 'transparent', color: '#64748b', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, transition: 'all .15s' },
  tabCount: { background: 'rgba(255,255,255,0.1)', borderRadius: 10, padding: '0px 6px', fontSize: 10, fontWeight: 700 },

  filters: { display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' },
  searchWrap: { position: 'relative', flex: 1, minWidth: 200 },
  searchIcon: { position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#475569' },
  searchInput: { width: '100%', paddingLeft: 36, padding: '9px 12px 9px 36px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 13, outline: 'none', boxSizing: 'border-box' },
  sel: { padding: '9px 12px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 13, outline: 'none' },

  tableWrap: { background: '#1e293b', borderRadius: 12, border: '1px solid #334155', overflow: 'auto' },
  loading: { color: '#64748b', textAlign: 'center', padding: 50 },
  table: { width: '100%', borderCollapse: 'collapse', minWidth: 1100 },
  th: { padding: '11px 13px', textAlign: 'left', fontSize: 11, color: '#64748b', fontWeight: 700, borderBottom: '1px solid #334155', whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '.4px' },
  tr: { borderBottom: '1px solid rgba(30,45,64,0.7)', transition: 'background .1s' },
  td: { padding: '10px 13px', fontSize: 13, color: '#cbd5e1', verticalAlign: 'middle' },
  typeBadge: { padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 700 },
  customerName: { fontWeight: 600, color: '#e2e8f0', fontSize: 13 },
  customerSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  rowActions: { display: 'flex', gap: 5 },
  actionBtn: { background: 'rgba(59,130,246,0.1)', border: 'none', borderRadius: 6, padding: '5px 7px', color: '#60a5fa', cursor: 'pointer', display: 'flex', alignItems: 'center' },

  pagination: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 18 },
  pageBtn: { padding: '7px 16px', borderRadius: 8, border: '1px solid #334155', background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontSize: 13 },
  pageInfo: { fontSize: 13, color: '#64748b' },

  // Modal
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9000, padding: 20 },
  modal: { background: '#1e293b', borderRadius: 16, border: '1px solid #334155', width: '100%', maxHeight: '92vh', overflowY: 'auto' },
  mHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 24px', borderBottom: '1px solid #334155' },
  mTitle: { fontSize: 16, fontWeight: 700, color: '#f1f5f9', margin: 0 },
  mClose: { background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 18 },
  mBody: { padding: 24 },

  // Status bar in detail
  statusBar: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20 },
  stBtn: { display: 'flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 20, fontSize: 11, fontWeight: 700, cursor: 'pointer', transition: 'all .15s' },

  // Detail grid
  detailGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 },
  detailSection: { background: '#0f172a', borderRadius: 10, padding: 16, marginBottom: 14, border: '1px solid #1e293b' },
  detailSectionTitle: { fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 10 },
  detailRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #1e293b' },
  detailLabel: { fontSize: 12, color: '#64748b' },
  detailValue: { fontSize: 13, fontWeight: 600, color: '#e2e8f0', textAlign: 'right' },

  invoiceBox: { background: '#0f172a', borderRadius: 10, padding: 16, border: '1px solid #1e293b' },
  invoiceRow: { display: 'flex', justifyContent: 'space-between', padding: '5px 0' },
  notesBox: { marginTop: 12, padding: '10px 14px', background: '#0f172a', borderRadius: 8, fontSize: 13, color: '#94a3b8', border: '1px solid #1e293b' },

  // Form
  sectionHead: { fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.5px', margin: '16px 0 10px', paddingBottom: 6, borderBottom: '1px solid #334155' },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 4 },
  formRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 4 },
  field: { display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: 600, color: '#94a3b8' },
  input: { padding: '9px 12px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 13, outline: 'none' },

  pricePreview: { background: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 10, padding: '12px 16px', marginBottom: 14 },
  previewRow: { display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#94a3b8', padding: '4px 0' },

  modalFooter: { display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: '1px solid #334155' },
};