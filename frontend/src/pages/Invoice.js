import { FilePlus2, RefreshCw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatDate, formatMoney } from '../config/brand';
import API from '../utils/api';

const currency = value => formatMoney(value, { decimals: 2 });

const dateLabel = value => formatDate(value);

export default function Invoices() {
	const [invoices, setInvoices] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [reloadKey, setReloadKey] = useState(0);
	const [query, setQuery] = useState('');
	const [statusFilter, setStatusFilter] = useState('all');
	const [showCreate, setShowCreate] = useState(false);
	const [saving, setSaving] = useState(false);
	const [supplierInvoices, setSupplierInvoices] = useState([]);
	const [purchases, setPurchases] = useState([]);
	const [showSupplierCreate, setShowSupplierCreate] = useState(false);

	useEffect(() => {
		let active = true;
		setLoading(true);
		setError('');
		API.get('/invoices')
			.then(response => {
				if (active) setInvoices(response.data.items || []);
			})
			.catch(requestError => {
				if (active) setError(requestError.response?.data?.error || 'Could not load invoices.');
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => { active = false; };
	}, [reloadKey]);

	useEffect(() => {
		Promise.all([
			API.get('/invoices/supplier'),
			API.get('/purchases'),
		]).then(([supplierRes, purchaseRes]) => {
			setSupplierInvoices(supplierRes.data.items || []);
			setPurchases(purchaseRes.data.items || []);
		}).catch(() => {});
	}, [reloadKey]);

	const createInvoice = async event => {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		setSaving(true);
		setError('');
		try {
			await API.post('/invoices', {
				customer_name: formData.get('customer_name'),
				subtotal: Number(formData.get('subtotal')),
				discount: Number(formData.get('discount') || 0),
				due_date: formData.get('due_date') || null,
				notes: formData.get('notes') || '',
			});
			setShowCreate(false);
			setReloadKey(value => value + 1);
		} catch (requestError) {
			setError(requestError.response?.data?.error || 'Could not create the invoice.');
		} finally {
			setSaving(false);
		}
	};

	const changeStatus = async (invoice, status) => {
		try {
			await API.put(`/invoices/${invoice.id}`, { status });
			setInvoices(items => items.map(item => item.id === invoice.id ? { ...item, status } : item));
		} catch (requestError) {
			setError(requestError.response?.data?.error || 'Could not update invoice status.');
		}
	};

	const createSupplierInvoice = async event => {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		setSaving(true);
		setError('');
		try {
			await API.post('/invoices/supplier', {
				purchase_id: Number(formData.get('purchase_id')),
				invoice_number: formData.get('invoice_number'),
				invoice_date: formData.get('invoice_date') || null,
				due_date: formData.get('due_date') || null,
				subtotal: Number(formData.get('subtotal')),
				tax_amount: Number(formData.get('tax_amount') || 0),
				amount_tolerance: Number(formData.get('amount_tolerance') || 1),
				quantity_tolerance: Number(formData.get('quantity_tolerance') || 0),
				exception_notes: formData.get('exception_notes') || '',
			});
			setShowSupplierCreate(false);
			setReloadKey(value => value + 1);
		} catch (requestError) {
			setError(requestError.response?.data?.error || 'Could not create supplier invoice.');
		} finally {
			setSaving(false);
		}
	};

	const approveSupplierInvoice = async invoice => {
		try {
			await API.post(`/invoices/supplier/${invoice.id}/approve`);
			setSupplierInvoices(items => items.map(item =>
				item.id === invoice.id ? { ...item, match_status:'approved' } : item
			));
		} catch (requestError) {
			setError(requestError.response?.data?.error || 'Could not approve supplier invoice.');
		}
	};

	const filteredInvoices = invoices.filter(invoice => {
		const matchesText = `${invoice.invoice_number || ''} ${invoice.customer_name || ''}`.toLowerCase().includes(query.toLowerCase());
		return matchesText && (statusFilter === 'all' || invoice.status === statusFilter);
	});

	return (
		<div style={s.page}>
			<header style={s.header}>
				<div>
					<h1 style={s.title}>Invoices</h1>
					<p style={s.subtitle}>{invoices.length} invoices</p>
				</div>
				<div style={s.actions}>
					<button type="button" style={s.secondaryButton} onClick={() => setReloadKey(value => value + 1)} disabled={loading}>
						<RefreshCw size={16} /> Refresh
					</button>
					<button type="button" style={s.secondaryButton} onClick={() => setShowSupplierCreate(true)}>
						3-Way Match
					</button>
					<button type="button" style={s.primaryButton} onClick={() => setShowCreate(true)}>
						<FilePlus2 size={16} /> New Invoice
					</button>
				</div>
			</header>

			{error && <div role="alert" style={s.error}>{error}</div>}

			<section style={s.toolbar}>
				<label style={s.search}>
					<Search size={16} />
					<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search invoice or customer" style={s.searchInput} />
				</label>
				<select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} style={s.select} aria-label="Filter by invoice status">
					<option value="all">All statuses</option>
					{['draft', 'sent', 'paid', 'overdue', 'void'].map(status => <option key={status} value={status}>{status}</option>)}
				</select>
			</section>

			<section style={s.tablePanel}>
				{loading ? <div style={s.empty}>Loading invoices...</div> : (
					<div style={s.tableScroll}>
						<table style={s.table}>
							<thead>
								<tr>{['Invoice', 'Customer', 'Issued', 'Due', 'Total', 'Status'].map(label => <th key={label} style={s.th}>{label}</th>)}</tr>
							</thead>
							<tbody>
								{filteredInvoices.map(invoice => (
									<tr key={invoice.id}>
										<td style={s.td}><strong>{invoice.invoice_number || `INV-${invoice.id}`}</strong></td>
										<td style={s.td}>{invoice.customer_name || '—'}</td>
										<td style={s.td}>{dateLabel(invoice.issued_date)}</td>
										<td style={s.td}>{dateLabel(invoice.due_date)}</td>
										<td style={s.td}>{currency(invoice.total)}</td>
										<td style={s.td}>
											<select value={invoice.status || 'draft'} onChange={event => changeStatus(invoice, event.target.value)} style={s.statusSelect} aria-label={`Status for ${invoice.invoice_number || invoice.id}`}>
												{['draft', 'sent', 'paid', 'overdue', 'void'].map(status => <option key={status} value={status}>{status}</option>)}
											</select>
										</td>
									</tr>
								))}
								{!filteredInvoices.length && (
									<tr><td colSpan={6} style={s.empty}>{invoices.length ? 'No invoices match these filters.' : 'No invoices yet. Create one to get started.'}</td></tr>
								)}
							</tbody>
						</table>
					</div>
				)}
			</section>

			<section style={{ ...s.tablePanel, marginTop:18 }}>
				<div style={{ padding:'14px 16px', borderBottom:'1px solid #e2e8f0' }}>
					<h2 style={{ margin:0, fontSize:15, color:'#10202e' }}>Supplier Invoice 3-Way Match</h2>
				</div>
				<div style={s.tableScroll}>
					<table style={s.table}>
						<thead>
							<tr>{['Invoice','PO','Supplier','PO Total','Invoice Total','Variance','Status','Action'].map(label => <th key={label} style={s.th}>{label}</th>)}</tr>
						</thead>
						<tbody>
							{supplierInvoices.map(invoice => (
								<tr key={invoice.id}>
									<td style={s.td}><strong>{invoice.invoice_number}</strong></td>
									<td style={s.td}>#{invoice.purchase_id}</td>
									<td style={s.td}>{invoice.supplier_name || '—'}</td>
									<td style={s.td}>{currency(invoice.po_total)}</td>
									<td style={s.td}>{currency(invoice.total_amount)}</td>
									<td style={s.td}>{currency(invoice.amount_variance)}</td>
									<td style={s.td}><strong>{invoice.match_status}</strong></td>
									<td style={s.td}>
										{invoice.match_status !== 'approved' && invoice.match_status !== 'rejected' && (
											<button type="button" style={s.secondaryButton} onClick={() => approveSupplierInvoice(invoice)}>Approve</button>
										)}
									</td>
								</tr>
							))}
							{!supplierInvoices.length && (
								<tr><td colSpan={8} style={s.empty}>No supplier invoices added.</td></tr>
							)}
						</tbody>
					</table>
				</div>
			</section>

			{showSupplierCreate && (
				<div style={s.overlay}>
					<section role="dialog" aria-modal="true" aria-labelledby="supplier-match-title" style={s.dialog}>
						<h2 id="supplier-match-title" style={s.dialogTitle}>Add Supplier Invoice</h2>
						<form onSubmit={createSupplierInvoice} style={s.form}>
							<label style={s.fieldLabel}>
								Purchase order
								<select name="purchase_id" required style={s.input}>
									<option value="">Select purchase order</option>
									{purchases.map(purchase => (
										<option key={purchase.id} value={purchase.id}>PO #{purchase.id} - {purchase.product_name}</option>
									))}
								</select>
							</label>
							<label style={s.fieldLabel}>Supplier invoice number<input name="invoice_number" required style={s.input} /></label>
							<div style={s.formRow}>
								<label style={s.fieldLabel}>Invoice date<input name="invoice_date" type="date" style={s.input} /></label>
								<label style={s.fieldLabel}>Due date<input name="due_date" type="date" style={s.input} /></label>
							</div>
							<div style={s.formRow}>
								<label style={s.fieldLabel}>Subtotal<input name="subtotal" type="number" min="0" step="0.01" required style={s.input} /></label>
								<label style={s.fieldLabel}>Tax amount<input name="tax_amount" type="number" min="0" step="0.01" defaultValue="0" style={s.input} /></label>
							</div>
							<div style={s.formRow}>
								<label style={s.fieldLabel}>Amount tolerance<input name="amount_tolerance" type="number" min="0" step="0.01" defaultValue="1" style={s.input} /></label>
								<label style={s.fieldLabel}>Quantity tolerance<input name="quantity_tolerance" type="number" min="0" step="0.01" defaultValue="0" style={s.input} /></label>
							</div>
							<label style={s.fieldLabel}>Exception notes<textarea name="exception_notes" rows="3" style={s.input} /></label>
							<div style={s.dialogActions}>
								<button type="button" style={s.secondaryButton} onClick={() => setShowSupplierCreate(false)}>Cancel</button>
								<button type="submit" style={s.primaryButton} disabled={saving}>{saving ? 'Saving...' : 'Run 3-Way Match'}</button>
							</div>
						</form>
					</section>
				</div>
			)}

			{showCreate && (
				<div style={s.overlay}>
					<section role="dialog" aria-modal="true" aria-labelledby="invoice-dialog-title" style={s.dialog}>
						<h2 id="invoice-dialog-title" style={s.dialogTitle}>Create Invoice</h2>
						<form onSubmit={createInvoice} style={s.form}>
							<label style={s.fieldLabel}>Customer name<input name="customer_name" required style={s.input} /></label>
							<div style={s.formRow}>
								<label style={s.fieldLabel}>Subtotal<input name="subtotal" type="number" min="0.01" step="0.01" required style={s.input} /></label>
								<label style={s.fieldLabel}>Discount<input name="discount" type="number" min="0" step="0.01" defaultValue="0" style={s.input} /></label>
							</div>
							<label style={s.fieldLabel}>Due date<input name="due_date" type="date" style={s.input} /></label>
							<label style={s.fieldLabel}>Notes<textarea name="notes" rows="3" style={s.input} /></label>
							<div style={s.dialogActions}>
								<button type="button" style={s.secondaryButton} onClick={() => setShowCreate(false)}>Cancel</button>
								<button type="submit" style={s.primaryButton} disabled={saving}>{saving ? 'Creating...' : 'Create Invoice'}</button>
							</div>
						</form>
					</section>
				</div>
			)}
		</div>
	);
}

const s = {
	page: { padding: '20px 24px 32px', background: '#f3f5f7', minHeight: '100%' },
	header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 18, paddingBottom: 14, borderBottom: '1px solid #d8dee6' },
	title: { margin: 0, color: '#10202e', fontSize: 20, fontWeight: 700 },
	subtitle: { margin: '4px 0 0', color: '#667788', fontSize: 12 },
	actions: { display: 'flex', gap: 8 },
	primaryButton: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 34, padding: '0 14px', color: '#fff', background: '#0f5a8a', border: '1px solid #0f5a8a', borderRadius: 3, fontSize: 12, fontWeight: 600, cursor: 'pointer' },
	secondaryButton: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 34, padding: '0 12px', color: '#162330', background: '#fff', border: '1px solid #c4cdd6', borderRadius: 3, fontSize: 12, fontWeight: 600, cursor: 'pointer' },
	toolbar: { display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 14 },
	search: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 250, padding: '0 11px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: 6, color: '#64748b' },
	searchInput: { width: '100%', minHeight: 38, border: 0, outline: 0, fontSize: 13, color: '#0f172a' },
	select: { minHeight: 40, padding: '0 10px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#334155' },
	tablePanel: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' },
	tableScroll: { overflowX: 'auto' },
	table: { width: '100%', borderCollapse: 'collapse', minWidth: 680 },
	th: { padding: '12px 16px', textAlign: 'left', color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', borderBottom: '1px solid #e2e8f0' },
	td: { padding: '14px 16px', color: '#334155', fontSize: 13, borderBottom: '1px solid #f1f5f9' },
	statusSelect: { padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 5, background: '#fff', textTransform: 'capitalize' },
	empty: { padding: 28, textAlign: 'center', color: '#64748b', fontSize: 13 },
	error: { marginBottom: 14, padding: '12px 14px', color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, fontSize: 13 },
	overlay: { position: 'fixed', inset: 0, zIndex: 1000, display: 'grid', placeItems: 'center', padding: 20, background: 'rgba(15,23,42,0.45)' },
	dialog: { width: 'min(100%, 480px)', maxHeight: '90vh', overflowY: 'auto', padding: 22, background: '#fff', borderRadius: 8, boxShadow: '0 20px 60px rgba(15,23,42,0.2)' },
	dialogTitle: { margin: '0 0 18px', color: '#0f172a', fontSize: 18 },
	form: { display: 'grid', gap: 14 },
	formRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
	fieldLabel: { display: 'grid', gap: 6, color: '#475569', fontSize: 12, fontWeight: 600 },
	input: { width: '100%', boxSizing: 'border-box', minHeight: 38, padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 5, font: 'inherit', color: '#0f172a' },
	dialogActions: { display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
};


