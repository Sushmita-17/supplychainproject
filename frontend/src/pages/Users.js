import { RefreshCw, Search, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

const ROLES = ['admin', 'staff', 'supplier', 'customer'];

export default function Users() {
	const { user: currentUser } = useAuth();
	const [users, setUsers] = useState([]);
	const [stats, setStats] = useState({});
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [reloadKey, setReloadKey] = useState(0);
	const [search, setSearch] = useState('');
	const [roleFilter, setRoleFilter] = useState('all');
	const [busyId, setBusyId] = useState(null);

	useEffect(() => {
		let active = true;
		setLoading(true);
		setError('');
		API.get('/users')
			.then(response => {
				if (!active) return;
				setUsers(response.data.items || []);
				setStats(response.data.stats || {});
			})
			.catch(requestError => {
				if (active) setError(requestError.response?.data?.error || 'Could not load users.');
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => { active = false; };
	}, [reloadKey]);

	const filteredUsers = users.filter(account => {
		const text = `${account.username || ''} ${account.full_name || ''} ${account.email || ''}`.toLowerCase();
		return text.includes(search.toLowerCase()) && (roleFilter === 'all' || account.role === roleFilter);
	});

	const setRole = async (account, role) => {
		setBusyId(account.id);
		setError('');
		try {
			await API.put(`/users/${account.id}`, {
				full_name: account.full_name,
				email: account.email,
				phone: account.phone,
				department: account.department,
				position: account.position,
				role,
				is_active: account.is_active,
			});
			setReloadKey(value => value + 1);
		} catch (requestError) {
			setError(requestError.response?.data?.error || 'Could not update the user role.');
		} finally {
			setBusyId(null);
		}
	};

	const setActive = async account => {
		setBusyId(account.id);
		setError('');
		try {
			if (Number(account.is_active) === 1) await API.delete(`/users/${account.id}`);
			else await API.put(`/users/${account.id}/activate`);
			setReloadKey(value => value + 1);
		} catch (requestError) {
			setError(requestError.response?.data?.error || 'Could not update the user status.');
		} finally {
			setBusyId(null);
		}
	};

	return (
		<div style={s.page}>
			<header style={s.header}>
				<div><h1 style={s.title}>Users</h1><p style={s.subtitle}>Manage accounts, roles, and access</p></div>
				<button type="button" style={s.secondaryButton} onClick={() => setReloadKey(value => value + 1)} disabled={loading}><RefreshCw size={16} /> Refresh</button>
			</header>

			{error && <div role="alert" style={s.error}>{error}</div>}

			<section style={s.stats} aria-label="User counts">
				<article style={s.stat}><span>Total users</span><strong>{Number(stats.total) || users.length}</strong></article>
				<article style={s.stat}><span>Active</span><strong>{Number(stats.active) || 0}</strong></article>
				<article style={s.stat}><span>Staff</span><strong>{Number(stats.staff) || 0}</strong></article>
				<article style={s.stat}><span>Suppliers</span><strong>{Number(stats.supplier) || 0}</strong></article>
				<article style={s.stat}><span>Customers</span><strong>{Number(stats.customer) || 0}</strong></article>
			</section>

			<section style={s.toolbar}>
				<label style={s.search}><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name, username, or email" style={s.searchInput} /></label>
				<select value={roleFilter} onChange={event => setRoleFilter(event.target.value)} style={s.select} aria-label="Filter users by role">
					<option value="all">All roles</option>
					{ROLES.map(role => <option key={role} value={role}>{role}</option>)}
				</select>
			</section>

			<section style={s.panel}>
				{loading ? <div style={s.empty}>Loading users...</div> : (
					<div style={s.scroll}>
						<table style={s.table}>
							<thead><tr>{['User', 'Email', 'Role', 'Department', 'Status', 'Actions'].map(label => <th key={label} style={s.th}>{label}</th>)}</tr></thead>
							<tbody>
								{filteredUsers.map(account => {
									const isSelf = Number(account.id) === Number(currentUser?.id);
									const isActive = Number(account.is_active) === 1;
									return (
										<tr key={account.id}>
											<td style={s.td}><span style={s.user}><UserRound size={16} /><span><strong style={s.userName}>{account.full_name || account.username}</strong><small style={s.userId}>{account.username}</small></span></span></td>
											<td style={s.td}>{account.email || '—'}</td>
											<td style={s.td}><select value={account.role} onChange={event => setRole(account, event.target.value)} disabled={busyId === account.id || isSelf} style={s.roleSelect} aria-label={`Role for ${account.username}`}>{ROLES.map(role => <option key={role} value={role}>{role}</option>)}</select></td>
											<td style={s.td}>{account.department || '—'}</td>
											<td style={s.td}><span style={{ ...s.badge, ...(isActive ? s.active : s.inactive) }}>{isActive ? 'Active' : 'Inactive'}</span></td>
											<td style={s.td}><button type="button" onClick={() => setActive(account)} disabled={busyId === account.id || isSelf} style={s.actionButton}>{busyId === account.id ? 'Saving...' : isActive ? 'Deactivate' : 'Activate'}</button></td>
										</tr>
									);
								})}
								{!filteredUsers.length && <tr><td colSpan={6} style={s.empty}>{users.length ? 'No users match these filters.' : 'No users found.'}</td></tr>}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</div>
	);
}

const s = {
	page: { padding: '20px 24px 32px', background: '#f3f5f7', minHeight: '100%' },
	header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 18, paddingBottom: 14, borderBottom: '1px solid #d8dee6' },
	title: { margin: 0, color: '#10202e', fontSize: 20, fontWeight: 700 },
	subtitle: { margin: '4px 0 0', color: '#667788', fontSize: 12 },
	secondaryButton: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 34, padding: '0 12px', color: '#162330', background: '#fff', border: '1px solid #c4cdd6', borderRadius: 3, fontSize: 12, fontWeight: 600, cursor: 'pointer' },
	stats: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 14 },
	stat: { display: 'grid', gap: 8, padding: 14, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 7, color: '#64748b', fontSize: 12 },
	toolbar: { display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 14 },
	search: { display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 280px', padding: '0 10px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#64748b' },
	searchInput: { width: '100%', minHeight: 38, border: 0, outline: 0, fontSize: 13, color: '#0f172a' },
	select: { minHeight: 40, padding: '0 10px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#334155' },
	panel: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' },
	scroll: { overflowX: 'auto' },
	table: { width: '100%', minWidth: 860, borderCollapse: 'collapse' },
	th: { padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', borderBottom: '1px solid #e2e8f0' },
	td: { padding: '12px 14px', color: '#334155', fontSize: 13, borderBottom: '1px solid #f1f5f9' },
	user: { display: 'flex', alignItems: 'center', gap: 8, color: '#2563eb' },
	userName: { color: '#0f172a', fontWeight: 700 },
	userId: { display: 'block', marginTop: 3, color: '#64748b', fontSize: 11 },
	roleSelect: { padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 5, background: '#fff', textTransform: 'capitalize' },
	badge: { display: 'inline-flex', padding: '4px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700 },
	active: { color: '#047857', background: '#d1fae5' },
	inactive: { color: '#b91c1c', background: '#fee2e2' },
	actionButton: { padding: '7px 10px', border: '1px solid #cbd5e1', borderRadius: 5, background: '#fff', color: '#334155', cursor: 'pointer' },
	empty: { padding: 26, textAlign: 'center', color: '#64748b', fontSize: 13 },
	error: { marginBottom: 14, padding: '12px 14px', color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, fontSize: 13 },
};