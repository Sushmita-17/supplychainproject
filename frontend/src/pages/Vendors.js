import { 
  Search, 
  Filter, 
  Plus, 
  Edit, 
  Trash, 
  Check, 
  X, 
  RefreshCw, 
  ChevronDown,
  MoreVertical
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import API from '../utils/api';

const EMPTY_VENDOR = {
  vendor_number: '',
  company_name: '',
  legal_form: '',
  tax_id: '',
  primary_contact_name: '',
  primary_contact_email: '',
  primary_contact_phone: '',
  city: '',
  country: 'US',
  vendor_group: 'Material',
  payment_terms: 'Net 30',
  currency: 'USD',
  lead_time_days: 7,
  vendor_status: 'Active',
  risk_level: 'Medium'
};

// ============================================================================
// MAIN VENDORS COMPONENT
// ============================================================================

export default function Vendors() {
  const [vendors, setVendors] = useState([]);
  const [filteredVendors, setFilteredVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_VENDOR);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [performanceData, setPerformanceData] = useState([]);
  const [complianceData, setComplianceData] = useState([]);
  const [workflowHistory, setWorkflowHistory] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [showApprovalsPanel, setShowApprovalsPanel] = useState(false);

  useEffect(() => {
    loadVendors();
    loadPendingApprovals();
  }, []);

  useEffect(() => {
    filterVendors();
  }, [vendors, activeTab, searchQuery]);

  const loadVendors = async () => {
    setLoading(true);
    try {
      const res = await API.get('/vendors/');
      setVendors(res.data.items || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load vendors');
    } finally {
      setLoading(false);
    }
  };

  const loadPendingApprovals = async () => {
    try {
      const res = await API.get('/vendors/approvals/pending');
      setPendingApprovals(res.data.items || []);
    } catch (err) {
      console.error('Failed to load approvals');
    }
  };

  const filterVendors = () => {
    let filtered = [...vendors];
    
    if (activeTab !== 'all') {
      filtered = filtered.filter(v => v.vendor_status === activeTab);
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(v => 
        v.company_name?.toLowerCase().includes(query) ||
        v.vendor_number?.toLowerCase().includes(query) ||
        v.primary_contact_email?.toLowerCase().includes(query)
      );
    }
    
    setFilteredVendors(filtered);
  };

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_VENDOR);
    setShowModal(true);
  };

  const openEdit = (vendor) => {
    setEditing(vendor);
    setForm({...vendor});
    setShowModal(true);
  };

  const openDetail = async (vendor) => {
    setSelectedVendor(vendor);
    setShowDetailModal(true);
    
    // Load related data
    try {
      const [perfRes, compRes, histRes] = await Promise.all([
        API.get(`/vendors/${vendor.id}/performance`),
        API.get(`/vendors/${vendor.id}/compliance`),
        API.get(`/vendors/${vendor.id}/history`)
      ]);
      setPerformanceData(perfRes.data.items || []);
      setComplianceData(compRes.data.items || []);
      setWorkflowHistory(histRes.data.items || []);
    } catch (err) {
      console.error('Failed to load vendor details');
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await API.put(`/vendors/${editing.id}`, form);
        toast.success('Vendor updated successfully');
      } else {
        await API.post('/vendors', form);
        toast.success('Vendor created successfully');
      }
      setShowModal(false);
      loadVendors();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error saving vendor');
    } finally {
      setSaving(false);
    }
  };

  const deleteVendor = async (vendor) => {
    if (!window.confirm(`Delete vendor "${vendor.company_name}"? This action cannot be undone.`)) return;
    try {
      await API.delete(`/vendors/${vendor.id}`);
      toast.success('Vendor deleted');
      loadVendors();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error deleting vendor');
    }
  };

  const approveVendor = async (vendorId) => {
    try {
      await API.post(`/vendors/${vendorId}/approve`);
      toast.success('Vendor approved and activated');
      loadVendors();
      loadPendingApprovals();
      if (selectedVendor && selectedVendor.id === vendorId) {
        openDetail(selectedVendor);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error approving vendor');
    }
  };

  const rejectVendor = async (vendorId) => {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;
    try {
      await API.post(`/vendors/${vendorId}/reject`, { reason });
      toast.success('Vendor rejected');
      loadVendors();
      loadPendingApprovals();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error rejecting vendor');
    }
  };

  const syncWithSAP = async () => {
    try {
      await API.post('/vendors/sync-sap');
      toast.success('Partner records synced');
      loadVendors();
    } catch (err) {
      toast.error('Partner sync failed');
    }
  };

  const getStatusStyle = (status) => {
    const styles = {
      'Active': { background: '#e6f4ea', color: '#1e7e34' },
      'Blocked': { background: '#fde8e8', color: '#dc3545' },
      'Prospect': { background: '#fff3cd', color: '#856404' },
      'Inactive': { background: '#e2e3e5', color: '#383d41' }
    };
    return styles[status] || { background: '#e2e3e5', color: '#383d41' };
  };

  const getRiskStyle = (risk) => {
    const styles = {
      'Low': { background: '#e6f4ea', color: '#1e7e34' },
      'Medium': { background: '#fff3cd', color: '#856404' },
      'High': { background: '#fde8e8', color: '#dc3545' },
      'Critical': { background: '#d4edda', color: '#721c24' }
    };
    return styles[risk] || { background: '#e2e3e5', color: '#383d41' };
  };

  return (
    <div style={s.container}>
      <div style={s.header}>
        <div style={s.headerLeft}>
          <h1 style={s.title}>Vendor Governance</h1>
          <span style={s.subtitle}>Trade partner directory, risk status, and approvals</span>
        </div>
        <div style={s.headerRight}>
          <button onClick={syncWithSAP} style={s.buttonSecondary}>
            <RefreshCw size={14} style={s.buttonIcon} />
            Sync Partners
          </button>
          <button onClick={() => setShowApprovalsPanel(!showApprovalsPanel)} style={s.buttonSecondary}>
            <Filter size={14} style={s.buttonIcon} />
            Approvals ({pendingApprovals.length})
          </button>
          <button onClick={openAdd} style={s.buttonPrimary}>
            <Plus size={14} style={s.buttonIcon} />
            New Vendor
          </button>
        </div>
      </div>

      <div style={s.toolbar}>
        <div style={s.searchContainer}>
          <Search size={16} style={s.searchIcon} />
          <input 
            style={s.searchInput}
            placeholder="Search by vendor number, company name..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
        <div style={s.filterGroup}>
          <select 
            style={s.filterSelect}
            value={activeTab}
            onChange={e => setActiveTab(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="Blocked">Blocked</option>
            <option value="Prospect">Prospect</option>
          </select>
          <select style={s.filterSelect}>
            <option>All Vendor Groups</option>
            <option>Material</option>
            <option>Service</option>
            <option>Trading</option>
          </select>
        </div>
      </div>

      {showApprovalsPanel && (
        <div style={s.panel}>
          <div style={s.panelHeader}>
            <span style={s.panelTitle}>Pending Approvals</span>
            <button onClick={() => setShowApprovalsPanel(false)} style={s.iconButton}>
              <X size={16} />
            </button>
          </div>
          {pendingApprovals.length === 0 ? (
            <div style={s.emptyState}>No pending approvals</div>
          ) : (
            <div style={s.panelList}>
              {pendingApprovals.map(approval => (
                <div key={approval.id} style={s.panelItem}>
                  <div style={s.panelItemMain}>
                    <div style={s.panelItemTitle}>{approval.company_name}</div>
                    <div style={s.panelItemMeta}>
                      <span>{approval.workflow_type}</span>
                      <span>{approval.days_pending} days pending</span>
                    </div>
                  </div>
                  <div style={s.panelActions}>
                    <button onClick={() => approveVendor(approval.id)} style={s.buttonSmallSuccess}>
                      Approve
                    </button>
                    <button onClick={() => rejectVendor(approval.id)} style={s.buttonSmallDanger}>
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}


      <div style={s.tableContainer}>
        {loading ? (
          <div style={s.loadingState}>Loading...</div>
        ) : filteredVendors.length === 0 ? (
          <div style={s.emptyState}>No vendors found</div>
        ) : (
          <table style={s.table}>
            <thead>
              <tr style={s.tableHeader}>
                <th style={s.th}>Vendor Number</th>
                <th style={s.th}>Company Name</th>
                <th style={s.th}>City</th>
                <th style={s.th}>Country</th>
                <th style={s.th}>Vendor Group</th>
                <th style={s.th}>Status</th>
                <th style={s.th}>Risk Level</th>
                <th style={s.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredVendors.map(vendor => (
                <tr key={vendor.id} style={s.tableRow}>
                  <td style={s.td}>{vendor.vendor_number}</td>
                  <td style={s.td}>{vendor.company_name}</td>
                  <td style={s.td}>{vendor.city}</td>
                  <td style={s.td}>{vendor.country}</td>
                  <td style={s.td}>{vendor.vendor_group}</td>
                  <td style={s.td}>
                    <span style={{...s.badge, ...s[getStatusStyle(vendor.vendor_status)]}}>
                      {vendor.vendor_status}
                    </span>
                  </td>
                  <td style={s.td}>
                    <span style={{...s.badge, ...s[getRiskStyle(vendor.risk_level)]}}>
                      {vendor.risk_level}
                    </span>
                  </td>
                  <td style={s.td}>
                    <div style={s.actions}>
                      <button onClick={() => openEdit(vendor)} style={s.actionLink}>Edit</button>
                      <button onClick={() => deleteVendor(vendor)} style={s.actionLinkDanger}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div style={s.modalOverlay} onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <span style={s.modalTitle}>{editing ? 'Edit Vendor' : 'New Vendor'}</span>
              <button onClick={() => setShowModal(false)} style={s.iconButton}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={save} style={s.modalBody}>
              <div style={s.formRow}>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Company Name *</label>
                  <input 
                    style={s.formInput} 
                    required 
                    value={form.company_name} 
                    onChange={e => setForm({...form, company_name: e.target.value})} 
                  />
                </div>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Legal Form</label>
                  <select style={s.formInput} value={form.legal_form} onChange={e => setForm({...form, legal_form: e.target.value})}>
                    <option value="">Select</option>
                    <option>LLC</option>
                    <option>Corporation</option>
                    <option>Partnership</option>
                    <option>GmbH</option>
                    <option>Ltd</option>
                  </select>
                </div>
              </div>
              <div style={s.formRow}>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Tax ID / VAT</label>
                  <input style={s.formInput} value={form.tax_id} onChange={e => setForm({...form, tax_id: e.target.value})} />
                </div>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Contact Name</label>
                  <input style={s.formInput} value={form.primary_contact_name} onChange={e => setForm({...form, primary_contact_name: e.target.value})} />
                </div>
              </div>
              <div style={s.formRow}>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Email</label>
                  <input style={s.formInput} type="email" value={form.primary_contact_email} onChange={e => setForm({...form, primary_contact_email: e.target.value})} />
                </div>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Phone</label>
                  <input style={s.formInput} value={form.primary_contact_phone} onChange={e => setForm({...form, primary_contact_phone: e.target.value})} />
                </div>
              </div>
              <div style={s.formRow}>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>City</label>
                  <input style={s.formInput} value={form.city} onChange={e => setForm({...form, city: e.target.value})} />
                </div>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Country</label>
                  <input style={s.formInput} value={form.country} onChange={e => setForm({...form, country: e.target.value})} />
                </div>
              </div>
              <div style={s.formRow}>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Vendor Group</label>
                  <select style={s.formInput} value={form.vendor_group} onChange={e => setForm({...form, vendor_group: e.target.value})}>
                    <option>Material</option>
                    <option>Service</option>
                    <option>Trading</option>
                  </select>
                </div>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Payment Terms</label>
                  <select style={s.formInput} value={form.payment_terms} onChange={e => setForm({...form, payment_terms: e.target.value})}>
		    <option>Net 15</option>
                    <option>Net 30</option>
                    <option>Net 45</option>
                    <option>Net 60</option>
                  </select>
                </div>
              </div>
              <div style={s.formRow}>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Currency</label>
                  <select style={s.formInput} value={form.currency} onChange={e => setForm({...form, currency: e.target.value})}>
                    <option>USD</option>
                    <option>EUR</option>
                    <option>GBP</option>
                  </select>
                </div>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Lead Time (Days)</label>
                  <input style={s.formInput} type="number" value={form.lead_time_days} onChange={e => setForm({...form, lead_time_days: parseInt(e.target.value)})} />
                </div>
              </div>
              <div style={s.formRow}>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Status</label>
                  <select style={s.formInput} value={form.vendor_status} onChange={e => setForm({...form, vendor_status: e.target.value})}>
                    <option>Active</option>
                    <option>Prospect</option>
                    <option>Blocked</option>
                    <option>Inactive</option>
                  </select>
                </div>
                <div style={s.formGroup}>
                  <label style={s.formLabel}>Risk Level</label>
                  <select style={s.formInput} value={form.risk_level} onChange={e => setForm({...form, risk_level: e.target.value})}>
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Critical</option>
                  </select>
                </div>
              </div>
              <div style={s.modalFooter}>
                <button type="button" onClick={() => setShowModal(false)} style={s.buttonSecondary}>Cancel</button>
                <button type="submit" disabled={saving} style={s.buttonPrimary}>
                  {saving ? 'Saving...' : 'Save'}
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
  container: { fontFamily: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif', background: '#f5f5f5', minHeight: '100vh', padding: '20px' },
  
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', background: '#fff', padding: '16px 20px', borderBottom: '1px solid #e0e0e0' },
  headerLeft: {},
  title: { fontSize: 18, fontWeight: 600, color: '#333', margin: 0 },
  subtitle: { fontSize: 12, color: '#666', marginTop: 2 },
  headerRight: { display: 'flex', gap: '8px' },
  buttonPrimary: { display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: '#0a6ed1', color: '#fff', border: 'none', borderRadius: 2, cursor: 'pointer', fontSize: 13, fontWeight: 500 },
  buttonSecondary: { display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: '#fff', color: '#333', border: '1px solid #d0d0d0', borderRadius: 2, cursor: 'pointer', fontSize: 13 },
  buttonIcon: { width: 14, height: 14 },
  
  toolbar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', background: '#fff', padding: '12px 16px', border: '1px solid #e0e0e0' },
  searchContainer: { display: 'flex', alignItems: 'center', background: '#fff', border: '1px solid #d0d0d0', borderRadius: 2, padding: '6px 10px', width: '300px' },
  searchIcon: { color: '#666', width: 16, height: 16 },
  searchInput: { border: 'none', outline: 'none', fontSize: 13, color: '#333', marginLeft: 8, width: '100%' },
  filterGroup: { display: 'flex', gap: '8px' },
  filterSelect: { padding: '6px 12px', border: '1px solid #d0d0d0', borderRadius: 2, fontSize: 13, color: '#333', background: '#fff' },
  
  panel: { background: '#fff', border: '1px solid #e0e0e0', borderRadius: 2, marginBottom: '16px' },
  panelHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #e0e0e0', background: '#f8f9fa' },
  panelTitle: { fontSize: 13, fontWeight: 600, color: '#333' },
  iconButton: { background: 'none', border: 'none', cursor: 'pointer', color: '#666', padding: 4 },
  panelList: { maxHeight: 200, overflowY: 'auto' },
  panelItem: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid #f0f0f0' },
  panelItemMain: {},
  panelItemTitle: { fontSize: 13, fontWeight: 500, color: '#333' },
  panelItemMeta: { display: 'flex', gap: '12px', fontSize: 11, color: '#666', marginTop: 2 },
  panelActions: { display: 'flex', gap: '6px' },
  buttonSmallSuccess: { padding: '4px 10px', background: '#28a745', color: '#fff', border: 'none', borderRadius: 2, fontSize: 11, cursor: 'pointer' },
  buttonSmallDanger: { padding: '4px 10px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: 2, fontSize: 11, cursor: 'pointer' },
  
  tableContainer: { background: '#fff', border: '1px solid #e0e0e0', borderRadius: 2 },
  loadingState: { padding: 40, textAlign: 'center', color: '#666', fontSize: 13 },
  emptyState: { padding: 40, textAlign: 'center', color: '#999', fontSize: 13 },
  table: { width: '100%', borderCollapse: 'collapse' },
  tableHeader: { background: '#f8f9fa', borderBottom: '2px solid #e0e0e0' },
  th: { padding: '10px 12px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#333', textTransform: 'uppercase', borderBottom: '1px solid #e0e0e0' },
  tableRow: { borderBottom: '1px solid #f0f0f0' },
  td: { padding: '10px 12px', fontSize: 13, color: '#333', borderBottom: '1px solid #f0f0f0' },
  badge: { padding: '4px 8px', borderRadius: 2, fontSize: 11, fontWeight: 500, textTransform: 'uppercase' },
  actions: { display: 'flex', gap: '12px' },
  actionLink: { background: 'none', border: 'none', color: '#0a6ed1', cursor: 'pointer', fontSize: 12, padding: 0 },
  actionLinkDanger: { background: 'none', border: 'none', color: '#dc3545', cursor: 'pointer', fontSize: 12, padding: 0 },
  
  modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modal: { background: '#fff', width: '100%', maxWidth: 600, borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' },
  modalHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #e0e0e0', background: '#f8f9fa' },
  modalTitle: { fontSize: 14, fontWeight: 600, color: '#333' },
  modalBody: { padding: 20 },
  formRow: { display: 'flex', gap: '16px', marginBottom: '12px' },
  formGroup: { flex: 1 },
  formLabel: { display: 'block', fontSize: 12, fontWeight: 500, color: '#333', marginBottom: 4 },
  formInput: { width: '100%', padding: '8px 10px', border: '1px solid #d0d0d0', borderRadius: 2, fontSize: 13, color: '#333', boxSizing: 'border-box' },
  modalFooter: { display: 'flex', justifyContent: 'flex-end', gap: '8px', padding: '16px 20px', borderTop: '1px solid #e0e0e0', background: '#f8f9fa' }
};
