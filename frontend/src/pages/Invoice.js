import { FilePlus2, RefreshCw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import API from '../utils/api';

const currency = value => new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
}).format(Number(value) || 0);

const dateLabel = value => value ? new Date(value).toLocaleDateString() : '—';

export default function Invoices() {
	const [invoices, setInvoices] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [reloadKey, setReloadKey] = useState(0);
	const [query, setQuery] = useState('');
	const [statusFilter, setStatusFilter] = useState('all');
	const [showCreate, setShowCreate] = useState(false);
	const [saving, setSaving] = useState(false);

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
	page: { padding: 28, background: '#f8fafc', minHeight: '100vh', fontFamily: "'Inter', -apple-system, sans-serif" },
	header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 22 },
	title: { margin: 0, color: '#0f172a', fontSize: 24, fontWeight: 700 },
	subtitle: { margin: '5px 0 0', color: '#64748b', fontSize: 13 },
	actions: { display: 'flex', gap: 8 },
	primaryButton: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 40, padding: '0 14px', color: '#fff', background: '#2563eb', border: 0, borderRadius: 6, fontSize: 13, fontWeight: 700, cursor: 'pointer' },
	secondaryButton: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 40, padding: '0 14px', color: '#334155', background: '#fff', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' },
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


