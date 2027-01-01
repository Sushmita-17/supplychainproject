import { Bell, Building2, Info, Lock, Plus, SlidersHorizontal, Trash2, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BRAND } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

const TABS = [
  { id: 'profile', label: 'Profile', Icon: User },
  { id: 'organization', label: 'Organization & Branches', Icon: Building2 },
  { id: 'password', label: 'Security & Password', Icon: Lock },
  { id: 'preferences', label: 'Regional & Preferences', Icon: SlidersHorizontal },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'about', label: 'Platform Info', Icon: Info },
];

export default function Settings() {
  const { user } = useAuth();
  const userName = user?.full_name || user?.username || 'User';
  const userEmail = user?.email || '';
  const userRole = (user?.role || 'staff').toLowerCase();
  const initial = userName[0]?.toUpperCase() || 'U';
  const visibleTabs = userRole === 'admin'
    ? TABS
    : TABS.filter((tab) => tab.id !== 'organization');

  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);

  const [profile, setProfile] = useState({
    username: user?.username || '',
    full_name: user?.full_name || '',
    email: userEmail,
    phone: '',
    role: userRole,
  });

  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  const [settings, setSettings] = useState({
    theme: 'light',
    language: 'english',
    notifications_enabled: true,
    email_alerts: true,
    low_stock_alerts: true,
    currency: 'NPR',
    timezone: 'Asia/Kathmandu',
    date_format: 'DD/MM/YYYY',
    compact_view: false,
  });

  const [organization, setOrganization] = useState({
    name: '',
    pan_number: '',
    vat_number: '',
    address: '',
    city: '',
    province: '',
    phone: '',
    email: '',
    fiscal_year_start: 'Baishakh',
    onboarding_completed: false,
  });
  const [branches, setBranches] = useState([]);
  const [branchForm, setBranchForm] = useState({
    name: '',
    code: '',
    branch_type: 'godown',
    address: '',
    city: '',
    province: '',
    phone: '',
    is_primary: false,
  });

  useEffect(() => {
    API.get('/settings/')
      .then((r) => {
        if (r.data.profile) setProfile((p) => ({ ...p, ...r.data.profile }));
        if (r.data.settings) setSettings((s) => ({ ...s, ...r.data.settings }));
      })
      .catch(() => {});
    if (userRole === 'admin') {
      API.get('/settings/organization')
        .then((r) => setOrganization((current) => ({ ...current, ...(r.data.organization || {}) })))
        .catch(() => {});
      API.get('/settings/branches')
        .then((r) => setBranches(r.data.branches || []))
        .catch(() => {});
    }
  }, [userRole]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.put('/settings/profile', {
        full_name: profile.full_name,
        email: profile.email,
        phone: profile.phone,
      });
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not update profile');
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm_password) return toast.error('Passwords do not match');
    if (passwords.new_password.length < 8) return toast.error('Minimum 8 characters required');
    setLoading(true);
    try {
      await API.put('/settings/change-password', {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      toast.success('Password updated');
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not change password');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      await API.put('/settings/update', settings);
      toast.success('Preferences saved');
    } catch {
      toast.error('Could not save preferences');
    } finally {
      setLoading(false);
    }
  };

  const saveOrganization = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      await API.put('/settings/organization', {
        ...organization,
        onboarding_completed: true,
      });
      setOrganization((current) => ({ ...current, onboarding_completed: true }));
      toast.success('Organization details saved');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save organization');
    } finally {
      setLoading(false);
    }
  };

  const addBranch = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await API.post('/settings/branches', branchForm);
      toast.success(response.data.message || 'Branch added');
      setBranchForm({
        name: '',
        code: '',
        branch_type: 'godown',
        address: '',
        city: '',
        province: '',
        phone: '',
        is_primary: false,
      });
      const refreshed = await API.get('/settings/branches');
      setBranches(refreshed.data.branches || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not add branch');
    } finally {
      setLoading(false);
    }
  };

  const deleteBranch = async (branch) => {
    if (!window.confirm(`Delete branch ${branch.name}?`)) return;
    try {
      await API.delete(`/settings/branches/${branch.id}`);
      setBranches((current) => current.filter((item) => item.id !== branch.id));
      toast.success('Branch deleted');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete branch');
    }
  };

  return (
    <div className="scm-page">
      <div className="scm-header">
        <div>
          <h1 className="scm-title">Settings</h1>
          <p className="scm-subtitle">Manage your account, password, and regional defaults ({BRAND.region})</p>
        </div>
      </div>

      <div style={s.layout}>
        <aside className="scm-panel" style={s.sidebar}>
          <div style={s.profileBox}>
            <div style={s.avatar}>{initial}</div>
            <div style={s.avatarName}>{userName}</div>
            <span style={s.roleBadge}>{userRole === 'admin' ? 'Owner / Admin' : userRole}</span>
            {userEmail && <div style={s.avatarEmail}>{userEmail}</div>}
          </div>
          <div style={{ padding: '6px 0' }}>
            {visibleTabs.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  style={{
                    ...s.tabBtn,
                    background: active ? '#edf5fa' : 'transparent',
                    color: active ? '#0f5a8a' : '#435364',
                    borderLeft: `3px solid ${active ? '#0f5a8a' : 'transparent'}`,
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="scm-panel" style={s.panel}>
          {activeTab === 'profile' && (
            <form onSubmit={saveProfile}>
              <h2 style={s.sectionTitle}>Profile Details</h2>
              <div style={s.grid2}>
                <div style={s.field}>
                  <label style={s.label}>Username</label>
                  <input className="scm-input" value={profile.username || ''} disabled style={{ background: '#f3f5f7', color: '#667788' }} />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Role</label>
                  <input className="scm-input" value={profile.role || userRole} disabled style={{ background: '#f3f5f7', color: '#667788', textTransform: 'capitalize' }} />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Full Name</label>
                  <input className="scm-input" value={profile.full_name || ''} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} placeholder="Your full name" />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Email</label>
                  <input className="scm-input" type="email" value={profile.email || ''} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Phone Number</label>
                  <input className="scm-input" value={profile.phone || ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="+977 98..." />
                </div>
              </div>
              <button type="submit" className="scm-btn-primary" disabled={loading}>
                {loading ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}

          {activeTab === 'organization' && userRole === 'admin' && (
            <div>
              <h2 style={s.sectionTitle}>Organization Details</h2>
              <form onSubmit={saveOrganization}>
                <div style={s.grid2}>
                  <div style={s.field}>
                    <label style={s.label}>Organization Name</label>
                    <input className="scm-input" value={organization.name || ''} onChange={(event) => setOrganization({ ...organization, name: event.target.value })} required />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>PAN Number</label>
                    <input className="scm-input" value={organization.pan_number || ''} onChange={(event) => setOrganization({ ...organization, pan_number: event.target.value })} placeholder="PAN" />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>VAT Number</label>
                    <input className="scm-input" value={organization.vat_number || ''} onChange={(event) => setOrganization({ ...organization, vat_number: event.target.value })} placeholder="VAT" />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>Fiscal Year Start</label>
                    <select className="scm-input" value={organization.fiscal_year_start || 'Baishakh'} onChange={(event) => setOrganization({ ...organization, fiscal_year_start: event.target.value })}>
                      <option value="Baishakh">Baishakh</option>
                      <option value="January">January</option>
                      <option value="April">April</option>
                      <option value="July">July</option>
                    </select>
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>Address</label>
                    <input className="scm-input" value={organization.address || ''} onChange={(event) => setOrganization({ ...organization, address: event.target.value })} />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>City</label>
                    <input className="scm-input" value={organization.city || ''} onChange={(event) => setOrganization({ ...organization, city: event.target.value })} />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>Province</label>
                    <input className="scm-input" value={organization.province || ''} onChange={(event) => setOrganization({ ...organization, province: event.target.value })} />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>Organization Phone</label>
                    <input className="scm-input" value={organization.phone || ''} onChange={(event) => setOrganization({ ...organization, phone: event.target.value })} />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>Organization Email</label>
                    <input className="scm-input" type="email" value={organization.email || ''} onChange={(event) => setOrganization({ ...organization, email: event.target.value })} />
                  </div>
                </div>
                <button type="submit" className="scm-btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save Organization'}
                </button>
              </form>

              <h2 style={{ ...s.sectionTitle, marginTop: 24 }}>Branches / Godowns</h2>
              <div style={s.branchGrid}>
                {branches.map((branch) => (
                  <div key={branch.id} style={s.branchCard}>
                    <div>
                      <strong style={{ fontSize: 13, color: '#10202e' }}>{branch.name}</strong>
                      <div style={{ fontSize: 11, color: '#667788', marginTop: 3 }}>
                        {branch.code} · {branch.branch_type} · {branch.city || 'No city'}
                      </div>
                    </div>
                    <button type="button" onClick={() => deleteBranch(branch)} style={s.iconButton} disabled={branch.is_primary} title={branch.is_primary ? 'Primary branch cannot be deleted' : 'Delete branch'}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={addBranch} style={{ marginTop: 14 }}>
                <div style={s.grid2}>
                  <div style={s.field}>
                    <label style={s.label}>Branch Name</label>
                    <input className="scm-input" value={branchForm.name} onChange={(event) => setBranchForm({ ...branchForm, name: event.target.value })} required />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>Branch Code</label>
                    <input className="scm-input" value={branchForm.code} onChange={(event) => setBranchForm({ ...branchForm, code: event.target.value.toUpperCase() })} required />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>Type</label>
                    <select className="scm-input" value={branchForm.branch_type} onChange={(event) => setBranchForm({ ...branchForm, branch_type: event.target.value })}>
                      <option value="godown">Godown</option>
                      <option value="head_office">Head Office</option>
                      <option value="branch">Branch</option>
                      <option value="depot">Depot</option>
                    </select>
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>City</label>
                    <input className="scm-input" value={branchForm.city} onChange={(event) => setBranchForm({ ...branchForm, city: event.target.value })} />
                  </div>
                  <div style={s.field}>
                    <label style={s.label}>Province</label>
                    <input className="scm-input" value={branchForm.province} onChange={(event) => setBranchForm({ ...branchForm, province: event.target.value })} />
                  </div>
                  <label style={{ ...s.field, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <input type="checkbox" checked={branchForm.is_primary} onChange={(event) => setBranchForm({ ...branchForm, is_primary: event.target.checked })} />
                    <span style={s.label}>Set as primary</span>
                  </label>
                </div>
                <button type="submit" className="scm-btn-primary" disabled={loading}>
                  <Plus size={14} style={{ marginRight: 6 }} /> Add Branch
                </button>
              </form>
            </div>
          )}

          {activeTab === 'password' && (
            <form onSubmit={changePassword} style={{ maxWidth: 440 }}>
              <h2 style={s.sectionTitle}>Change Password</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 18 }}>
                <div style={s.field}>
                  <label style={s.label}>Current Password</label>
                  <input className="scm-input" type="password" required value={passwords.current_password} onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} />
                </div>
                <div style={s.field}>
                  <label style={s.label}>New Password</label>
                  <input className="scm-input" type="password" required value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Confirm New Password</label>
                  <input className="scm-input" type="password" required value={passwords.confirm_password} onChange={(e) => setPasswords({ ...passwords, confirm_password: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="scm-btn-primary" disabled={loading}>
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          {activeTab === 'preferences' && (
            <div>
              <h2 style={s.sectionTitle}>Regional &amp; Display Preferences</h2>
              <div style={s.grid2}>
                <div style={s.field}>
                  <label style={s.label}>Currency</label>
                  <select className="scm-input" value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value })}>
                    <option value="NPR">NPR — Nepalese Rupee</option>
                    <option value="USD">USD — US Dollar</option>
                    <option value="INR">INR — Indian Rupee</option>
                  </select>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Timezone</label>
                  <select className="scm-input" value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}>
                    <option value="Asia/Kathmandu">Asia/Kathmandu (NPT +5:45)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Date Format</label>
                  <select className="scm-input" value={settings.date_format} onChange={(e) => setSettings({ ...settings, date_format: e.target.value })}>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Language</label>
                  <select className="scm-input" value={settings.language} onChange={(e) => setSettings({ ...settings, language: e.target.value })}>
                    <option value="english">English</option>
                    <option value="nepali">Nepali (Preview)</option>
                  </select>
                </div>
              </div>
              <button type="button" className="scm-btn-primary" onClick={saveSettings} disabled={loading}>
                {loading ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div>
              <h2 style={s.sectionTitle}>Alert Preferences</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
                {[
                  ['notifications_enabled', 'In-App Notifications', 'Show operational alerts in the notification bell'],
                  ['low_stock_alerts', 'Low Stock Alerts', 'Notify when inventory reaches reorder thresholds'],
                  ['email_alerts', 'Email Alerts', 'Receive important PO and security updates by email'],
                ].map(([key, title, desc]) => {
                  const on = Boolean(settings[key]);
                  return (
                    <div key={key} style={s.toggleRow}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#10202e' }}>{title}</div>
                        <div style={{ fontSize: 12, color: '#667788' }}>{desc}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSettings({ ...settings, [key]: !on })}
                        style={{
                          ...s.toggleBtn,
                          background: on ? '#0f766e' : '#cbd5df',
                          color: on ? '#ffffff' : '#314152',
                        }}
                      >
                        {on ? 'Enabled' : 'Disabled'}
                      </button>
                    </div>
                  );
                })}
              </div>
              <button type="button" className="scm-btn-primary" onClick={saveSettings} disabled={loading}>
                {loading ? 'Saving...' : 'Save Alerts'}
              </button>
            </div>
          )}

          {activeTab === 'about' && (
            <div>
              <h2 style={s.sectionTitle}>Platform Information</h2>
              <div style={s.aboutTable}>
                {[
                  ['Platform', `${BRAND.name} — ${BRAND.tagline}`],
                  ['Region Focus', BRAND.region],
                  ['Default Currency', BRAND.currencyCode],
                  ['Timezone', BRAND.timezone],
                  ['Your Access Tier', userRole === 'admin' ? 'Owner / Administrator (Full Access)' : 'Operations Staff (Limited Access)'],
                ].map(([k, v]) => (
                  <div key={k} style={s.aboutRow}>
                    <span style={{ color: '#667788', fontSize: 12.5 }}>{k}</span>
                    <strong style={{ color: '#10202e', fontSize: 12.5 }}>{v}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const s = {
  layout: { display: 'grid', gridTemplateColumns: 'minmax(210px, 240px) 1fr', gap: 16, alignItems: 'start' },
  sidebar: { overflow: 'hidden' },
  profileBox: { padding: '20px 16px', textAlign: 'center', borderBottom: '1px solid #e9edf2', background: '#f8fafb' },
  avatar: { width: 52, height: 52, borderRadius: 4, background: '#10202e', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, margin: '0 auto 10px' },
  avatarName: { fontSize: 14, fontWeight: 700, color: '#10202e' },
  roleBadge: { display: 'inline-block', marginTop: 4, padding: '2px 8px', borderRadius: 2, background: '#edf5fa', color: '#0f5a8a', fontSize: 10, fontWeight: 700, textTransform: 'uppercase' },
  avatarEmail: { fontSize: 11, color: '#667788', marginTop: 6, wordBreak: 'break-all' },
  tabBtn: { display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '10px 16px', border: 'none', fontSize: 13, textAlign: 'left' },
  panel: { padding: '22px 24px' },
  sectionTitle: { fontSize: 15, fontWeight: 700, color: '#10202e', marginBottom: 16, paddingBottom: 10, borderBottom: '1px solid #e9edf2' },
  grid2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 18 },
  field: { display: 'flex', flexDirection: 'column', gap: 5 },
  label: { fontSize: 12, fontWeight: 600, color: '#2c3d4e' },
  branchGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginBottom: 12 },
  branchCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '12px 14px', border: '1px solid #e2e8f0', borderRadius: 3, background: '#f8fafb' },
  iconButton: { width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #d8dee6', borderRadius: 3, background: '#fff', color: '#9b2c2c' },
  toggleRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 14px', background: '#f8fafb', border: '1px solid #e9edf2', borderRadius: 3 },
  toggleBtn: { padding: '5px 12px', borderRadius: 2, border: 'none', fontSize: 11, fontWeight: 700, flexShrink: 0 },
  aboutTable: { border: '1px solid #e9edf2', borderRadius: 3, overflow: 'hidden' },
  aboutRow: { display: 'flex', justifyContent: 'space-between', padding: '11px 14px', borderBottom: '1px solid #edf0f4', gap: 12 },
};
