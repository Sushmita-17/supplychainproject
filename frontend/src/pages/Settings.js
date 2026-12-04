import axios from 'axios';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:5000/api';

const roleColors = {
  admin: { bg: '#fee2e2', color: '#dc2626' },
  staff: { bg: '#dbeafe', color: '#2563eb' },
  supplier: { bg: '#fef3c7', color: '#d97706' },
  customer: { bg: '#d1fae5', color: '#059669' },
};

export default function Settings() {
  const { user } = useAuth();
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  // Pull real user data from AuthContext
  const userName  = user?.username || user?.full_name || 'User';
  const userEmail = user?.email || '';
  const userRole  = user?.role || 'staff';
  const initial   = userName[0]?.toUpperCase();
  const rc        = roleColors[userRole] || roleColors.staff;

  const [activeTab, setActiveTab] = useState('profile');
  const [loading,   setLoading]   = useState(false);

  const [profile, setProfile] = useState({
    username: userName, full_name: '', email: userEmail, phone: '', role: userRole,
  });

  const [passwords, setPasswords] = useState({
    current_password: '', new_password: '', confirm_password: '',
  });

  const [settings, setSettings] = useState({
    theme: 'dark', language: 'english',
    notifications_enabled: true, email_alerts: true, low_stock_alerts: true,
    currency: 'NPR', timezone: 'Asia/Kathmandu',
    date_format: 'DD/MM/YYYY', compact_view: false,
  });

  useEffect(() => {
    axios.get(`${API}/settings/`, { headers })
      .then(r => {
        if (r.data.profile)  setProfile(p  => ({ ...p,  ...r.data.profile  }));
        if (r.data.settings) setSettings(s => ({ ...s,  ...r.data.settings }));
      }).catch(() => {
        const t = localStorage.getItem('theme');
        if (t) setSettings(s => ({ ...s, theme: t }));
      });
  }, []);

  const saveProfile = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/settings/profile`,
        { full_name: profile.full_name, email: profile.email, phone: profile.phone },
        { headers });
      toast.success('Profile updated!');
    } catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
    setLoading(false);
  };

  const changePassword = async () => {
    if (passwords.new_password !== passwords.confirm_password)
      return toast.error('Passwords do not match!');
    if (passwords.new_password.length < 6)
      return toast.error('Minimum 6 characters!');
    setLoading(true);
    try {
      await axios.put(`${API}/settings/change-password`,
        { current_password: passwords.current_password, new_password: passwords.new_password },
        { headers });
      toast.success('Password changed!');
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
    setLoading(false);
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/settings/update`, settings, { headers });
      localStorage.setItem('theme', settings.theme);
      toast.success('Settings saved!');
    } catch (e) { toast.error('Failed to save'); }
    setLoading(false);
  };

  const tabs = [
    { id: 'profile',       label: 'Profile',       icon: 'user' },
    { id: 'password',      label: 'Password',      icon: 'lock' },
    { id: 'preferences',   label: 'Preferences',   icon: 'settings' },
    { id: 'notifications', label: 'Notifications', icon: 'bell' },
    { id: 'about',         label: 'About',         icon: 'info' },
  ];

  return (
    <div style={s.page}>

      {/* Page title */}
      <div style={s.pageHeader}>
        <div>
          <h1 style={s.pageTitle}>Settings</h1>
          <p style={s.pageSubtitle}>Manage your account and system preferences</p>
        </div>
      </div>

      <div style={s.layout}>

        {/* ── Sidebar ── */}
        <aside style={s.sidebar}>
          {/* Avatar */}
          <div style={s.avatarSection}>
            <div style={s.avatar}>{initial}</div>
            <div style={s.avatarName}>{userName}</div>
            <span style={{ ...s.roleBadge, background: rc.bg, color: rc.color }}>
              {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
            </span>
            {userEmail && <div style={s.avatarEmail}>{userEmail}</div>}
          </div>

          {/* Tabs */}
          <nav style={s.tabList}>
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                style={{
                  ...s.tabBtn,
                  background:  activeTab === t.id ? 'rgba(99,102,241,0.15)' : 'transparent',
                  color:       activeTab === t.id ? '#818cf8' : '#94a3b8',
                  borderLeft:  activeTab === t.id ? '3px solid #6366f1' : '3px solid transparent',
                  fontWeight:  activeTab === t.id ? 600 : 400,
                }}
              >
                <span style={{ fontSize: 16 }}>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* ── Content Panel ── */}
        <main style={s.panel}>

          {/* PROFILE */}
          {activeTab === 'profile' && (
            <Section title="Profile Information">
              <div style={s.grid2}>
                <Field label="Username">
                  <input value={profile.username} disabled style={s.inputDisabled}/>
                </Field>
                <Field label="Role">
                  <input value={profile.role} disabled style={s.inputDisabled}/>
                </Field>
                <Field label="Full Name">
                  <input
                    value={profile.full_name}
                    onChange={e => setProfile({ ...profile, full_name: e.target.value })}
                    placeholder="Your full name"
                    style={s.input}
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    value={profile.email}
                    onChange={e => setProfile({ ...profile, email: e.target.value })}
                    placeholder="your@email.com"
                    style={s.input}
                  />
                </Field>
                <Field label="Phone" span>
                  <input
                    value={profile.phone}
                    onChange={e => setProfile({ ...profile, phone: e.target.value })}
                    placeholder="+977 98XXXXXXXX"
                    style={s.input}
                  />
                </Field>
              </div>
              <SaveBtn onClick={saveProfile} loading={loading} label="Save Profile"/>
            </Section>
          )}

          {/* PASSWORD */}
          {activeTab === 'password' && (
            <Section title="Change Password">
              <div style={{ maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  { label: 'Current Password', key: 'current_password' },
                  { label: 'New Password',     key: 'new_password'     },
                  { label: 'Confirm Password', key: 'confirm_password' },
                ].map(({ label, key }) => (
                  <Field key={key} label={label}>
                    <input
                      type="password"
                      value={passwords[key]}
                      onChange={e => setPasswords({ ...passwords, [key]: e.target.value })}
                      placeholder={label}
                      style={s.input}
                    />
                  </Field>
                ))}
                {passwords.new_password && (
                  <div style={{
                    ...s.strengthBar,
                    background: passwords.new_password.length < 6 ? '#fecaca' : passwords.new_password.length < 10 ? '#fef3c7' : '#d1fae5',
                    color:      passwords.new_password.length < 6 ? '#dc2626' : passwords.new_password.length < 10 ? '#d97706' : '#059669',
                  }}>
                    Strength: {passwords.new_password.length < 6 ? 'Weak' : passwords.new_password.length < 10 ? 'Medium' : 'Strong'}
                  </div>
                )}
                <SaveBtn onClick={changePassword} loading={loading} label="Update Password" danger/>
              </div>
            </Section>
          )}

          {/* PREFERENCES */}
          {activeTab === 'preferences' && (
            <Section title="System Preferences">
              <div style={s.prefGrid}>
                <PrefCard label="Theme">
                  <ToggleRow
                    options={[{ label: 'Light', val: 'light' }, { label: 'Dark', val: 'dark' }]}
                    value={settings.theme}
                    onChange={v => setSettings({ ...settings, theme: v })}
                  />
                </PrefCard>
                <PrefCard label="View">
                  <ToggleRow
                    options={[{ label: 'Comfortable', val: false }, { label: 'Compact', val: true }]}
                    value={settings.compact_view}
                    onChange={v => setSettings({ ...settings, compact_view: v })}
                  />
                </PrefCard>
                {[/* eslint-disable indent */
                  { label: 'Currency', key: 'currency', opts: [['NPR','NPR'],['USD','USD'],['INR','INR'],['EUR','EUR'],['GBP','GBP']] },
                  { label: 'Language', key: 'language', opts: [['english','English'],['nepali','Nepali']] },
                  { label: 'Date Format', key: 'date_format', opts: [['DD/MM/YYYY','DD/MM/YYYY'],['MM/DD/YYYY','MM/DD/YYYY'],['YYYY-MM-DD','YYYY-MM-DD']] },
                  { label: 'Timezone', key: 'timezone', opts: [['Asia/Kathmandu','Kathmandu'],['Asia/Kolkata','Kolkata'],['Europe/London','London'],['America/New_York','New York']] },
                ].map(({ label, key, opts }) => (
                  <PrefCard key={key} label={label}>
                    <select value={settings[key]} onChange={e => setSettings({ ...settings, [key]: e.target.value })} style={s.select}>
                      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </PrefCard>
                ))}
              </div>
              <SaveBtn onClick={saveSettings} loading={loading} label="Save Preferences"/>
            </Section>
          )}

          {/* NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <Section title="Notification Settings">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
                {[
                  { key: 'notifications_enabled', icon: 'bell', label: 'In-app Notifications', desc: 'Receive alerts inside the app' },
                  { key: 'email_alerts',           icon: 'chart', label: 'Email Alerts',         desc: 'Get critical alerts via email' },
                  { key: 'low_stock_alerts',       icon: 'warning', label: 'Low Stock Alerts',     desc: 'Alert when products run low' },
                ].map(({ key, icon, label, desc }) => (
                  <div key={key} style={s.notifRow}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: 22 }}>{icon}</span>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#f1f5f9' }}>{label}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{desc}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => setSettings({ ...settings, [key]: !settings[key] })}
                      style={{ ...s.toggle, background: settings[key] ? '#10b981' : '#475569' }}
                    >
                      {settings[key] ? 'ON' : 'OFF'}
                    </button>
                  </div>
                ))}
              </div>
              <SaveBtn onClick={saveSettings} loading={loading} label="Save Notifications"/>
            </Section>
          )}

          {/* ABOUT */}
          {activeTab === 'about' && (
            <Section title="About System">
              <div style={s.aboutCard}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '20px 24px', borderBottom: '1px solid #334155' }}>
                  <span style={{ fontSize: 48 }}>chain</span>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#f1f5f9' }}>Supply Chain Optimization System</div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Version 2.0.0 · Build 2025.04</div>
                  </div>
                </div>
                <div style={{ padding: '8px 24px' }}>
                  {[
                    ['Student Name',  'Sushmita Adhikari'],
                    ['Student ID',    '23056375 / Np01cp4s240024'],
                    ['University',    'London Metropolitan University'],
                    ['Supervisor',    'Mahotsav Bhattrai'],
                    ['Tech Stack',   'React.js + Flask + MySQL'],
                    ['License',       'Educational Project'],
                    ['Year',          '2025'],
                  ].map(([l, v]) => (
                    <div key={l} style={s.aboutRow}>
                      <span style={{ color: '#64748b', fontSize: 13 }}>{l}</span>
                      <span style={{ color: '#f1f5f9', fontSize: 13, fontWeight: 600 }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Section>
          )}

        </main>
      </div>
    </div>
  );
}

// ── Small reusable components ──────────────────────────────────
const Section = ({ title, children }) => (
  <div>
    <h2 style={{ fontSize: 17, fontWeight: 600, color: '#f1f5f9', margin: '0 0 20px', paddingBottom: 12, borderBottom: '1px solid #334155' }}>
      {title}
    </h2>
    {children}
  </div>
);

const Field = ({ label, children, span }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, ...(span ? { gridColumn: 'span 2' } : {}) }}>
    <label style={{ fontSize: 12, fontWeight: 500, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</label>
    {children}
  </div>
);

const PrefCard = ({ label, children }) => (
  <div style={{ background: '#0f172a', borderRadius: 10, padding: 16, border: '1px solid #334155' }}>
    <div style={{ fontSize: 13, fontWeight: 500, color: '#94a3b8', marginBottom: 10 }}>{label}</div>
    {children}
  </div>
);

const ToggleRow = ({ options, value, onChange }) => (
  <div style={{ display: 'flex', gap: 8 }}>
    {options.map(({ label, val }) => (
      <button key={String(val)} onClick={() => onChange(val)} style={{
        flex: 1, padding: '8px 0', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500,
        background: value === val ? '#6366f1' : '#1e293b',
        color:      value === val ? '#fff'    : '#64748b',
      }}>{label}</button>
    ))}
  </div>
);

const SaveBtn = ({ onClick, loading, label, danger }) => (
  <button onClick={onClick} disabled={loading} style={{
    padding: '10px 24px', border: 'none', borderRadius: 10, cursor: 'pointer',
    fontWeight: 600, fontSize: 14, color: '#fff', marginTop: 8,
    background: danger ? 'linear-gradient(135deg,#ef4444,#dc2626)' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
  }}>
    {loading ? 'Saving...' : `Save ${label}`}
  </button>
);

// ── Styles ─────────────────────────────────────────────────────
const s = {
  page:        { minHeight: '100vh', background: '#0f172a', padding: 24, fontFamily: 'Inter,sans-serif' },
  pageHeader:  { marginBottom: 24 },
  pageTitle:   { fontSize: 26, fontWeight: 700, color: '#f1f5f9', margin: '0 0 4px' },
  pageSubtitle:{ fontSize: 14, color: '#64748b', margin: 0 },
  layout:      { display: 'flex', gap: 24, alignItems: 'flex-start' },

  sidebar:     { width: 240, flexShrink: 0, background: '#1e293b', borderRadius: 14, border: '1px solid #334155', overflow: 'hidden' },
  avatarSection:{ textAlign: 'center', padding: '24px 16px 16px', borderBottom: '1px solid #334155' },
  avatar:      { width: 72, height: 72, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700, color: '#fff', margin: '0 auto 12px' },
  avatarName:  { fontSize: 15, fontWeight: 600, color: '#f1f5f9', marginBottom: 6 },
  roleBadge:   { display: 'inline-block', padding: '3px 12px', borderRadius: 99, fontSize: 11, fontWeight: 600 },
  avatarEmail: { fontSize: 11, color: '#64748b', marginTop: 6, wordBreak: 'break-all' },
  tabList:     { padding: '8px 0' },
  tabBtn:      { display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '11px 20px', border: 'none', cursor: 'pointer', fontSize: 14, textAlign: 'left', transition: 'all 0.15s' },

  panel:       { flex: 1, background: '#1e293b', borderRadius: 14, border: '1px solid #334155', padding: 28 },
  grid2:       { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 },
  input:       { padding: '10px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 14, color: '#f1f5f9', outline: 'none', width: '100%', boxSizing: 'border-box' },
  inputDisabled:{ padding: '10px 12px', background: '#0f172a', border: '1px solid #1e293b', borderRadius: 8, fontSize: 14, color: '#475569', outline: 'none', width: '100%', boxSizing: 'border-box' },
  strengthBar: { padding: '10px 14px', borderRadius: 8, fontSize: 13, fontWeight: 500, textAlign: 'center' },

  prefGrid:    { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 16, marginBottom: 24 },
  select:      { width: '100%', padding: '10px 12px', background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 13, color: '#f1f5f9', outline: 'none' },

  notifRow:    { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: '#0f172a', borderRadius: 10, border: '1px solid #334155' },
  toggle:      { padding: '6px 16px', borderRadius: 99, border: 'none', cursor: 'pointer', color: '#fff', fontWeight: 600, fontSize: 12 },

  aboutCard:   { background: '#0f172a', borderRadius: 12, border: '1px solid #334155', overflow: 'hidden' },
  aboutRow:    { display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #1e293b' },
};