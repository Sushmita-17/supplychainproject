import { AlertTriangle, Download, Edit2, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BRAND, DEFAULT_CATEGORIES, formatMoney } from '../config/brand';
import API from '../utils/api';
const LOCATIONS  = ['All','Urban','Suburban','Rural'];
const BRANDS     = ['All','BrandA','BrandB','BrandC','BrandD'];
const SEASONS    = ['Spring','Summer','Fall','Winter','All Season'];
const MATERIALS  = ['Wood','Metal','Glass','Plastic','Fabric','Cotton','Leather','Mixed','Other'];
const COLORS     = ['Black','White','Gray','Brown','Blue','Green','Red','Other'];

function Modal({ title, onClose, children }) {
  return (
    <div style={s.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={s.modal}>
        <div style={s.modalHeader}>
          <h3 style={s.modalTitle}>{title}</h3>
          <button onClick={onClose} style={s.closeBtn}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

const EMPTY = { name:'', category:'General', material:'Other', color:'Black', location:'Urban', season:'All Season', store_type:'Online', brand:'', price:'', cost:'', stock_quantity:'', reorder_point:'10', discount_percentage:'0', delivery_days:'5' };

export default function Inventory() {
  const { user } = useAuth();
  const { category: urlCategory } = useParams();
  const [searchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(urlCategory || 'All');
  const [location, setLocation] = useState('All');
  const [brand, setBrand] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [branches, setBranches] = useState([]);
  const [branchStock, setBranchStock] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [adjustments, setAdjustments] = useState([]);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [transferForm, setTransferForm] = useState({
    inventory_id:'',
    from_branch_id:'',
    to_branch_id:'',
    quantity:'',
    notes:'',
  });
  const [adjustmentForm, setAdjustmentForm] = useState({
    inventory_id:'',
    branch_id:'',
    adjustment_type:'count_correction',
    quantity_change:'',
    reason:'',
    reference:'',
  });
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [lowStockOnly, setLowStockOnly] = useState(searchParams.get('low_stock') === 'true');
  const PER_PAGE = 20;

  // Role-based access
  const userRole = user?.role?.toLowerCase();
  const isAdmin = userRole === 'admin';
  const isStaff = userRole === 'staff';
  const isSupplier = userRole === 'supplier';
  const isCustomer = userRole === 'customer';
  
  // Permissions
  const canEdit = isAdmin || isStaff;  // Admin and Staff can add/edit/delete
  const canAdd = isAdmin || isStaff;
  const canDelete = isAdmin || isStaff;
  const canExport = isAdmin || isStaff;
  const canAutoReorder = isAdmin || isStaff;
  void isSupplier;
  void isCustomer;

  // Build category list dynamically from loaded inventory + business-neutral defaults
  const categoryOptions = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...items.map(i => i.category).filter(Boolean),
    ])
  );
  const categoryTabs = ['All', ...Array.from(new Set(items.map(i => i.category).filter(Boolean)))];

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, per_page: PER_PAGE };
      if (search) params.search = search;
      if (category !== 'All') params.category = category;
      if (location !== 'All') params.location = location;
      if (brand !== 'All') params.brand = brand;
      if (lowStockOnly) params.low_stock = 'true';
      const r = await API.get('/inventory', { params });
      setItems(r.data.items);
      setTotal(r.data.total);
    } finally { setLoading(false); }
  }, [page, search, category, location, brand, lowStockOnly]);

  useEffect(() => { fetchItems(); }, [fetchItems]);
  useEffect(() => { API.get('/inventory/stats').then(r => setStats(r.data)).catch(() => {}); }, []);
  useEffect(() => {
    if (!canEdit) return;
    Promise.all([
      API.get('/inventory/branches'),
      API.get('/inventory/branch-stock'),
      API.get('/inventory/transfers'),
      API.get('/inventory/adjustments'),
    ]).then(([branchRes, stockRes, transferRes, adjustmentRes]) => {
      setBranches(branchRes.data.items || []);
      setBranchStock(stockRes.data.items || []);
      setTransfers(transferRes.data.items || []);
      setAdjustments(adjustmentRes.data.items || []);
    }).catch(() => {});
  }, [canEdit]);
  useEffect(() => { if (urlCategory) setCategory(urlCategory); }, [urlCategory]);

  const openAdd = () => { 
    if (!canAdd) return;
    setEditing(null); 
    setForm(EMPTY); 
    setShowModal(true); 
  };
  
  const openEdit = item => { 
    if (!canEdit) return;
    setEditing(item); 
    setForm({ ...item }); 
    setShowModal(true); 
  };

  const save = async e => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      if (editing) {
        await API.put(`/inventory/${editing.id}`, form);
        toast.success('Product updated');
      } else {
        await API.post('/inventory', form);
        toast.success('Product added');
      }
      setShowModal(false);
      fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error saving');
    } finally { setSaving(false); }
  };

  const del = async item => {
    if (!canDelete) return;
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await API.delete(`/inventory/${item.id}`);
      toast.success('Deleted');
      fetchItems();
    } catch { toast.error('Delete failed'); }
  };

  const exportCSV = () => {
    if (!canExport) return;
    window.open(`${BRAND.apiBaseUrl}/reports/export/csv?type=inventory`, '_blank');
  };
  
  const autoReorder = async () => {
    if (!canAutoReorder) return;
    try {
      const r = await API.post('/reorder/auto');
      toast.success(r.data.message);
    } catch { toast.error('Auto reorder failed'); }
  };

  const submitTransfer = async (event) => {
    event.preventDefault();
    try {
      await API.post('/inventory/transfers', transferForm);
      toast.success('Stock transferred successfully');
      setShowTransferModal(false);
      setTransferForm({ inventory_id:'', from_branch_id:'', to_branch_id:'', quantity:'', notes:'' });
      const [stockRes, transferRes] = await Promise.all([
        API.get('/inventory/branch-stock'),
        API.get('/inventory/transfers'),
      ]);
      setBranchStock(stockRes.data.items || []);
      setTransfers(transferRes.data.items || []);
      fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not transfer stock');
    }
  };

  const submitAdjustment = async (event) => {
    event.preventDefault();
    try {
      await API.post('/inventory/adjustments', adjustmentForm);
      toast.success('Stock adjustment recorded');
      setShowAdjustmentModal(false);
      setAdjustmentForm({
        inventory_id:'',
        branch_id:'',
        adjustment_type:'count_correction',
        quantity_change:'',
        reason:'',
        reference:'',
      });
      const [stockRes, adjustmentRes] = await Promise.all([
        API.get('/inventory/branch-stock'),
        API.get('/inventory/adjustments'),
      ]);
      setBranchStock(stockRes.data.items || []);
      setAdjustments(adjustmentRes.data.items || []);
      fetchItems();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not adjust stock');
    }
  };

  const stockStatus = item => {
    if (item.stock_quantity === 0) return { label:'Out of Stock', color:'#ef4444' };
    if (item.stock_quantity <= item.reorder_point) return { label:'Low Stock', color:'#f59e0b' };
    if (item.stock_quantity <= item.reorder_point * 2) return { label:'Medium', color:'#06b6d4' };
    return { label:'In Stock', color:'#10b981' };
  };

  const totalPages = Math.ceil(total / PER_PAGE);

  return (
    <div style={s.page}>
      {/* Header */}
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>Inventory{category !== 'All' ? ` — ${category}` : ''}</h1>
          <p style={s.sub}>{total} products • {stats?.stats?.low_stock_count || 0} low stock</p>
        </div>
        
        {/* Action Buttons - Hidden for Customer and Supplier */}
        {(canAutoReorder || canExport || canAdd) && (
          <div style={s.actions}>
            {canAutoReorder && (
              <button onClick={autoReorder} style={s.btnSecondary}><RefreshCw size={16}/> Auto Reorder</button>
            )}
            {canExport && (
              <button onClick={exportCSV} style={s.btnSecondary}><Download size={16}/> Export CSV</button>
            )}
            {canAdd && (
              <button onClick={openAdd} style={s.btnPrimary}><Plus size={16}/> Add Product</button>
            )}
            {canEdit && branches.length >= 2 && (
              <button onClick={() => setShowTransferModal(true)} style={s.btnPrimary}>
                Transfer Stock
              </button>
            )}
            {canEdit && (
              <button onClick={() => setShowAdjustmentModal(true)} style={s.btnPrimary}>
                Adjust Stock
              </button>
            )}
          </div>
        )}
      </div>

      {/* Stats cards - Visible to all */}
      {stats && (
        <div style={s.statsRow}>
          {[
            { label:'Total Products', val: stats.stats?.total_products || 0, color:'#0f5a8a' },
            { label:'Total Stock', val: (stats.stats?.total_stock || 0).toLocaleString(), color:'#0f766e' },
            { label:'Stock Value', val: formatMoney(stats.stats?.total_value || 0, { compact: true }), color:'#10202e' },
            { label:'Low Stock', val: stats.stats?.low_stock_count || 0, color:'#b42318' },
          ].map(c => (
            <div key={c.label} style={{ ...s.statCard, borderTop:`3px solid ${c.color}` }}>
              <div style={{ color: c.color, fontSize:22, fontWeight:700 }}>{c.val}</div>
              <div style={s.statLabel}>{c.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Category tabs - Dynamically built from your business catalog */}
      <div style={s.tabs}>
        {categoryTabs.map(cat => (
          <button key={cat} onClick={() => { setCategory(cat); setPage(1); }}
            style={{ ...s.tab, ...(category === cat ? s.tabActive : {}) }}>
            {cat}
          </button>
        ))}
        <button onClick={() => setLowStockOnly(!lowStockOnly)}
          style={{ ...s.tab, ...(lowStockOnly ? { background:'rgba(239,68,68,0.15)', color:'#ef4444', border:'1px solid rgba(239,68,68,0.3)' } : {}) }}>
          <AlertTriangle size={14}/> Low Stock
        </button>
      </div>

      {/* Filters - Visible to all */}
      <div style={s.filters}>
        <div style={s.searchWrap}>
          <Search size={16} style={s.searchIcon} />
          <input style={s.searchInput} placeholder="Search products, SKU..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        {[['Location', LOCATIONS, location, v => { setLocation(v); setPage(1); }],
          ['Brand', BRANDS, brand, v => { setBrand(v); setPage(1); }]].map(([label, opts, val, setter]) => (
          <select key={label} value={val} onChange={e => setter(e.target.value)} style={s.select}>
            {opts.map(o => <option key={o} value={o}>{o === 'All' ? `All ${label}s` : o}</option>)}
          </select>
        ))}
      </div>

      {canEdit && (
        <div style={s.godownPanel}>
          <div style={s.godownHeader}>
            <div>
              <strong style={s.godownTitle}>Godown / Branch Stock</strong>
              <div style={s.godownSubtitle}>Stock balance by branch</div>
            </div>
            <span style={s.godownCount}>{branchStock.length} balances</span>
          </div>
          {branchStock.length === 0 ? (
            <div style={s.godownEmpty}>No branch stock balances yet.</div>
          ) : (
            <div style={s.branchStockList}>
              {branchStock.slice(0, 12).map((row) => (
                <div key={row.id} style={s.branchStockRow}>
                  <div>
                    <strong style={s.branchStockName}>{row.branch_name}</strong>
                    <div style={s.branchStockProduct}>{row.product_name}</div>
                  </div>
                  <strong style={s.branchStockQty}>{Number(row.stock_quantity || 0).toLocaleString()}</strong>
                </div>
              ))}
            </div>
          )}
          {transfers.length > 0 && (
            <div style={s.transferHistory}>
              <strong style={s.transferHistoryTitle}>Recent Transfers</strong>
              {transfers.slice(0, 5).map((transfer) => (
                <div key={transfer.id} style={s.transferRow}>
                  <span>{transfer.transfer_number}</span>
                  <span>{transfer.product_name}</span>
                  <span>{transfer.from_branch_name} → {transfer.to_branch_name}</span>
                  <strong>{Number(transfer.quantity || 0).toLocaleString()}</strong>
                  <span style={s.transferStatus}>{transfer.status}</span>
                </div>
              ))}
            </div>
          )}
          {adjustments.length > 0 && (
            <div style={s.transferHistory}>
              <strong style={s.transferHistoryTitle}>Recent Stock Adjustments</strong>
              {adjustments.slice(0, 5).map((adjustment) => (
                <div key={adjustment.id} style={s.transferRow}>
                  <span>{adjustment.adjustment_number}</span>
                  <span>{adjustment.product_name}</span>
                  <span>{adjustment.branch_name || 'Global'}</span>
                  <strong>{Number(adjustment.quantity_change || 0) >= 0 ? '+' : ''}{Number(adjustment.quantity_change || 0).toLocaleString()}</strong>
                  <span style={s.transferStatus}>{adjustment.adjustment_type}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div style={s.tableWrap}>
        {loading ? (
          <div style={s.loading}>Loading inventory...</div>
        ) : (
          <table style={s.table}>
            <thead>
              <tr>
                {['SKU','Product','Category','Material','Color','Location','Brand','Price','Cost','Stock','Reorder','Status'].map(h => (
                  <th key={h} style={s.th}>{h}</th>
                ))}
                {/* Actions column only for Admin/Staff */}
                {(canEdit) && <th key="actions" style={s.th}>Actions</th>}
               </tr>
            </thead>
            <tbody>
              {items.map(item => {
                const st = stockStatus(item);
                return (
                  <tr key={item.id} style={s.tr}>
                    <td style={{ ...s.td, color:'#64748b', fontSize:11 }}>{item.sku}</td>
                    <td style={s.td}>
                      <div style={s.productName}>{item.name}</div>
                      <div style={s.productSub}>{item.season} • {item.store_type}</div>
                    </td>
                    <td style={s.td}><span style={s.catBadge}>{item.category || 'General'}</span></td>
                    <td style={s.td}>{item.material}</td>
                    <td style={s.td}>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <div style={{ width:12, height:12, borderRadius:'50%', background:item.color?.toLowerCase() || '#888', border:'1px solid #cbd5e1' }}/>
                        {item.color}
                      </div>
                    </td>
                    <td style={s.td}>{item.location}</td>
                    <td style={s.td}>{item.brand || '—'}</td>
                    <td style={{ ...s.td, fontWeight:600, color:'#10202e' }}>{formatMoney(item.price, { decimals: 2 })}</td>
                    <td style={{ ...s.td, color:'#516172' }}>{formatMoney(item.cost, { decimals: 2 })}</td>
                    <td style={{ ...s.td, fontWeight:600 }}>{item.stock_quantity}</td>
                    <td style={{ ...s.td, color:'#64748b' }}>{item.reorder_point}</td>
                    <td style={s.td}>
                      <span style={{ ...s.statusBadge, background: st.color + '22', color: st.color }}>{st.label}</span>
                    </td>
                    {/* Actions - Only for Admin/Staff */}
                    {canEdit && (
                      <td style={s.td}>
                        <div style={s.rowActions}>
                          <button onClick={() => openEdit(item)} style={s.editBtn}><Edit2 size={14}/></button>
                          <button onClick={() => del(item)} style={s.delBtn}><Trash2 size={14}/></button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr><td colSpan={canEdit ? 13 : 12} style={{ ...s.td, textAlign:'center', padding:40, color:'#475569' }}>No products found</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={s.pagination}>
          <button disabled={page === 1} onClick={() => setPage(p => p-1)} style={s.pageBtn}>← Prev</button>
          <span style={s.pageInfo}>Page {page} of {totalPages} ({total} items)</span>
          <button disabled={page === totalPages} onClick={() => setPage(p => p+1)} style={s.pageBtn}>Next →</button>
        </div>
      )}

      {/* Add/Edit Modal - Only for Admin/Staff */}
      {showAdjustmentModal && canEdit && (
        <Modal title="Adjust Stock" onClose={() => setShowAdjustmentModal(false)}>
          <form onSubmit={submitAdjustment} style={s.modalForm}>
            <div style={s.formGrid}>
              <div style={s.field}>
                <label style={s.label}>Product</label>
                <select style={s.input} required value={adjustmentForm.inventory_id}
                  onChange={(event) => setAdjustmentForm({ ...adjustmentForm, inventory_id:event.target.value })}>
                  <option value="">Select product</option>
                  {items.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.sku})</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Branch / Godown</label>
                <select style={s.input} value={adjustmentForm.branch_id}
                  onChange={(event) => setAdjustmentForm({ ...adjustmentForm, branch_id:event.target.value })}>
                  <option value="">All / Global stock</option>
                  {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Adjustment Type</label>
                <select style={s.input} value={adjustmentForm.adjustment_type}
                  onChange={(event) => setAdjustmentForm({ ...adjustmentForm, adjustment_type:event.target.value })}>
                  <option value="count_correction">Count correction</option>
                  <option value="damage">Damage</option>
                  <option value="loss">Loss</option>
                  <option value="found">Found / recovered</option>
                  <option value="expired">Expired</option>
                  <option value="opening_balance">Opening balance</option>
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Quantity Change</label>
                <input style={s.input} type="number" step="0.01" required
                  value={adjustmentForm.quantity_change}
                  onChange={(event) => setAdjustmentForm({ ...adjustmentForm, quantity_change:event.target.value })}
                  placeholder="Use negative for removal" />
              </div>
              <div style={s.field}>
                <label style={s.label}>Reason *</label>
                <input style={s.input} required value={adjustmentForm.reason}
                  onChange={(event) => setAdjustmentForm({ ...adjustmentForm, reason:event.target.value })} />
              </div>
              <div style={s.field}>
                <label style={s.label}>Reference</label>
                <input style={s.input} value={adjustmentForm.reference}
                  onChange={(event) => setAdjustmentForm({ ...adjustmentForm, reference:event.target.value })} />
              </div>
            </div>
            <div style={s.modalFooter}>
              <button type="button" onClick={() => setShowAdjustmentModal(false)} style={s.cancelBtn}>Cancel</button>
              <button type="submit" style={s.saveBtn}>Record Adjustment</button>
            </div>
          </form>
        </Modal>
      )}

      {showTransferModal && canEdit && (
        <Modal title="Transfer Stock Between Godowns" onClose={() => setShowTransferModal(false)}>
          <form onSubmit={submitTransfer} style={s.modalForm}>
            <div style={s.formGrid}>
              <div style={s.field}>
                <label style={s.label}>Product</label>
                <select style={s.input} required value={transferForm.inventory_id}
                  onChange={(event) => setTransferForm({ ...transferForm, inventory_id:event.target.value })}>
                  <option value="">Select product</option>
                  {items.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.sku})</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Source Branch</label>
                <select style={s.input} required value={transferForm.from_branch_id}
                  onChange={(event) => setTransferForm({ ...transferForm, from_branch_id:event.target.value })}>
                  <option value="">Select source</option>
                  {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name} ({branch.code})</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Destination Branch</label>
                <select style={s.input} required value={transferForm.to_branch_id}
                  onChange={(event) => setTransferForm({ ...transferForm, to_branch_id:event.target.value })}>
                  <option value="">Select destination</option>
                  {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name} ({branch.code})</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Quantity</label>
                <input style={s.input} type="number" min="0.01" step="0.01" required
                  value={transferForm.quantity}
                  onChange={(event) => setTransferForm({ ...transferForm, quantity:event.target.value })} />
              </div>
              <div style={s.field}>
                <label style={s.label}>Notes</label>
                <input style={s.input} value={transferForm.notes}
                  onChange={(event) => setTransferForm({ ...transferForm, notes:event.target.value })} />
              </div>
            </div>
            <div style={s.modalFooter}>
              <button type="button" onClick={() => setShowTransferModal(false)} style={s.btnCancel}>Cancel</button>
              <button type="submit" style={s.btnSave}>Complete Transfer</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add/Edit Modal - Only for Admin/Staff */}
      {showModal && (canEdit) && (
        <Modal title={editing ? 'Edit Product' : 'Add New Product'} onClose={() => setShowModal(false)}>
          <form onSubmit={save} style={s.modalForm}>
            <div style={s.formGrid}>
              {[['name','Product Name','text',true],['sku','SKU','text',false]].map(([k,lbl,type,req]) => (
                <div key={k} style={s.field}>
                  <label style={s.label}>{lbl}</label>
                  <input style={s.input} type={type} required={req} value={form[k]||''}
                    onChange={e => setForm({...form,[k]:e.target.value})} placeholder={lbl} />
                </div>
              ))}
              <div style={s.field}>
                <label style={s.label}>Category</label>
                <input
                  style={s.input}
                  list="scm-category-options"
                  value={form.category || ''}
                  onChange={e => setForm({...form,category:e.target.value})}
                  placeholder="Type or select a category"
                  required
                />
                <datalist id="scm-category-options">
                  {categoryOptions.map(c => <option key={c} value={c} />)}
                </datalist>
              </div>
              <div style={s.field}>
                <label style={s.label}>Material</label>
                <select style={s.input} value={form.material} onChange={e => setForm({...form,material:e.target.value})}>
                  {MATERIALS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Color</label>
                <select style={s.input} value={form.color} onChange={e => setForm({...form,color:e.target.value})}>
                  {COLORS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Location</label>
                <select style={s.input} value={form.location} onChange={e => setForm({...form,location:e.target.value})}>
                  {['Urban','Suburban','Rural'].map(l => <option key={l}>{l}</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Season</label>
                <select style={s.input} value={form.season} onChange={e => setForm({...form,season:e.target.value})}>
                  {SEASONS.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Store Type</label>
                <select style={s.input} value={form.store_type} onChange={e => setForm({...form,store_type:e.target.value})}>
                  <option>Online</option><option>Retail</option><option>Wholesale</option>
                </select>
              </div>
              <div style={s.field}>
                <label style={s.label}>Brand</label>
                <input style={s.input} type="text" value={form.brand || ''}
                  onChange={e => setForm({...form,brand:e.target.value})} placeholder="Your brand name" />
              </div>
              {[['price','Price ($)'],['cost','Cost ($)'],['stock_quantity','Stock Quantity'],['reorder_point','Reorder Point'],['discount_percentage','Discount (%)'],['delivery_days','Delivery Days']].map(([k,lbl]) => (
                <div key={k} style={s.field}>
                  <label style={s.label}>{lbl}</label>
                  <input style={s.input} type="number" step="0.01" value={form[k]||''}
                    onChange={e => setForm({...form,[k]:e.target.value})} placeholder="0" />
                </div>
              ))}
            </div>
            <div style={s.modalFooter}>
              <button type="button" onClick={() => setShowModal(false)} style={s.cancelBtn}>Cancel</button>
              <button type="submit" disabled={saving} style={s.saveBtn}>{saving ? 'Saving...' : (editing ? 'Update Product' : 'Add Product')}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

const s = {
  page:{fontFamily:'Inter,sans-serif', background:'#0f172a', minHeight:'100vh', padding:'24px'},
  header:{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:20, flexWrap:'wrap', gap:16},
  h1:{fontSize:22,fontWeight:700,color:'#f1f5f9',margin:0},
  sub:{color:'#64748b',fontSize:13,margin:'4px 0 0'},
  actions:{display:'flex',gap:10, flexWrap:'wrap'},
  btnPrimary:{display:'flex',alignItems:'center',gap:6,padding:'9px 16px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer'},
  btnSecondary:{display:'flex',alignItems:'center',gap:6,padding:'9px 16px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',fontSize:13,cursor:'pointer'},
  statsRow:{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:20},
  statCard:{background:'#1e293b',borderRadius:10,padding:16,border:'1px solid #334155'},
  statLabel:{fontSize:12,color:'#64748b',marginTop:4},
  tabs:{display:'flex',gap:8,marginBottom:16,flexWrap:'wrap'},
  tab:{padding:'7px 14px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#64748b',fontSize:13,cursor:'pointer',display:'flex',alignItems:'center',gap:6},
  tabActive:{background:'rgba(59,130,246,0.15)',color:'#60a5fa',border:'1px solid rgba(59,130,246,0.3)'},
  filters:{display:'flex',gap:10,marginBottom:16,flexWrap:'wrap'},
  searchWrap:{position:'relative',flex:1,minWidth:200},
  searchIcon:{position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',color:'#475569'},
  searchInput:{width:'100%',paddingLeft:38,padding:'9px 12px 9px 38px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none',boxSizing:'border-box'},
  select:{padding:'9px 12px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none'},
  tableWrap:{background:'#1e293b',borderRadius:12,border:'1px solid #334155',overflow:'auto'},
  godownPanel:{background:'#1e293b',border:'1px solid #334155',borderRadius:12,padding:16,marginBottom:16},
  godownHeader:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10},
  godownTitle:{fontSize:14,color:'#f1f5f9'},
  godownSubtitle:{fontSize:11,color:'#94a3b8',marginTop:3},
  godownCount:{fontSize:12,color:'#60a5fa'},
  godownEmpty:{padding:'16px 0',textAlign:'center',fontSize:12,color:'#94a3b8'},
  branchStockList:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:8},
  branchStockRow:{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'9px 12px',border:'1px solid #334155',borderRadius:8,background:'#0f172a'},
  branchStockName:{fontSize:12,color:'#60a5fa'},
  branchStockProduct:{fontSize:11,color:'#94a3b8',marginTop:2},
  branchStockQty:{fontSize:14,color:'#f1f5f9'},
  transferHistory:{marginTop:12,borderTop:'1px solid #334155',paddingTop:10},
  transferHistoryTitle:{display:'block',fontSize:12,color:'#cbd5e1',marginBottom:7},
  transferRow:{display:'grid',gridTemplateColumns:'90px 1fr 1.4fr 80px 90px',gap:8,alignItems:'center',fontSize:11,color:'#94a3b8',padding:'5px 0'},
  transferStatus:{textTransform:'capitalize',color:'#fbbf24'},
  loading:{color:'#64748b',textAlign:'center',padding:40},
  table:{width:'100%',borderCollapse:'collapse',minWidth:900},
  th:{padding:'12px 14px',textAlign:'left',fontSize:12,color:'#64748b',fontWeight:600,borderBottom:'1px solid #334155',whiteSpace:'nowrap',background:'#1e293b'},
  tr:{borderBottom:'1px solid rgba(51,65,85,0.5)'},
  td:{padding:'10px 14px',fontSize:13,color:'#cbd5e1',verticalAlign:'middle'},
  productName:{fontWeight:600,color:'#e2e8f0',fontSize:13},
  productSub:{fontSize:11,color:'#475569',marginTop:2},
  catBadge:{background:'rgba(139,92,246,0.15)',color:'#a78bfa',padding:'3px 8px',borderRadius:10,fontSize:11,fontWeight:600},
  statusBadge:{padding:'3px 10px',borderRadius:10,fontSize:11,fontWeight:600},
  rowActions:{display:'flex',gap:6},
  editBtn:{background:'rgba(59,130,246,0.15)',border:'none',borderRadius:6,padding:'5px 8px',color:'#60a5fa',cursor:'pointer',display:'flex',alignItems:'center'},
  delBtn:{background:'rgba(239,68,68,0.15)',border:'none',borderRadius:6,padding:'5px 8px',color:'#ef4444',cursor:'pointer',display:'flex',alignItems:'center'},
  pagination:{display:'flex',alignItems:'center',justifyContent:'center',gap:16,marginTop:20},
  pageBtn:{padding:'8px 16px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:13},
  pageInfo:{fontSize:13,color:'#64748b'},
  overlay:{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:20},
  modal:{background:'#1e293b',borderRadius:16,border:'1px solid #334155',width:'100%',maxWidth:700,maxHeight:'90vh',overflow:'auto'},
  modalHeader:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 24px',borderBottom:'1px solid #334155'},
  modalTitle:{fontSize:17,fontWeight:700,color:'#f1f5f9',margin:0},
  closeBtn:{background:'transparent',border:'none',color:'#64748b',cursor:'pointer',fontSize:18},
  modalForm:{padding:24},
  formGrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14},
  field:{display:'flex',flexDirection:'column',gap:5},
  label:{fontSize:12,fontWeight:500,color:'#94a3b8'},
  input:{padding:'9px 12px',borderRadius:8,border:'1px solid #334155',background:'#0f172a',color:'#f1f5f9',fontSize:13,outline:'none'},
  modalFooter:{display:'flex',justifyContent:'flex-end',gap:10,marginTop:20,paddingTop:16,borderTop:'1px solid #334155'},
  cancelBtn:{padding:'9px 20px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:13},
  saveBtn:{padding:'9px 20px',borderRadius:8,border:'none',background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',color:'#fff',cursor:'pointer',fontSize:13,fontWeight:600},
};
