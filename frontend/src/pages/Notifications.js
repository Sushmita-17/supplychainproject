// src/pages/Notifications.js
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

const TYPE_COLORS = {
  low_stock:     { bg:'rgba(239,68,68,0.1)',   border:'rgba(239,68,68,0.3)',   color:'#ef4444', icon:'circle' },
  reorder:       { bg:'rgba(245,158,11,0.1)',  border:'rgba(245,158,11,0.3)',  color:'#f59e0b', icon:'box' },
  delay:         { bg:'rgba(239,68,68,0.1)',   border:'rgba(239,68,68,0.3)',   color:'#ef4444', icon:'warning' },
  system:        { bg:'rgba(59,130,246,0.1)',  border:'rgba(59,130,246,0.3)',  color:'#3b82f6', icon:'check' },
  high_demand:   { bg:'rgba(16,185,129,0.1)',  border:'rgba(16,185,129,0.3)',  color:'#10b981', icon:'trending' },
  purchase_order: { bg:'rgba(139,92,246,0.1)', border:'rgba(139,92,246,0.3)',  color:'#a78bfa', icon:'box' },
  payment:       { bg:'rgba(16,185,129,0.1)',  border:'rgba(16,185,129,0.3)',  color:'#10b981', icon:'dollar' },
  feedback:      { bg:'rgba(245,158,11,0.1)',  border:'rgba(245,158,11,0.3)',  color:'#f59e0b', icon:'edit' },
  chat:          { bg:'rgba(139,92,246,0.1)',  border:'rgba(139,92,246,0.3)',  color:'#a78bfa', icon:'message' },
  new_product:   { bg:'rgba(59,130,246,0.1)',  border:'rgba(59,130,246,0.3)',  color:'#3b82f6', icon:'plus' },
  out_of_stock:  { bg:'rgba(239,68,68,0.1)',   border:'rgba(239,68,68,0.3)',   color:'#ef4444', icon:'x' },
};

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [unreadCount, setUnreadCount] = useState(0);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [sending, setSending] = useState(false);

  const userRole = user?.role?.toLowerCase();
  const isAdmin = userRole === 'admin';
  const isStaff = userRole === 'staff';
  const canBroadcast = isAdmin || isStaff;
  const canDeleteAll = isAdmin;

  const load = async () => {
    setLoading(true);
    try {
      const [notifs, count] = await Promise.all([
        API.get('/notifications'),
        API.get('/notifications/unread-count'),
      ]);
      setNotifications(notifs.data.items || []);
      setUnreadCount(count.data.count || 0);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    try {
      await API.put(`/notifications/${id}/read`);
      load();
    } catch (error) {
      toast.error('Failed to mark as read');
    }
  };

  const markAllRead = async () => {
    try {
      await API.put('/notifications/read-all');
      toast.success('All notifications marked as read');
      load();
    } catch (error) {
      toast.error('Failed to mark all as read');
    }
  };

  const deleteAll = async () => {
    if (!window.confirm('Are you sure you want to delete all notifications?')) return;
    try {
      await API.delete('/notifications/all');
      toast.success('All notifications deleted');
      load();
    } catch (error) {
      toast.error('Failed to delete notifications');
    }
  };

  const sendBroadcast = async () => {
    if (!broadcastTitle.trim() || !broadcastMsg.trim()) {
      toast.error('Please enter both title and message');
      return;
    }
    setSending(true);
    try {
      await API.post('/notifications/broadcast', {
        title: broadcastTitle,
        message: broadcastMsg,
      });
      toast.success('Broadcast sent to all users');
      setShowBroadcastModal(false);
      setBroadcastTitle('');
      setBroadcastMsg('');
      load();
    } catch (error) {
      toast.error('Failed to send broadcast');
    } finally {
      setSending(false);
    }
  };

  const getStats = () => {
    return {
      total: notifications.length,
      unread: unreadCount,
      low_stock: notifications.filter(n => n.type === 'low_stock').length,
      reorder: notifications.filter(n => n.type === 'reorder').length,
      system: notifications.filter(n => n.type === 'system').length,
      high_demand: notifications.filter(n => n.type === 'high_demand').length,
      purchase_order: notifications.filter(n => n.type === 'purchase_order').length,
      payment: notifications.filter(n => n.type === 'payment').length,
      feedback: notifications.filter(n => n.type === 'feedback').length,
      chat: notifications.filter(n => n.type === 'chat').length,
    };
  };

  const stats = getStats();

  const filtered = filter === 'all'
    ? notifications
    : filter === 'unread'
    ? notifications.filter(n => !n.is_read)
    : notifications.filter(n => n.type === filter);

  const fmt = d => new Date(d).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div style={s.page}>
      {/* Header */}
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>Notifications</h1>
          {unreadCount > 0 && <span style={s.unreadBadge}>{unreadCount} unread</span>}
        </div>
        <div style={s.headerActions}>
          {canBroadcast && (
            <button onClick={() => setShowBroadcastModal(true)} style={s.broadcastBtn}>
              broadcast
            </button>
          )}
          {canDeleteAll && notifications.length > 0 && (
            <button onClick={deleteAll} style={s.deleteAllBtn}>
              trash Delete All
            </button>
          )}
          {unreadCount > 0 && (
            <button onClick={markAllRead} style={s.markAllBtn}>check Mark All Read</button>
          )}
        </div>
      </div>

      {/* Stats Row */}
      <div style={s.statsRow}>
        {[
          ['Total', stats.total, '#3b82f6'],
          ['Unread', stats.unread, '#ef4444'],
          ['Low Stock', stats.low_stock, '#ef4444'],
          ['Reorder', stats.reorder, '#f59e0b'],
          ['Purchase Orders', stats.purchase_order, '#a78bfa'],
          ['Payments', stats.payment, '#10b981'],
          ['Feedback', stats.feedback, '#f59e0b'],
          ['Chat', stats.chat, '#a78bfa'],
          ['System', stats.system, '#10b981'],
        ].map(([l, v, c]) => (
          <div key={l} style={{ ...s.statCard, borderTop: `3px solid ${c}` }}>
            <div style={{ color: c, fontSize: 20, fontWeight: 700 }}>{v}</div>
            <div style={s.statLabel}>{l}</div>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div style={s.filterRow}>
        {[
          ['all', 'All'],
          ['unread', 'Unread'],
          ['low_stock', 'Low Stock'],
          ['reorder', 'Reorder'],
          ['purchase_order', 'Purchase Orders'],
          ['payment', 'Payments'],
          ['feedback', 'Feedback'],
          ['chat', 'Chat'],
          ['system', 'System'],
          ['high_demand', 'High Demand'],
          ['delay', 'Delays'],
        ].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setFilter(val)}
            style={{ ...s.filterBtn, ...(filter === val ? s.filterActive : {}) }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      {loading ? (
        <div style={s.loading}>Loading notifications...</div>
      ) : filtered.length === 0 ? (
        <div style={s.empty}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>bell</div>
          <div style={{ color: '#64748b' }}>No notifications found</div>
        </div>
      ) : (
        <div style={s.list}>
          {filtered.map(n => {
            const t = TYPE_COLORS[n.type] || TYPE_COLORS['system'];
            return (
              <div
                key={n.id}
                style={{
                  ...s.notifCard,
                  background: t.bg,
                  border: `1px solid ${t.border}`,
                  opacity: n.is_read ? 0.6 : 1
                }}
                onClick={() => !n.is_read && markRead(n.id)}
              >
                <div style={s.notifLeft}>
                  <div style={{ ...s.typeIcon, color: t.color }}>{t.icon}</div>
                  <div style={s.notifBody}>
                    <div style={s.notifTitle}>
                      {n.title}
                      {!n.is_read && <span style={s.newDot} />}
                    </div>
                    {n.message && <div style={s.notifMsg}>{n.message}</div>}
                    {n.product_name && (
                      <div style={s.notifProduct}>{n.product_name}</div>
                    )}
                    {n.purchase_id && (
                      <div style={s.notifProduct}>PO #{n.purchase_id}</div>
                    )}
                    {n.payment_id && (
                      <div style={s.notifProduct}>Payment #{n.payment_id}</div>
                    )}
                    <div style={s.notifTime}>{fmt(n.created_at)}</div>
                  </div>
                </div>
                <div style={s.notifRight}>
                  <span style={{ ...s.typeBadge, background: t.color + '22', color: t.color }}>
                    {n.type?.replace(/_/g, ' ')}
                  </span>
                  {!n.is_read && (
                    <button
                      onClick={e => { e.stopPropagation(); markRead(n.id); }}
                      style={s.readBtn}
                    >
                      Mark Read
                    </button>
                  )}
                  {n.is_read && <span style={s.readLabel}>check Read</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Broadcast Modal */}
      {showBroadcastModal && canBroadcast && (
        <div style={s.overlay} onClick={() => setShowBroadcastModal(false)}>
          <div style={s.modal} onClick={e => e.stopPropagation()}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>Send Broadcast</h3>
              <button onClick={() => setShowBroadcastModal(false)} style={s.closeBtn}>✕</button>
            </div>
            <div style={s.modalBody}>
              <div style={s.field}>
                <label style={s.label}>Title</label>
                <input
                  type="text"
                  placeholder="e.g., System Maintenance"
                  value={broadcastTitle}
                  onChange={e => setBroadcastTitle(e.target.value)}
                  style={s.input}
                />
              </div>
              <div style={s.field}>
                <label style={s.label}>Message</label>
                <textarea
                  placeholder="Enter your broadcast message..."
                  value={broadcastMsg}
                  onChange={e => setBroadcastMsg(e.target.value)}
                  rows={4}
                  style={s.textarea}
                />
              </div>
              <div style={s.modalFooter}>
                <button onClick={() => setShowBroadcastModal(false)} style={s.cancelBtn}>Cancel</button>
                <button onClick={sendBroadcast} disabled={sending} style={s.sendBtn}>
                  {sending ? 'Sending...' : 'Send Broadcast'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { fontFamily: 'Inter,sans-serif', padding: '24px', background: '#0f172a', minHeight: '100vh' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 16 },
  headerActions: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  h1: { fontSize: 22, fontWeight: 700, color: '#f1f5f9', margin: 0 },
  unreadBadge: { background: '#ef4444', color: '#fff', borderRadius: 10, padding: '2px 10px', fontSize: 12, fontWeight: 700, marginLeft: 12 },
  broadcastBtn: { padding: '9px 16px', borderRadius: 8, border: '1px solid #8b5cf6', background: 'rgba(139,92,246,0.1)', color: '#a78bfa', fontSize: 13, cursor: 'pointer' },
  deleteAllBtn: { padding: '9px 16px', borderRadius: 8, border: '1px solid #ef4444', background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: 13, cursor: 'pointer' },
  markAllBtn: { padding: '9px 16px', borderRadius: 8, border: '1px solid #334155', background: 'rgba(59,130,246,0.1)', color: '#60a5fa', fontSize: 13, cursor: 'pointer' },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(9,1fr)', gap: 10, marginBottom: 20 },
  statCard: { background: '#1e293b', borderRadius: 10, padding: 14, border: '1px solid #334155' },
  statLabel: { fontSize: 11, color: '#64748b', marginTop: 3 },
  filterRow: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 },
  filterBtn: { padding: '7px 14px', borderRadius: 20, border: '1px solid #334155', background: 'transparent', color: '#64748b', fontSize: 12, cursor: 'pointer', transition: 'all .15s' },
  filterActive: { background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)', color: '#60a5fa', fontWeight: 600 },
  loading: { color: '#64748b', textAlign: 'center', padding: 40 },
  empty: { textAlign: 'center', padding: 60, color: '#64748b' },
  list: { display: 'flex', flexDirection: 'column', gap: 10 },
  notifCard: { borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', cursor: 'pointer', transition: 'opacity .15s' },
  notifLeft: { display: 'flex', alignItems: 'flex-start', gap: 14, flex: 1 },
  typeIcon: { fontSize: 22, flexShrink: 0, marginTop: 2 },
  notifBody: { flex: 1 },
  notifTitle: { fontSize: 14, fontWeight: 600, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 },
  newDot: { width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block' },
  notifMsg: { fontSize: 13, color: '#94a3b8', marginBottom: 4, lineHeight: 1.5 },
  notifProduct: { fontSize: 12, color: '#60a5fa', marginBottom: 4 },
  notifTime: { fontSize: 11, color: '#475569' },
  notifRight: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0, marginLeft: 16 },
  typeBadge: { padding: '3px 10px', borderRadius: 10, fontSize: 11, fontWeight: 600 },
  readBtn: { padding: '5px 12px', borderRadius: 6, border: '1px solid #334155', background: 'transparent', color: '#94a3b8', fontSize: 11, cursor: 'pointer' },
  readLabel: { fontSize: 11, color: '#475569' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: '#1e293b', borderRadius: 16, border: '1px solid #334155', width: '100%', maxWidth: 500 },
  modalHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid #334155' },
  modalTitle: { fontSize: 17, fontWeight: 700, color: '#f1f5f9', margin: 0 },
  closeBtn: { background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 18 },
  modalBody: { padding: 24 },
  field: { display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 16 },
  label: { fontSize: 12, fontWeight: 500, color: '#94a3b8' },
  input: { padding: '9px 12px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 13, outline: 'none' },
  textarea: { padding: '9px 12px', borderRadius: 8, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', fontSize: 13, outline: 'none', fontFamily: 'inherit', resize: 'vertical' },
  modalFooter: { display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  cancelBtn: { padding: '9px 20px', borderRadius: 8, border: '1px solid #334155', background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontSize: 13 },
  sendBtn: { padding: '9px 20px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 },
};


