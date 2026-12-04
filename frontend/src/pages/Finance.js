import { Download, RefreshCw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import API from '../utils/api';

const formatMoney = (value, compact = true) => new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	notation: compact ? 'compact' : 'standard',
	maximumFractionDigits: compact ? 1 : 2,
}).format(Number(value) || 0);

const formatCount = value => new Intl.NumberFormat('en-US').format(Number(value) || 0);

function Metric({ label, value, detail, color }) {
	return (
		<article style={{ ...s.metric, borderTopColor: color }}>
			<div style={s.metricLabel}>{label}</div>
			<div style={s.metricValue}>{value}</div>
			<div style={s.metricDetail}>{detail}</div>
		</article>
	);
}

export default function Finance() {
	const [data, setData] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [reloadKey, setReloadKey] = useState(0);
	const [exporting, setExporting] = useState(false);
	const [analyzing, setAnalyzing] = useState(false);
	const [analysis, setAnalysis] = useState('');
	const [aiCommentary, setAiCommentary] = useState('');
	const [analysisError, setAnalysisError] = useState('');
	const [analysisModel, setAnalysisModel] = useState('gemma3:1b');

	useEffect(() => {
		let active = true;
		setLoading(true);
		setError('');
		API.get('/finance/summary')
			.then(response => {
				if (active) {
					setData(response.data);
					setAnalysisModel(response.data.analysis_model || 'gemma3:1b');
				}
			})
			.catch(requestError => {
				if (active) setError(requestError.response?.data?.error || 'Could not load financial data.');
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => { active = false; };
	}, [reloadKey]);

	const downloadReport = async () => {
		setExporting(true);
		try {
			const response = await API.get('/finance/export-csv', { responseType: 'blob' });
			const url = URL.createObjectURL(new Blob([response.data], { type: 'text/csv' }));
			const link = document.createElement('a');
			link.href = url;
			link.download = 'financial_report.csv';
			link.click();
			URL.revokeObjectURL(url);
		} catch (requestError) {
			setError(requestError.response?.data?.error || 'Could not export the financial report.');
		} finally {
			setExporting(false);
		}
	};

	const runAnalysis = async () => {
		setAnalyzing(true);
		setAnalysis('');
		setAiCommentary('');
		setAnalysisError('');
		try {
			const response = await API.post('/finance/ai-analysis', {});
			setAnalysisModel(response.data.model || analysisModel);
			setAnalysis(response.data.analysis || 'No analysis was returned.');
			setAiCommentary(response.data.ai_commentary || '');
		} catch (requestError) {
			setAnalysisError(requestError.response?.data?.error || 'Finance analysis is unavailable.');
		} finally {
			setAnalyzing(false);
		}
	};

	const totals = data?.totals || {};
	const revenue = Number(totals.total_revenue) || 0;
	const profit = Number(totals.total_profit) || 0;
	const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

	return (
		<div style={s.page}>
			<header style={s.header}>
				<div>
					<h1 style={s.title}>Finance</h1>
					<p style={s.subtitle}>Revenue, profit, and transaction performance</p>
				</div>
				<div style={s.actions}>
					<button type="button" onClick={() => setReloadKey(value => value + 1)} style={s.secondaryButton} disabled={loading}>
						<RefreshCw size={16} /> Refresh
					</button>
					<button type="button" onClick={downloadReport} style={s.primaryButton} disabled={exporting || loading}>
						<Download size={16} /> {exporting ? 'Exporting...' : 'Export CSV'}
					</button>
				</div>
			</header>

			{error && <div role="alert" style={s.error}>{error}</div>}
			{loading && <div style={s.notice}>Loading financial data...</div>}

			{!loading && data && (
				<>
					<section style={s.metrics} aria-label="Financial summary">
						<Metric label="Total Revenue" value={formatMoney(revenue)} detail="All recorded transactions" color="#2563eb" />
						<Metric label="Total Profit" value={formatMoney(profit)} detail={`${margin.toFixed(1)}% profit margin`} color="#059669" />
						<Metric label="Transactions" value={formatCount(totals.total_transactions)} detail="Recorded transactions" color="#d97706" />
						<Metric label="Average Order Value" value={formatMoney(totals.avg_order_value, false)} detail="Average transaction value" color="#0891b2" />
					</section>

					<section style={s.charts}>
						<article style={s.panel}>
							<h2 style={s.panelTitle}>Revenue and Profit by Season</h2>
							{data.revenue_trend?.length ? (
								<div style={s.chart}>
									<ResponsiveContainer width="100%" height="100%">
										<BarChart data={data.revenue_trend} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
											<CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
											<XAxis dataKey="period" tick={{ fill: '#64748b', fontSize: 12 }} />
											<YAxis tickFormatter={value => formatMoney(value)} tick={{ fill: '#64748b', fontSize: 11 }} width={76} />
											<Tooltip formatter={value => formatMoney(value, false)} />
											<Legend />
											<Bar dataKey="revenue" name="Revenue" fill="#2563eb" radius={[4, 4, 0, 0]} />
											<Bar dataKey="profit" name="Profit" fill="#10b981" radius={[4, 4, 0, 0]} />
										</BarChart>
									</ResponsiveContainer>
								</div>
							) : <div style={s.empty}>No seasonal data available.</div>}
						</article>

						<article style={s.panel}>
							<h2 style={s.panelTitle}>Revenue by Category</h2>
							{data.top_products?.length ? (
								<div style={s.chart}>
									<ResponsiveContainer width="100%" height="100%">
										<BarChart data={data.top_products} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
											<CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
											<XAxis type="number" tickFormatter={value => formatMoney(value)} tick={{ fill: '#64748b', fontSize: 11 }} />
											<YAxis type="category" dataKey="name" width={64} tick={{ fill: '#64748b', fontSize: 12 }} />
											<Tooltip formatter={value => formatMoney(value, false)} />
											<Bar dataKey="revenue" name="Revenue" fill="#0891b2" radius={[0, 4, 4, 0]} />
										</BarChart>
									</ResponsiveContainer>
								</div>
							) : <div style={s.empty}>No category data available.</div>}
						</article>
					</section>

					<section style={s.analysisPanel}>
						<div style={s.analysisHeader}>
							<div>
								<h2 style={s.panelTitle}>Verified Financial Analysis</h2>
								<p style={s.analysisHint}>Calculated from transaction records. Gemma 3 1B provides separate supplemental commentary.</p>
							</div>
							<button type="button" onClick={runAnalysis} style={s.secondaryButton} disabled={analyzing}>
								<Sparkles size={16} /> {analyzing ? 'Analyzing...' : 'Run Analysis'}
							</button>
						</div>
						{analysisError && <p role="alert" style={s.error}>{analysisError}</p>}
						{analysis && <div style={s.analysisText}>{analysis}</div>}
						{aiCommentary && (
							<details style={s.commentary}>
								<summary>Supplemental Ollama commentary · {analysisModel}</summary>
								<p style={s.commentaryNote}>Model-generated suggestions are not verified financial calculations.</p>
								<div style={s.analysisText}>{aiCommentary}</div>
							</details>
						)}
					</section>
				</>
			)}
		</div>
	);
}

const s = {
	page: { padding: 28, background: '#f8fafc', minHeight: '100vh', fontFamily: "'Inter', -apple-system, sans-serif" },
	header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 24 },
	title: { margin: 0, color: '#0f172a', fontSize: 24, fontWeight: 700 },
	subtitle: { margin: '5px 0 0', color: '#64748b', fontSize: 14 },
	actions: { display: 'flex', gap: 8, flexWrap: 'wrap' },
	primaryButton: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 40, padding: '0 14px', color: '#fff', background: '#2563eb', border: 0, borderRadius: 6, fontSize: 13, fontWeight: 700, cursor: 'pointer' },
	secondaryButton: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 40, padding: '0 14px', color: '#334155', background: '#fff', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' },
	metrics: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 18 },
	metric: { background: '#fff', border: '1px solid #e2e8f0', borderTop: '3px solid', borderRadius: 8, padding: 18, minWidth: 0 },
	metricLabel: { color: '#64748b', fontSize: 13, fontWeight: 600 },
	metricValue: { color: '#0f172a', fontSize: 25, fontWeight: 800, marginTop: 9, overflowWrap: 'anywhere' },
	metricDetail: { color: '#64748b', fontSize: 12, marginTop: 5 },
	charts: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 14, marginBottom: 18 },
	panel: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 18, minWidth: 0 },
	panelTitle: { margin: 0, color: '#0f172a', fontSize: 15, fontWeight: 700 },
	chart: { height: 300, width: '100%', minWidth: 0, marginTop: 16 },
	empty: { display: 'grid', placeItems: 'center', height: 260, color: '#64748b', fontSize: 13 },
	notice: { padding: 24, color: '#64748b', textAlign: 'center' },
	error: { padding: '12px 14px', color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, fontSize: 13 },
	analysisPanel: { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 18 },
	analysisHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
	analysisHint: { margin: '5px 0 0', color: '#64748b', fontSize: 13 },
	analysisText: { marginTop: 16, paddingTop: 16, borderTop: '1px solid #e2e8f0', color: '#334155', fontSize: 14, lineHeight: 1.65, whiteSpace: 'pre-wrap' },
	commentary: { marginTop: 16, paddingTop: 12, borderTop: '1px solid #e2e8f0', color: '#475569', fontSize: 13 },
	commentaryNote: { margin: '10px 0 0', color: '#64748b', fontSize: 12 },
};


