import axios from 'axios';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:5000/api';

export default function Settings() {
  const { user } = useAuth();
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);

  const [profile, setProfile] = useState({
    username: '', full_name: '', email: '', phone: '', role: ''
  });

  const [passwords, setPasswords] = useState({
    current_password: '', new_password: '', confirm_password: ''
  });

  const [settings, setSettings] = useState({
    theme: 'light', language: 'english',
    notifications_enabled: true, email_alerts: true,
    low_stock_alerts: true, currency: 'NPR',
    timezone: 'Asia/Kathmandu'
  });

  useEffect(() => { fetchSettings(); }, []);

  const fetchSettings = async () => {
    try {
      const res = await axios.get(`${API}/settings/`, { headers });
      if (res.data.profile) setProfile(res.data.profile);
      if (res.data.settings) setSettings(res.data.settings);
    } catch (e) {
      toast.error('Failed to load settings');
    }
  };

  const saveProfile = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/settings/profile`, {
        full_name: profile.full_name,
        email: profile.email,
        phone: profile.phone
      }, { headers });
      toast.success('Profile updated successfully!');
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to update profile');
    }
    setLoading(false);
  };

  const changePassword = async () => {
    if (passwords.new_password !== passwords.confirm_password) {
      toast.error('New passwords do not match!');
      return;
    }
    if (passwords.new_password.length < 6) {
      toast.error('Password must be at least 6 characters!');
      return;
    }
    setLoading(true);
    try {
      await axios.put(`${API}/settings/change-password`, {
        current_password: passwords.current_password,
        new_password: passwords.new_password
      }, { headers });
      toast.success('Password changed successfully!');
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to change password');
    }
    setLoading(false);
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/settings/update`, settings, { headers });
      toast.success('Settings saved successfully!');
    } catch (e) {
      toast.error('Failed to save settings');
    }
    setLoading(false);
  };

  const tabs = [
    { id: 'profile', label: '👤 Profile', },
    { id: 'password', label: '🔒 Password', },
    { id: 'system', label: '⚙️ System', },
    { id: 'about', label: 'ℹ️ About', },
  ];

  return (
    <div style={{ padding: '24px', maxWidth: '900px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1e293b', margin: 0 }}>
          ⚙️ Settings
        </h1>
        <p style={{ color: '#64748b', marginTop: '4px' }}>
          Manage your profile, password and system preferences
        </p>
      </div>

      <div style={{ display: 'flex', gap: '24px' }}>
        {/* Sidebar */}
        <div style={{
          width: '200px', flexShrink: 0,
          background: '#fff', borderRadius: '12px',
          border: '1px solid #e2e8f0', padding: '8px',
          height: 'fit-content'
        }}>
          {/* Avatar */}
          <div style={{ textAlign: 'center', padding: '16px 8px', borderBottom: '1px solid #f1f5f9', marginBottom: '8px' }}>
            <div style={{
              width: '60px', height: '60px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 8px', fontSize: '24px', color: '#fff', fontWeight: 700
            }}>
              {(profile.full_name || profile.username || 'U')[0].toUpperCase()}
            </div>
            <div style={{ fontWeight: 600, fontSize: '13px', color: '#1e293b' }}>
              {profile.full_name || profile.username}
            </div>
            <div style={{
              display: 'inline-block', marginTop: '4px',
              padding: '2px 8px', borderRadius: '99px',
              background: profile.role === 'admin' ? '#fee2e2' : '#dbeafe',
              color: profile.role === 'admin' ? '#dc2626' : '#2563eb',
              fontSize: '11px', fontWeight: 600, textTransform: 'capitalize'
            }}>
              {profile.role}
            </div>
          </div>

          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              style={{
                width: '100%', textAlign: 'left', padding: '10px 12px',
                borderRadius: '8px', border: 'none', cursor: 'pointer',
                background: activeTab === tab.id ? '#f1f5f9' : 'transparent',
                color: activeTab === tab.id ? '#6366f1' : '#64748b',
                fontWeight: activeTab === tab.id ? 600 : 400,
                fontSize: '13px', marginBottom: '2px',
                transition: 'all 0.2s'
              }}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1 }}>

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1e293b', marginBottom: '20px' }}>
                👤 Profile Information
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {[
                  { label: 'Username', key: 'username', disabled: true, icon: '👤' },
                  { label: 'Role', key: 'role', disabled: true, icon: '🎭' },
                  { label: 'Full Name', key: 'full_name', disabled: false, icon: '📝' },
                  { label: 'Email', key: 'email', disabled: false, icon: '📧' },
                  { label: 'Phone', key: 'phone', disabled: false, icon: '📱' },
                ].map(field => (
                  <div key={field.key} style={{ gridColumn: field.key === 'phone' ? 'span 2' : 'span 1' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                      {field.icon} {field.label}
                    </label>
                    <input
                      value={profile[field.key] || ''}
                      disabled={field.disabled}
                      onChange={e => setProfile({ ...profile, [field.key]: e.target.value })}
                      style={{
                        width: '100%', padding: '10px 12px',
                        border: '1px solid #e2e8f0', borderRadius: '8px',
                        fontSize: '14px', outline: 'none',
                        background: field.disabled ? '#f8fafc' : '#fff',
                        color: field.disabled ? '#94a3b8' : '#1e293b',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                ))}
              </div>
              <button onClick={saveProfile} disabled={loading}
                style={{
                  marginTop: '20px', padding: '10px 24px',
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  color: '#fff', border: 'none', borderRadius: '8px',
                  cursor: 'pointer', fontWeight: 600, fontSize: '14px'
                }}>
                {loading ? '⏳ Saving...' : '💾 Save Profile'}
              </button>
            </div>
          )}

          {/* Password Tab */}
          {activeTab === 'password' && (
            <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1e293b', marginBottom: '20px' }}>
                🔒 Change Password
              </h2>
              <div style={{ maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {[
                  { label: 'Current Password', key: 'current_password', placeholder: 'Enter current password' },
                  { label: 'New Password', key: 'new_password', placeholder: 'Enter new password' },
                  { label: 'Confirm New Password', key: 'confirm_password', placeholder: 'Confirm new password' },
                ].map(field => (
                  <div key={field.key}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
                      🔑 {field.label}
                    </label>
                    <input
                      type="password"
                      placeholder={field.placeholder}
                      value={passwords[field.key]}
                      onChange={e => setPasswords({ ...passwords, [field.key]: e.target.value })}
                      style={{
                        width: '100%', padding: '10px 12px',
                        border: '1px solid #e2e8f0', borderRadius: '8px',
                        fontSize: '14px', outline: 'none', boxSizing: 'border-box'
                      }}
                    />
                  </div>
                ))}
                {/* Password strength */}
                {passwords.new_password && (
                  <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#f8fafc', fontSize: '13px' }}>
                    Password strength:&nbsp;
                    <span style={{
                      fontWeight: 600,
                      color: passwords.new_password.length < 6 ? '#ef4444'
                        : passwords.new_password.length < 10 ? '#f59e0b' : '#10b981'
                    }}>
                      {passwords.new_password.length < 6 ? '❌ Weak'
                        : passwords.new_password.length < 10 ? '⚠️ Medium' : '✅ Strong'}
                    </span>
                  </div>
                )}
                <button onClick={changePassword} disabled={loading}
                  style={{
                    padding: '10px 24px',
                    background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                    color: '#fff', border: 'none', borderRadius: '8px',
                    cursor: 'pointer', fontWeight: 600, fontSize: '14px'
                  }}>
                  {loading ? '⏳ Changing...' : '🔒 Change Password'}
                </button>
              </div>
            </div>
          )}

          {/* System Tab */}
          {activeTab === 'system' && (
            <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1e293b', marginBottom: '20px' }}>
                ⚙️ System Preferences
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                {/* Theme */}
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 500, color: '#374151', display: 'block', marginBottom: '8px' }}>
                    🎨 Theme
                  </label>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    {['light', 'dark'].map(t => (
                      <button key={t} onClick={() => setSettings({ ...settings, theme: t })}
                        style={{
                          padding: '8px 20px', borderRadius: '8px', cursor: 'pointer',
                          border: settings.theme === t ? '2px solid #6366f1' : '2px solid #e2e8f0',
                          background: settings.theme === t ? '#ede9fe' : '#f8fafc',
                          color: settings.theme === t ? '#6366f1' : '#64748b',
                          fontWeight: 600, fontSize: '13px', textTransform: 'capitalize'
                        }}>
                        {t === 'light' ? '☀️ Light' : '🌙 Dark'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Currency */}
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 500, color: '#374151', display: 'block', marginBottom: '8px' }}>
                    💰 Currency
                  </label>
                  <select value={settings.currency}
                    onChange={e => setSettings({ ...settings, currency: e.target.value })}
                    style={{
                      padding: '10px 12px', border: '1px solid #e2e8f0',
                      borderRadius: '8px', fontSize: '14px', outline: 'none',
                      background: '#fff', width: '200px'
                    }}>
                    <option value="NPR">🇳🇵 NPR - Nepali Rupee</option>
                    <option value="USD">🇺🇸 USD - US Dollar</option>
                    <option value="INR">🇮🇳 INR - Indian Rupee</option>
                    <option value="EUR">🇪🇺 EUR - Euro</option>
                  </select>
                </div>

                {/* Language */}
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 500, color: '#374151', display: 'block', marginBottom: '8px' }}>
                    🌐 Language
                  </label>
                  <select value={settings.language}
                    onChange={e => setSettings({ ...settings, language: e.target.value })}
                    style={{
                      padding: '10px 12px', border: '1px solid #e2e8f0',
                      borderRadius: '8px', fontSize: '14px', outline: 'none',
                      background: '#fff', width: '200px'
                    }}>
                    <option value="english">🇬🇧 English</option>
                    <option value="nepali">🇳🇵 Nepali</option>
                  </select>
                </div>

                {/* Toggles */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {[
                    { key: 'notifications_enabled', label: '🔔 Enable Notifications', desc: 'Receive in-app notifications' },
                    { key: 'email_alerts', label: '📧 Email Alerts', desc: 'Get alerts via email' },
                    { key: 'low_stock_alerts', label: '⚠️ Low Stock Alerts', desc: 'Alert when items need reorder' },
                  ].map(item => (
                    <div key={item.key} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '12px 16px', background: '#f8fafc', borderRadius: '10px',
                      border: '1px solid #e2e8f0'
                    }}>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: '14px', color: '#1e293b' }}>{item.label}</div>
                        <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>{item.desc}</div>
                      </div>
                      <div onClick={() => setSettings({ ...settings, [item.key]: !settings[item.key] })}
                        style={{
                          width: '44px', height: '24px', borderRadius: '99px', cursor: 'pointer',
                          background: settings[item.key] ? '#6366f1' : '#cbd5e1',
                          position: 'relative', transition: 'background 0.2s'
                        }}>
                        <div style={{
                          position: 'absolute', top: '3px',
                          left: settings[item.key] ? '22px' : '3px',
                          width: '18px', height: '18px', borderRadius: '50%',
                          background: '#fff', transition: 'left 0.2s',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                        }} />
                      </div>
                    </div>
                  ))}
                </div>

                <button onClick={saveSettings} disabled={loading}
                  style={{
                    padding: '10px 24px', width: 'fit-content',
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    color: '#fff', border: 'none', borderRadius: '8px',
                    cursor: 'pointer', fontWeight: 600, fontSize: '14px'
                  }}>
                  {loading ? '⏳ Saving...' : '💾 Save Settings'}
                </button>
              </div>
            </div>
          )}

          {/* About Tab */}
          {activeTab === 'about' && (
            <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1e293b', marginBottom: '20px' }}>
                ℹ️ About This System
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {[
                  { label: '📦 System', value: 'Supply Chain Optimization System' },
                  { label: '🎓 Student', value: 'Sushmita Adhikari' },
                  { label: '🆔 Student ID', value: '23056375' },
                  { label: '🏫 University', value: 'London Metropolitan University' },
                  { label: '💻 Version', value: 'v1.0.0' },
                  { label: '🛠️ Tech Stack', value: 'React + Flask + MySQL' },
                  { label: '📅 Year', value: '2025' },
                ].map(item => (
                  <div key={item.label} style={{
                    display: 'flex', gap: '16px', alignItems: 'center',
                    padding: '12px 16px', background: '#f8fafc',
                    borderRadius: '8px', border: '1px solid #e2e8f0'
                  }}>
                    <span style={{ fontWeight: 500, color: '#374151', minWidth: '160px', fontSize: '14px' }}>
                      {item.label}
                    </span>
                    <span style={{ color: '#6366f1', fontWeight: 600, fontSize: '14px' }}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}