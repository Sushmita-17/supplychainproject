import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  ClipboardList,
  CreditCard,
  Info,
  Megaphone,
  Package,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { formatDateTime } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

const TYPE_META = {
  low_stock: { bg: '#fef2f1', border: '#f0b8b5', color: '#b42318', Icon: AlertTriangle },
  out_of_stock: { bg: '#fef2f1', border: '#f0b8b5', color: '#b42318', Icon: AlertTriangle },
  delay: { bg: '#fef2f1', border: '#f0b8b5', color: '#b42318', Icon: AlertTriangle },
  reorder: { bg: '#fff5e8', border: '#f2d3a7', color: '#b45309', Icon: Package },
  purchase_order: { bg: '#edf5fa', border: '#c4dced', color: '#0f5a8a', Icon: ClipboardList },
  payment: { bg: '#ecf7f5', border: '#bde0da', color: '#0f766e', Icon: CreditCard },
  high_demand: { bg: '#ecf7f5', border: '#bde0da', color: '#0f766e', Icon: TrendingUp },
  new_product: { bg: '#edf5fa', border: '#c4dced', color: '#0f5a8a', Icon: Package },
  system: { bg: '#f1f5f9', border: '#d8dee6', color: '#314152', Icon: Info },
};

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [unreadCount, setUnreadCount] = useState(0);
  const [showBroadcast, setShowBroadcast] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [sending, setSending] = useState(false);

  const role = (user?.role || '').toLowerCase();
  const canBroadcast = role === 'admin' || role === 'staff';
  const canDeleteAll = role === 'admin';

  const load = async () => {
    setLoading(true);
    try {
      const [notifsRes, countRes] = await Promise.allSettled([
        API.get('/notifications'),
        API.get('/notifications/unread-count'),
      ]);
      const items = notifsRes.status === 'fulfilled' ? (notifsRes.value.data.items || notifsRes.value.data || []) : [];
      setNotifications(Array.isArray(items) ? items : []);
      if (countRes.status === 'fulfilled') setUnreadCount(Number(countRes.value.data.count || 0));
      else setUnreadCount(items.filter((n) => !n.is_read).length);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    try {
      await API.put(`/notifications/${id}/read`);
      load();
    } catch {
      toast.error('Failed to update notification');
    }
  };

  const markAllRead = async () => {
    try {
      await API.put('/notifications/read-all');
      toast.success('All marked as read');
      load();
    } catch {
      toast.error('Failed to mark all read');
    }
  };

  const deleteAll = async () => {
    if (!window.confirm('Clear all notifications?')) return;
    try {
      await API.delete('/notifications/all');
      toast.success('Notifications cleared');
      load();
    } catch {
      toast.error('Could not clear notifications');
    }
  };

  const sendBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMsg.trim()) return toast.error('Title and message are required');
    setSending(true);
    try {
      await API.post('/notifications/broadcast', { title: broadcastTitle, message: broadcastMsg });
      toast.success('Broadcast sent');
      setShowBroadcast(false);
      setBroadcastTitle('');
      setBroadcastMsg('');
      load();
    } catch {
      toast.error('Could not send broadcast');
    } finally {
      setSending(false);
    }
  };

  const filtered = filter === 'all'
    ? notifications
    : filter === 'unread'
      ? notifications.filter((n) => !n.is_read)
      : notifications.filter((n) => n.type === filter);

  return (
    <div className="scm-page">
      <div className="scm-header">
        <div>
          <h1 className="scm-title">Notifications</h1>
          <p className="scm-subtitle">{unreadCount} unread alert{unreadCount === 1 ? '' : 's'} across your workspace</p>
        </div>
        <div style={s.actions}>
          {canBroadcast && (
            <button type="button" className="scm-btn-secondary" onClick={() => setShowBroadcast(true)}>
              <Megaphone size={13} /><span>Broadcast</span>
            </button>
          )}
          {unreadCount > 0 && (
            <button type="button" className="scm-btn-primary" onClick={markAllRead}>
              <CheckCheck size={13} /><span>Mark All Read</span>
            </button>
          )}
          {canDeleteAll && notifications.length > 0 && (
            <button type="button" style={s.dangerBtn} onClick={deleteAll}>
              <Trash2 size={13} /><span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      <div style={s.filters}>
        {[
          ['all', `All (${notifications.length})`],
          ['unread', `Unread (${unreadCount})`],
          ['low_stock', 'Low Stock'],
          ['purchase_order', 'Purchase Orders'],
          ['payment', 'Payments'],
          ['delay', 'Delays'],
          ['system', 'System'],
        ].map(([val, lbl]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilter(val)}
            style={{
              ...s.chip,
              background: filter === val ? '#edf5fa' : '#ffffff',
              borderColor: filter === val ? '#0f5a8a' : '#d8dee6',
              color: filter === val ? '#0f5a8a' : '#435364',
              fontWeight: filter === val ? 600 : 500,
            }}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="scm-panel">
        {loading ? (
          <div style={s.empty}>Loading notifications...</div>
        ) : filtered.length === 0 ? (
          <div style={s.empty}>
            <Bell size={26} color="#9aa7b5" style={{ marginBottom: 8 }} />
            <div>No notifications in this view.</div>
          </div>
        ) : (
          <div>
            {filtered.map((n) => {
              const meta = TYPE_META[n.type] || TYPE_META.system;
              const Icon = meta.Icon;
              return (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && markRead(n.id)}
                  style={{
                    ...s.row,
                    background: n.is_read ? '#ffffff' : '#fafcfe',
                    borderLeft: `3px solid ${n.is_read ? 'transparent' : meta.color}`,
                  }}
                >
                  <div style={{ ...s.iconBox, background: meta.bg, borderColor: meta.border }}>
                    <Icon size={15} color={meta.color} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 13, color: '#10202e' }}>{n.title}</strong>
                      <span style={{ ...s.typeTag, background: meta.bg, color: meta.color }}>{(n.type || 'system').replace(/_/g, ' ')}</span>
                    </div>
                    {n.message && <p style={{ fontSize: 12.5, color: '#435364', marginTop: 3 }}>{n.message}</p>}
                    <div style={{ fontSize: 11, color: '#667788', marginTop: 4 }}>
                      {formatDateTime(n.created_at)}
                      {n.product_name && ` · ${n.product_name}`}
                      {n.purchase_id && ` · PO-${String(n.purchase_id).padStart(4, '0')}`}
                    </div>
                  </div>
                  <div style={{ flexShrink: 0 }}>
                    {n.is_read ? (
                      <span style={{ fontSize: 11, color: '#667788', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Check size={12} /> Read
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="scm-btn-secondary"
                        style={{ padding: '5px 10px', fontSize: 11 }}
                        onClick={(e) => { e.stopPropagation(); markRead(n.id); }}
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showBroadcast && (
        <div style={s.overlay} onClick={() => setShowBroadcast(false)}>
          <div style={s.modal} onClick={(e) => e.stopPropagation()}>
            <div style={s.mh}>
              <h3 style={s.mt}>Send Team Broadcast</h3>
              <button type="button" onClick={() => setShowBroadcast(false)} style={s.cb}><X size={16} /></button>
            </div>
            <form onSubmit={sendBroadcast} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={s.label}>Title</label>
                <input className="scm-input" required value={broadcastTitle} onChange={(e) => setBroadcastTitle(e.target.value)} placeholder="e.g. Birgunj dispatch delayed today" />
              </div>
              <div>
                <label style={s.label}>Message</label>
                <textarea className="scm-input" rows={4} required value={broadcastMsg} onChange={(e) => setBroadcastMsg(e.target.value)} placeholder="Write announcement for users..." />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="scm-btn-secondary" onClick={() => setShowBroadcast(false)}>Cancel</button>
                <button type="submit" className="scm-btn-primary" disabled={sending}>{sending ? 'Sending...' : 'Send Broadcast'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  actions: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  dangerBtn: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 3, border: '1px solid #f0b8b5', background: '#fef2f1', color: '#b42318', fontSize: 12, fontWeight: 600 },
  filters: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 },
  chip: { padding: '6px 12px', borderRadius: 3, border: '1px solid #d8dee6', fontSize: 12 },
  empty: { padding: '48px 20px', textAlign: 'center', color: '#667788', fontSize: 13, display: 'flex', flexDirection: 'column', alignItems: 'center' },
  row: { display: 'flex', alignItems: 'flex-start', gap: 12, padding: '14px 16px', borderBottom: '1px solid #edf0f4', cursor: 'pointer' },
  iconBox: { width: 32, height: 32, borderRadius: 4, border: '1px solid transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 },
  typeTag: { fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 2, textTransform: 'uppercase' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(16,32,46,0.48)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 },
  modal: { background: '#ffffff', border: '1px solid #c4cdd6', borderRadius: 4, width: '100%', maxWidth: 460 },
  mh: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #e9edf2' },
  mt: { fontSize: 15, fontWeight: 700, color: '#10202e', margin: 0 },
  cb: { background: 'transparent', border: 'none', color: '#667788', display: 'flex', padding: 4 },
  label: { display: 'block', fontSize: 12, fontWeight: 600, color: '#2c3d4e', marginBottom: 5 },
};
