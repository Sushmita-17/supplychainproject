import axios from 'axios';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:5000/api';

export default function Feedback() {
  const { user } = useAuth();
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const [activeTab, setActiveTab] = useState('submit');
  const [feedbacks, setFeedbacks] = useState([]);
  const [myFeedbacks, setMyFeedbacks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ category: 'suggestion', message: '' });

  useEffect(() => {
    if (activeTab === 'all' && user?.role === 'admin') fetchAllFeedbacks();
    if (activeTab === 'mine') fetchMyFeedbacks();
  }, [activeTab]);

  const fetchAllFeedbacks = async () => {
    try {
      const res = await axios.get(`${API}/feedback/`, { headers });
      setFeedbacks(res.data.feedbacks || []);
    } catch (e) { toast.error('Failed to load feedbacks'); }
  };

  const fetchMyFeedbacks = async () => {
    try {
      const res = await axios.get(`${API}/feedback/my`, { headers });
      setMyFeedbacks(res.data.feedbacks || []);
    } catch (e) { toast.error('Failed to load your feedbacks'); }
  };

  const submitFeedback = async () => {
    if (!form.message.trim()) { toast.error('Please write a message!'); return; }
    setLoading(true);
    try {
      await axios.post(`${API}/feedback/submit`, form, { headers });
      toast.success('✅ Feedback submitted! Thank you!');
      setForm({ category: 'suggestion', message: '' });
      fetchMyFeedbacks();
      setActiveTab('mine');
    } catch (e) { toast.error('Failed to submit feedback'); }
    setLoading(false);
  };

  const updateStatus = async (id, status) => {
    try {
      await axios.put(`${API}/feedback/update/${id}`, { status }, { headers });
      toast.success('Status updated!');
      fetchAllFeedbacks();
    } catch (e) { toast.error('Failed to update'); }
  };

  const deleteFeedback = async (id) => {
    if (!window.confirm('Delete this feedback?')) return;
    try {
      await axios.delete(`${API}/feedback/delete/${id}`, { headers });
      toast.success('Deleted!');
      fetchAllFeedbacks();
    } catch (e) { toast.error('Failed to delete'); }
  };

  const categoryColors = {
    bug: { bg: '#fee2e2', color: '#dc2626', icon: '🐛' },
    suggestion: { bg: '#dbeafe', color: '#2563eb', icon: '💡' },
    complaint: { bg: '#fef3c7', color: '#d97706', icon: '😤' },
    praise: { bg: '#d1fae5', color: '#059669', icon: '🌟' },
    other: { bg: '#f3f4f6', color: '#6b7280', icon: '📝' },
  };

  const statusColors = {
    pending: { bg: '#fef3c7', color: '#d97706' },
    reviewed: { bg: '#dbeafe', color: '#2563eb' },
    resolved: { bg: '#d1fae5', color: '#059669' },
  };

  const tabs = [
    { id: 'submit', label: '✍️ Submit Feedback' },
    { id: 'mine', label: '📋 My Feedbacks' },
    ...(user?.role === 'admin' ? [{ id: 'all', label: '👑 All Feedbacks' }] : []),
  ];

  return (
    <div style={{ padding: '24px', maxWidth: '900px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1e293b', margin: 0 }}>
          💬 Feedback
        </h1>
        <p style={{ color: '#64748b', marginTop: '4px' }}>
          Share your thoughts, suggestions or report issues
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '2px solid #e2e8f0', paddingBottom: '0' }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '10px 20px', border: 'none', cursor: 'pointer',
              background: 'transparent', fontWeight: 600, fontSize: '14px',
              color: activeTab === tab.id ? '#6366f1' : '#94a3b8',
              borderBottom: activeTab === tab.id ? '2px solid #6366f1' : '2px solid transparent',
              marginBottom: '-2px', transition: 'all 0.2s'
            }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Submit Tab */}
      {activeTab === 'submit' && (
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1e293b', marginBottom: '20px' }}>
            ✍️ Write Your Feedback
          </h3>

          {/* Category */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '13px', fontWeight: 500, color: '#374151', display: 'block', marginBottom: '10px' }}>
              📂 Category
            </label>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {Object.entries(categoryColors).map(([cat, style]) => (
                <button key={cat} onClick={() => setForm({ ...form, category: cat })}
                  style={{
                    padding: '8px 16px', borderRadius: '99px', cursor: 'pointer',
                    border: form.category === cat ? `2px solid ${style.color}` : '2px solid #e2e8f0',
                    background: form.category === cat ? style.bg : '#f8fafc',
                    color: form.category === cat ? style.color : '#64748b',
                    fontWeight: 600, fontSize: '13px', textTransform: 'capitalize'
                  }}>
                  {style.icon} {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Message */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '13px', fontWeight: 500, color: '#374151', display: 'block', marginBottom: '8px' }}>
              💬 Your Message
            </label>
            <textarea
              placeholder="Describe your feedback in detail..."
              value={form.message}
              onChange={e => setForm({ ...form, message: e.target.value })}
              rows={6}
              style={{
                width: '100%', padding: '12px',
                border: '1px solid #e2e8f0', borderRadius: '8px',
                fontSize: '14px', outline: 'none', resize: 'vertical',
                fontFamily: 'inherit', boxSizing: 'border-box',
                color: '#1e293b', lineHeight: '1.6'
              }}
            />
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px', textAlign: 'right' }}>
              {form.message.length} characters
            </div>
          </div>

          {/* Tips */}
          <div style={{
            padding: '12px 16px', background: '#f0fdf4',
            borderRadius: '8px', marginBottom: '20px',
            border: '1px solid #bbf7d0'
          }}>
            <div style={{ fontSize: '13px', color: '#166534', fontWeight: 500 }}>
              💡 Tips for good feedback:
            </div>
            <ul style={{ margin: '6px 0 0 16px', padding: 0, fontSize: '13px', color: '#166534' }}>
              <li>Be specific and clear</li>
              <li>Include steps to reproduce (for bugs)</li>
              <li>Suggest improvements if possible</li>
            </ul>
          </div>

          <button onClick={submitFeedback} disabled={loading}
            style={{
              padding: '12px 32px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              color: '#fff', border: 'none', borderRadius: '8px',
              cursor: 'pointer', fontWeight: 600, fontSize: '15px'
            }}>
            {loading ? '⏳ Submitting...' : '🚀 Submit Feedback'}
          </button>
        </div>
      )}

      {/* My Feedbacks Tab */}
      {activeTab === 'mine' && (
        <div>
          {myFeedbacks.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '60px',
              background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0'
            }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>📭</div>
              <div style={{ fontSize: '16px', fontWeight: 600, color: '#64748b' }}>No feedbacks yet</div>
              <div style={{ fontSize: '14px', color: '#94a3b8', marginTop: '4px' }}>
                Submit your first feedback above!
              </div>
              <button onClick={() => setActiveTab('submit')}
                style={{
                  marginTop: '16px', padding: '10px 24px',
                  background: '#6366f1', color: '#fff',
                  border: 'none', borderRadius: '8px',
                  cursor: 'pointer', fontWeight: 600
                }}>
                ✍️ Write Feedback
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {myFeedbacks.map(fb => {
                const cat = categoryColors[fb.category] || categoryColors.other;
                const st = statusColors[fb.status] || statusColors.pending;
                return (
                  <div key={fb.id} style={{
                    background: '#fff', borderRadius: '12px',
                    border: '1px solid #e2e8f0', padding: '16px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <span style={{
                        padding: '4px 12px', borderRadius: '99px',
                        background: cat.bg, color: cat.color,
                        fontSize: '12px', fontWeight: 600, textTransform: 'capitalize'
                      }}>
                        {cat.icon} {fb.category}
                      </span>
                      <span style={{
                        padding: '4px 12px', borderRadius: '99px',
                        background: st.bg, color: st.color,
                        fontSize: '12px', fontWeight: 600, textTransform: 'capitalize'
                      }}>
                        {fb.status}
                      </span>
                    </div>
                    <p style={{ margin: '0 0 10px', fontSize: '14px', color: '#374151', lineHeight: '1.6' }}>
                      {fb.message}
                    </p>
                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                      📅 {new Date(fb.created_at).toLocaleDateString('en-US', {
                        year: 'numeric', month: 'short', day: 'numeric',
                        hour: '2-digit', minute: '2-digit'
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* All Feedbacks Tab - Admin Only */}
      {activeTab === 'all' && user?.role === 'admin' && (
        <div>
          <div style={{ marginBottom: '16px', fontSize: '14px', color: '#64748b' }}>
            📊 Total: {feedbacks.length} feedbacks
          </div>
          {feedbacks.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '60px',
              background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0'
            }}>
              <div style={{ fontSize: '48px' }}>📭</div>
              <div style={{ fontSize: '16px', color: '#64748b', marginTop: '12px' }}>No feedbacks received yet</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {feedbacks.map(fb => {
                const cat = categoryColors[fb.category] || categoryColors.other;
                const st = statusColors[fb.status] || statusColors.pending;
                return (
                  <div key={fb.id} style={{
                    background: '#fff', borderRadius: '12px',
                    border: '1px solid #e2e8f0', padding: '16px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap' }}>
                          <span style={{
                            padding: '3px 10px', borderRadius: '99px',
                            background: cat.bg, color: cat.color,
                            fontSize: '12px', fontWeight: 600, textTransform: 'capitalize'
                          }}>
                            {cat.icon} {fb.category}
                          </span>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
                            👤 {fb.full_name || fb.username}
                          </span>
                          <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                            📅 {new Date(fb.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p style={{ margin: '0 0 12px', fontSize: '14px', color: '#374151', lineHeight: '1.6' }}>
                          {fb.message}
                        </p>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <span style={{ fontSize: '13px', color: '#64748b' }}>Status:</span>
                          <select value={fb.status}
                            onChange={e => updateStatus(fb.id, e.target.value)}
                            style={{
                              padding: '4px 10px', border: `1px solid ${st.color}`,
                              borderRadius: '6px', fontSize: '13px',
                              background: st.bg, color: st.color,
                              fontWeight: 600, cursor: 'pointer', outline: 'none'
                            }}>
                            <option value="pending">⏳ Pending</option>
                            <option value="reviewed">👀 Reviewed</option>
                            <option value="resolved">✅ Resolved</option>
                          </select>
                        </div>
                      </div>
                      <button onClick={() => deleteFeedback(fb.id)}
                        style={{
                          padding: '6px 12px', background: '#fee2e2',
                          color: '#dc2626', border: 'none', borderRadius: '6px',
                          cursor: 'pointer', fontWeight: 600, fontSize: '13px',
                          marginLeft: '12px'
                        }}>
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}