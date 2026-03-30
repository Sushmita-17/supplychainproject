import axios from 'axios';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:5000/api';

const roleColors = {
  admin: { bg: '#fee2e2', color: '#dc2626', label: 'Admin' },
  staff: { bg: '#dbeafe', color: '#2563eb', label: 'Staff' },
  supplier: { bg: '#fef3c7', color: '#d97706', label: 'Supplier' },
  customer: { bg: '#d1fae5', color: '#059669', label: 'Customer' },
};

const quickReplies = [
  '📦 Check inventory', '⚠️ Low stock alert',
  '💰 Sales summary', '💹 Finance report',
  '🏭 Suppliers list', '📋 Pending orders',
  '🚚 Shipments', '👥 Customers',
];

export default function Chat() {
  const { user } = useAuth();
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const [activeTab, setActiveTab] = useState('bot');
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [botMessages, setBotMessages] = useState([
    {
      id: 1, from: 'bot',
      text: `👋 Hello ${user?.username || 'there'}! I'm your SCM Assistant.\n\nI can help you with inventory, sales, finance, suppliers and more.\n\nWhat would you like to know?`,
      time: new Date()
    }
  ]);
  const [botInput, setBotInput] = useState('');
  const [botLoading, setBotLoading] = useState(false);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const messagesEndRef = useRef(null);
  const botEndRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    fetchUsers();
    fetchUnread();
    pollRef.current = setInterval(() => {
      fetchUnread();
      if (selectedUser) fetchMessages(selectedUser.id);
    }, 3000);
    return () => clearInterval(pollRef.current);
  }, [selectedUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    botEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [botMessages]);

  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${API}/chat/users`, { headers });
      const allUsers = res.data.users || [];
      setUsers(allUsers);

      // Auto-select admin if current user is NOT admin
      // Auto-select first other user if current user IS admin
      if (!selectedUser && allUsers.length > 0) {
        if (user?.role !== 'admin') {
          // Non-admin users → auto select admin
          const admin = allUsers.find(u => u.role === 'admin');
          if (admin) {
            setSelectedUser(admin);
            fetchMessages(admin.id);
          }
        } else {
          // Admin → show user list, select first one
          setSelectedUser(allUsers[0]);
          fetchMessages(allUsers[0].id);
        }
      }
    } catch (e) {}
  };

  const fetchUnread = async () => {
    try {
      const res = await axios.get(`${API}/chat/unread`, { headers });
      setUnreadTotal(res.data.count || 0);
    } catch (e) {}
  };

  const fetchMessages = async (userId) => {
    try {
      const res = await axios.get(`${API}/chat/history/${userId}`, { headers });
      setMessages(res.data.messages || []);
    } catch (e) {}
  };

  const selectUser = (u) => {
    setSelectedUser(u);
    fetchMessages(u.id);
  };

  const sendMessage = async () => {
    if (!input.trim() || !selectedUser) return;
    const text = input.trim();
    setInput('');
    try {
      await axios.post(`${API}/chat/send`, {
        receiver_id: selectedUser.id,
        message: text
      }, { headers });
      fetchMessages(selectedUser.id);
    } catch (e) { toast.error('Failed to send message'); }
  };

  const sendBotMessage = async (text) => {
    const msg = text || botInput.trim();
    if (!msg) return;
    setBotInput('');
    setBotMessages(prev => [...prev, { id: Date.now(), from: 'user', text: msg, time: new Date() }]);
    setBotLoading(true);
    try {
      const res = await axios.post(`${API}/chat/bot`, { message: msg }, { headers });
      setBotMessages(prev => [...prev, {
        id: Date.now() + 1, from: 'bot',
        text: res.data.reply, time: new Date()
      }]);
    } catch (e) {
      setBotMessages(prev => [...prev, {
        id: Date.now() + 1, from: 'bot',
        text: '❌ Sorry, I could not process that. Please try again.',
        time: new Date()
      }]);
    }
    setBotLoading(false);
  };

  const formatTime = (t) => {
    const d = new Date(t);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getAvatar = (name, role) => {
    const rc = roleColors[role] || roleColors.staff;
    return (
      <div style={{
        width: '38px', height: '38px', borderRadius: '50%',
        background: rc.bg, color: rc.color,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontWeight: 700, fontSize: '15px', flexShrink: 0
      }}>
        {(name || 'U')[0].toUpperCase()}
      </div>
    );
  };

  return (
    <div style={{ padding: '24px', height: 'calc(100vh - 80px)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ marginBottom: '16px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1e293b', margin: 0 }}>
          💬 Chat
        </h1>
        <p style={{ color: '#64748b', marginTop: '4px', fontSize: '14px' }}>
          AI Assistant & Direct Messages
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        {[
          { id: 'bot', label: '🤖 AI Assistant' },
          { id: 'direct', label: `💬 Direct Messages${unreadTotal > 0 ? ` (${unreadTotal})` : ''}` },
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '8px 20px', borderRadius: '8px', border: 'none',
              cursor: 'pointer', fontWeight: 600, fontSize: '14px',
              background: activeTab === tab.id
                ? 'linear-gradient(135deg, #6366f1, #8b5cf6)'
                : '#f1f5f9',
              color: activeTab === tab.id ? '#fff' : '#64748b',
              transition: 'all 0.2s'
            }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── AI BOT TAB ── */}
      {activeTab === 'bot' && (
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column',
          background: '#fff', borderRadius: '12px',
          border: '1px solid #e2e8f0', overflow: 'hidden'
        }}>
          {/* Bot Header */}
          <div style={{
            padding: '14px 20px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', gap: '12px'
          }}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '20px'
            }}>🤖</div>
            <div>
              <div style={{ fontWeight: 700, color: '#fff', fontSize: '15px' }}>SCM AI Assistant</div>
              <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.8)' }}>
                <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#4ade80', marginRight: '5px' }} />
                Always Online
              </div>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {botMessages.map(msg => (
              <div key={msg.id} style={{
                display: 'flex', justifyContent: msg.from === 'user' ? 'flex-end' : 'flex-start',
                gap: '10px', alignItems: 'flex-end'
              }}>
                {msg.from === 'bot' && (
                  <div style={{
                    width: '32px', height: '32px', borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '16px', flexShrink: 0
                  }}>🤖</div>
                )}
                <div style={{
                  maxWidth: '70%', padding: '10px 14px', borderRadius: '12px',
                  background: msg.from === 'user'
                    ? 'linear-gradient(135deg, #6366f1, #8b5cf6)'
                    : '#f8fafc',
                  color: msg.from === 'user' ? '#fff' : '#1e293b',
                  fontSize: '14px', lineHeight: '1.6',
                  border: msg.from === 'bot' ? '1px solid #e2e8f0' : 'none',
                  borderBottomRightRadius: msg.from === 'user' ? '4px' : '12px',
                  borderBottomLeftRadius: msg.from === 'bot' ? '4px' : '12px',
                  whiteSpace: 'pre-line'
                }}>
                  {msg.text}
                  <div style={{ fontSize: '11px', marginTop: '4px', textAlign: 'right', opacity: 0.7 }}>
                    {formatTime(msg.time)}
                  </div>
                </div>
              </div>
            ))}
            {botLoading && (
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '50%',
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px'
                }}>🤖</div>
                <div style={{
                  padding: '10px 14px', background: '#f8fafc',
                  borderRadius: '12px', border: '1px solid #e2e8f0',
                  display: 'flex', gap: '4px', alignItems: 'center'
                }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{
                      width: '8px', height: '8px', borderRadius: '50%',
                      background: '#6366f1',
                      animation: `bounce 1s infinite ${i * 0.2}s`
                    }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={botEndRef} />
          </div>

          {/* Quick Replies */}
          <div style={{
            padding: '8px 16px', borderTop: '1px solid #f1f5f9',
            display: 'flex', gap: '8px', overflowX: 'auto',
            scrollbarWidth: 'none'
          }}>
            {quickReplies.map((q, i) => (
              <button key={i} onClick={() => sendBotMessage(q)}
                style={{
                  padding: '6px 12px', borderRadius: '99px', border: '1px solid #e2e8f0',
                  background: '#f8fafc', cursor: 'pointer', fontSize: '12px',
                  color: '#6366f1', fontWeight: 500, whiteSpace: 'nowrap',
                  flexShrink: 0
                }}>
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <div style={{
            padding: '12px 16px', borderTop: '1px solid #e2e8f0',
            display: 'flex', gap: '10px', alignItems: 'center'
          }}>
            <input
              value={botInput}
              onChange={e => setBotInput(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && sendBotMessage()}
              placeholder="Ask me about inventory, sales, finance..."
              style={{
                flex: 1, padding: '10px 14px',
                border: '1px solid #e2e8f0', borderRadius: '99px',
                fontSize: '14px', outline: 'none', background: '#f8fafc'
              }}
            />
            <button onClick={() => sendBotMessage()}
              disabled={botLoading || !botInput.trim()}
              style={{
                width: '42px', height: '42px', borderRadius: '50%',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '18px', opacity: botLoading || !botInput.trim() ? 0.5 : 1
              }}>
              ➤
            </button>
          </div>
        </div>
      )}

      {/* ── DIRECT MESSAGES TAB ── */}
      {activeTab === 'direct' && (
        <div style={{
          flex: 1, display: 'flex', gap: '0',
          background: '#fff', borderRadius: '12px',
          border: '1px solid #e2e8f0', overflow: 'hidden'
        }}>

          {/* User List — only show for admin */}
          {user?.role === 'admin' && (
            <div style={{
              width: '260px', flexShrink: 0,
              borderRight: '1px solid #e2e8f0',
              display: 'flex', flexDirection: 'column'
            }}>
              <div style={{
                padding: '14px 16px', borderBottom: '1px solid #e2e8f0',
                fontWeight: 600, color: '#1e293b', fontSize: '14px'
              }}>
                👥 All Users ({users.length})
              </div>
              <div style={{ overflowY: 'auto', flex: 1 }}>
                {users.map(u => {
                  const rc = roleColors[u.role] || roleColors.staff;
                  const isSelected = selectedUser?.id === u.id;
                  return (
                    <div key={u.id} onClick={() => selectUser(u)}
                      style={{
                        padding: '12px 16px', cursor: 'pointer',
                        background: isSelected ? '#f1f5f9' : 'transparent',
                        borderBottom: '1px solid #f8fafc',
                        display: 'flex', alignItems: 'center', gap: '10px',
                        transition: 'background 0.15s'
                      }}>
                      <div style={{ position: 'relative' }}>
                        {getAvatar(u.full_name || u.username, u.role)}
                        {u.unread > 0 && (
                          <div style={{
                            position: 'absolute', top: '-4px', right: '-4px',
                            width: '18px', height: '18px', borderRadius: '50%',
                            background: '#ef4444', color: '#fff',
                            fontSize: '10px', fontWeight: 700,
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}>
                            {u.unread}
                          </div>
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '13px', color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {u.full_name || u.username}
                        </div>
                        <span style={{
                          padding: '1px 6px', borderRadius: '99px',
                          background: rc.bg, color: rc.color,
                          fontSize: '10px', fontWeight: 600
                        }}>
                          {rc.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Chat Area */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {!selectedUser ? (
              <div style={{
                flex: 1, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center', color: '#94a3b8'
              }}>
                <div style={{ fontSize: '60px', marginBottom: '16px' }}>💬</div>
                <div style={{ fontSize: '18px', fontWeight: 600, color: '#64748b' }}>
                  Connecting...
                </div>
                <div style={{ fontSize: '14px', marginTop: '8px' }}>
                  Please wait while we load your messages
                </div>
              </div>
            ) : (
              <>
                {/* Chat Header */}
                <div style={{
                  padding: '14px 20px',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex', alignItems: 'center', gap: '12px',
                  background: '#f8fafc'
                }}>
                  {getAvatar(selectedUser.full_name || selectedUser.username, selectedUser.role)}
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '15px', color: '#1e293b' }}>
                      {selectedUser.full_name || selectedUser.username}
                    </div>
                    <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'capitalize' }}>
                      {selectedUser.role} • {selectedUser.role === 'admin' ? '👑 System Admin' : '🟢 Online'}
                    </div>
                  </div>

                  {/* Back button for non-admin */}
                  {user?.role !== 'admin' && (
                    <div style={{ marginLeft: 'auto', fontSize: '12px', color: '#94a3b8' }}>
                      📩 Direct message with Admin
                    </div>
                  )}
                </div>

                {/* Messages */}
                <div style={{
                  flex: 1, overflowY: 'auto', padding: '16px',
                  display: 'flex', flexDirection: 'column', gap: '10px'
                }}>
                  {messages.length === 0 && (
                    <div style={{ textAlign: 'center', color: '#94a3b8', marginTop: '40px' }}>
                      <div style={{ fontSize: '36px', marginBottom: '8px' }}>👋</div>
                      <div style={{ fontWeight: 600, fontSize: '15px', color: '#64748b' }}>
                        No messages yet
                      </div>
                      <div style={{ fontSize: '13px', marginTop: '6px' }}>
                        Send a message to {selectedUser.full_name || selectedUser.username}!
                      </div>
                    </div>
                  )}
                  {messages.map((msg, i) => {
                    const isMe = msg.sender_id === user?.id;
                    return (
                      <div key={i} style={{
                        display: 'flex',
                        justifyContent: isMe ? 'flex-end' : 'flex-start',
                        gap: '8px', alignItems: 'flex-end'
                      }}>
                        {!isMe && getAvatar(msg.sender_fullname || msg.sender_name, msg.sender_role)}
                        <div style={{
                          maxWidth: '65%', padding: '10px 14px',
                          borderRadius: '12px',
                          background: isMe ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : '#f1f5f9',
                          color: isMe ? '#fff' : '#1e293b',
                          fontSize: '14px', lineHeight: '1.5',
                          borderBottomRightRadius: isMe ? '4px' : '12px',
                          borderBottomLeftRadius: isMe ? '12px' : '4px',
                        }}>
                          {!isMe && (
                            <div style={{ fontSize: '11px', fontWeight: 600, marginBottom: '4px', opacity: 0.7 }}>
                              {msg.sender_fullname || msg.sender_name}
                            </div>
                          )}
                          {msg.message}
                          <div style={{ fontSize: '11px', marginTop: '4px', textAlign: 'right', opacity: 0.7 }}>
                            {formatTime(msg.created_at)}
                            {isMe && <span style={{ marginLeft: '4px' }}>{msg.is_read ? ' ✓✓' : ' ✓'}</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div style={{
                  padding: '12px 16px', borderTop: '1px solid #e2e8f0',
                  display: 'flex', gap: '10px', alignItems: 'center'
                }}>
                  <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && sendMessage()}
                    placeholder={`Message ${selectedUser.full_name || selectedUser.username}...`}
                    style={{
                      flex: 1, padding: '10px 14px',
                      border: '1px solid #e2e8f0', borderRadius: '99px',
                      fontSize: '14px', outline: 'none', background: '#f8fafc'
                    }}
                  />
                  <button onClick={sendMessage} disabled={!input.trim()}
                    style={{
                      width: '42px', height: '42px', borderRadius: '50%',
                      background: input.trim()
                        ? 'linear-gradient(135deg, #6366f1, #8b5cf6)'
                        : '#e2e8f0',
                      border: 'none', cursor: input.trim() ? 'pointer' : 'default',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '18px', color: input.trim() ? '#fff' : '#94a3b8'
                    }}>
                    ➤
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
      `}</style>
    </div>
  );
}