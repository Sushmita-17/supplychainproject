import { useEffect, useRef, useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell,
  Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import API from '../utils/api';

const COLORS = ['#3b82f6','#10b981','#8b5cf6','#f59e0b','#ef4444','#06b6d4','#ec4899'];


const n  = v => Number(v) || 0;
const fmt  = v => `$${n(v).toLocaleString('en',{maximumFractionDigits:0})}`;
const fmtK = v => n(v) >= 1000 ? `$${(n(v)/1000).toFixed(1)}K` : fmt(v);

// ─── AI engine (pure function, no API call needed) ──────────────────────
function runAIForecast(data) {
  const reorder  = data?.reorder_needed || [];
  const monthly  = data?.monthly_trend  || [];
  const bycat    = data?.by_category    || [];
  const byseason = data?.by_season      || [];
  const topProds = data?.top_products   || [];
  const health   = data?.stock_health   || {};

  const insights = [], recommendations = [], alerts = [], predictions = [];

  // 1 ── Stock health
  const total   = n(health.total_products);
  const out     = n(health.out_of_stock);
  const low     = n(health.low_stock);
  const healthy = n(health.healthy_stock);
  const stockScore = total > 0 ? Math.round((healthy / total) * 100) : 100;

  if (out > 0) {
    alerts.push({ level:'critical', icon:'alert', text:`${out} product(s) are completely OUT OF STOCK. Revenue loss is occurring right now.` });
    recommendations.push({ priority:'HIGH', icon:'box', category:'Stock', action:`Immediately place emergency orders for ${out} out-of-stock product(s) to prevent further revenue loss.` });
  }
  if (low > 0) {
    alerts.push({ level:'warning', icon:'warning', text:`${low} product(s) are running low and will stock out within days if not reordered.` });
    recommendations.push({ priority:'HIGH', icon:'refresh', category:'Stock', action:`Reorder ${low} low-stock product(s) now. Average lead time is 7 days — act before stockout.` });
  }
  if (reorder.length === 0) {
    insights.push({ type:'success', icon:'check', title:'Stock Health Excellent', text:`All ${total} products are above reorder points. Stock health score: ${stockScore}%.` });
  }

  // 2 ── Revenue trend & growth
  let growthRate = 0, nextMonthRev = 0, nextMonthProfit = 0;
  if (monthly.length >= 3) {
    const last3 = monthly.slice(-3);
    const prev3 = monthly.slice(-6, -3);
    const lastAvg = last3.reduce((a,m) => a + n(m.revenue), 0) / last3.length;
    const prevAvg = prev3.length ? prev3.reduce((a,m) => a + n(m.revenue), 0) / prev3.length : lastAvg;
    growthRate = prevAvg > 0 ? ((lastAvg - prevAvg) / prevAvg) * 100 : 0;

    const lastRev    = n(monthly[monthly.length-1]?.revenue);
    const lastProfit = n(monthly[monthly.length-1]?.profit);
    nextMonthRev    = lastRev    * (1 + growthRate / 100);
    nextMonthProfit = lastProfit * (1 + growthRate / 100);

    if (growthRate > 20) {
      insights.push({ type:'success', icon:'rocket', title:'Exceptional Growth', text:`Revenue surged ${growthRate.toFixed(1)}% in the last quarter. Your business is in high-growth mode.` });
      recommendations.push({ priority:'HIGH', icon:'trending', category:'Growth', action:`Revenue growing at ${growthRate.toFixed(1)}%. Scale up inventory by 30-40% to capitalise on demand surge.` });
    } else if (growthRate > 10) {
      insights.push({ type:'success', icon:'trending', title:'Strong Revenue Growth', text:`Revenue grew ${growthRate.toFixed(1)}% in the last 3 months. Healthy upward trajectory.` });
      recommendations.push({ priority:'MEDIUM', icon:'dollar', category:'Growth', action:`Sustain ${growthRate.toFixed(1)}% growth by increasing top-category stock levels by 20%.` });
    } else if (growthRate > 0) {
      insights.push({ type:'info', icon:'chart', title:'Steady Growth', text:`Revenue growing at ${growthRate.toFixed(1)}%. Stable business performance.` });
    } else if (growthRate < -15) {
      insights.push({ type:'danger', icon:'down', title:'Revenue Declining Sharply', text:`Revenue fell ${Math.abs(growthRate).toFixed(1)}% in the last quarter. Immediate action required.` });
      alerts.push({ level:'critical', icon:'down', text:`Revenue declined ${Math.abs(growthRate).toFixed(1)}%. Consider promotions, pricing review, or new product lines.` });
      recommendations.push({ priority:'HIGH', icon:'target', category:'Revenue', action:`Launch immediate promotional campaigns with 10-15% discounts to recover declining revenue.` });
    } else if (growthRate < 0) {
      insights.push({ type:'warning', icon:'down', title:'Revenue Slightly Declining', text:`Revenue dipped ${Math.abs(growthRate).toFixed(1)}%. Monitor closely and investigate root cause.` });
      recommendations.push({ priority:'MEDIUM', icon:'target', category:'Revenue', action:`Revenue slightly declining. Review pricing strategy and customer retention programs.` });
    }

    predictions.push({
      label:'Next Month Revenue', icon:'dollar',
      value:`$${Math.round(nextMonthRev).toLocaleString()}`,
      change:`${growthRate > 0 ? '+' : ''}${growthRate.toFixed(1)}%`,
      color: growthRate >= 0 ? '#10b981' : '#ef4444',
    });
    predictions.push({
      label:'Next Month Profit', icon:'trending',
      value:`$${Math.round(nextMonthProfit).toLocaleString()}`,
      change:`${growthRate > 0 ? '+' : ''}${growthRate.toFixed(1)}%`,
      color:'#3b82f6',
    });
  }

  // 3 ── Category intelligence
  if (bycat.length > 0) {
    const top = bycat[0], bottom = bycat[bycat.length-1];
    const totalUnits = bycat.reduce((a,c) => a + n(c.units_sold), 0);
    const pct = totalUnits > 0 ? ((n(top.units_sold)/totalUnits)*100).toFixed(0) : 0;
    insights.push({ type:'success', icon:'🏆', title:`Top Category: ${top.category}`, text:`"${top.category}" leads with ${top.units_sold} units sold (${pct}% of total) and ${fmt(top.revenue)} revenue.` });
    recommendations.push({ priority:'HIGH', icon:'📦', category:'Inventory', action:`"${top.category}" drives ${pct}% of sales. Ensure 60+ days of stock to prevent lost sales in this category.` });
    if (bycat.length > 1) {
      insights.push({ type:'warning', icon:'📉', title:`Underperforming: ${bottom.category}`, text:`"${bottom.category}" is your weakest category with only ${bottom.units_sold} units sold. Consider promotions.` });
      recommendations.push({ priority:'LOW', icon:'🏷️', category:'Marketing', action:`Run a 15-20% discount campaign on "${bottom.category}" to clear slow-moving stock and improve cash flow.` });
    }
    predictions.push({
      label:`${top.category} Next Quarter`, icon:'🏷️',
      value:`${Math.round(n(top.units_sold) * (1 + growthRate/100))} units`,
      change:`${growthRate > 0 ? '+' : ''}${growthRate.toFixed(1)}%`,
      color:'#8b5cf6',
    });
  }

  // 4 ── Seasonal intelligence
  if (byseason.length > 0) {
    const peak = byseason[0], offpeak = byseason[byseason.length-1];
    const multiplier = n(offpeak.units_sold) > 0 ? (n(peak.units_sold)/n(offpeak.units_sold)).toFixed(1) : '∞';
    insights.push({ type:'info', icon:'thermometer', title:`Peak Season: ${peak.season}`, text:`"${peak.season}" is your peak season — ${multiplier}x more demand than "${offpeak.season}". Plan procurement well in advance.` });
    recommendations.push({ priority:'MEDIUM', icon:'calendar', category:'Planning', action:`Build 45-60 days of safety stock before "${peak.season}" season to handle ${multiplier}x demand surge.` });
    predictions.push({ label:`${peak.season} Season Demand`, icon:'thermometer', value:`${peak.units_sold} units`, change:`${multiplier}x peak`, color:'#f59e0b' });
  }

  // 5 ── Star product
  if (topProds.length > 0) {
    const star = topProds[0];
    insights.push({ type:'success', icon:'star', title:`Star Product: ${star.name}`, text:`"${star.name}" is your best seller with ${star.units_sold} units and ${fmt(star.revenue)} revenue.` });
    recommendations.push({ priority:'HIGH', icon:'star', category:'Stock', action:`Keep "${star.name}" stocked at 2x normal levels. A stockout on your star product causes disproportionate revenue loss.` });
  }

  // 6 ── Reorder investment
  if (reorder.length > 0) {
    const totalInvest = reorder.reduce((a,r) => a + (n(r.cost) * n(r.suggested_reorder_qty)), 0);
    const totalShortage = reorder.reduce((a,r) => a + n(r.shortage), 0);
    recommendations.push({ priority:'HIGH', icon:'$', category:'Finance', action:`Total reorder investment required: ${fmt(totalInvest)} to cover ${totalShortage} units shortage across ${reorder.length} products.` });
    predictions.push({ label:'Required Reorder Budget', icon:'down', value:fmt(totalInvest), change:`${reorder.length} products`, color:'#ef4444' });
  }

  // ── AI Score ──
  let score = 60;
  score += Math.min(stockScore * 0.2, 20);
  if (growthRate > 10) score += 15;
  else if (growthRate > 0) score += 8;
  else if (growthRate < -10) score -= 15;
  else if (growthRate < 0) score -= 5;
  if (out > 0) score -= 15;
  if (low > 0) score -= 5;
  score = Math.min(100, Math.max(0, Math.round(score)));

  const scoreLabel = score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : 'Needs Attention';
  const scoreColor = score >= 80 ? '#10b981' : score >= 60 ? '#3b82f6' : score >= 40 ? '#f59e0b' : '#ef4444';

  return { insights, recommendations, alerts, predictions, score, scoreLabel, scoreColor, growthRate: growthRate.toFixed(1), stockScore, nextMonthRev, nextMonthProfit };
}

// ══════════════════════════════════════════════
//  COMPONENT
// ══════════════════════════════════════════════
export default function Forecast() {
  const [data, setData]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [aiResult, setAiResult]   = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [animTick, setAnimTick]   = useState(0);
  const animRef                   = useRef(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    API.get('/forecast')
      .then(r => {
        console.log('[Forecast] API response:', r.data);
        setData(r.data);
      })
      .catch(err => {
        console.error('[Forecast] API error:', err);
        setError(err?.response?.data?.error || 'Failed to load forecast data');
        setData({ reorder_needed:[], monthly_trend:[], by_category:[], by_season:[], by_location:[], by_store:[], top_products:[], stock_health:{} });
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    animRef.current = setInterval(() => setAnimTick(t => t + 1), 80);
    return () => clearInterval(animRef.current);
  }, []);

  const runAnalysis = () => {
    if (!data) return;
    setAiLoading(true);
    setActiveTab('ai');
    setTimeout(() => { setAiResult(runAIForecast(data)); setAiLoading(false); }, 2000);
  };

  // ── Build forecast chart (historical + 3 predicted months) ──
  const buildChart = () => {
    const monthly = data?.monthly_trend || [];
    if (monthly.length < 2) return [];
    const recent = monthly.slice(-6);
    const rates  = recent.slice(1).map((m,i) => {
      const prev = n(recent[i].revenue);
      const curr = n(m.revenue);
      return prev > 0 ? (curr - prev) / prev : 0;
    });
    const avgRate = rates.length ? rates.reduce((a,r)=>a+r,0)/rates.length : 0.05;
    const chart = recent.map(m => ({ period:m.month, actual:n(m.revenue), profit:n(m.profit) }));
    let lastRev = n(recent[recent.length-1]?.revenue);
    let lastPro = n(recent[recent.length-1]?.profit);
    for (let i = 1; i <= 3; i++) {
      lastRev *= (1 + avgRate);
      lastPro *= (1 + avgRate);
      chart.push({ period:`+${i}mo`, predicted:Math.round(lastRev), profitForecast:Math.round(lastPro) });
    }
    return chart;
  };

  if (loading) return (
    <div style={s.loadingBox}>
      <div style={s.spinner}/>
      <div style={{ color:'#64748b', marginTop:16 }}>Loading forecast data...</div>
    </div>
  );

  const forecastChart = buildChart();
  const reorder  = data?.reorder_needed || [];
  const bycat    = data?.by_category    || [];
  const byseason = data?.by_season      || [];
  const monthly  = data?.monthly_trend  || [];
  const topProds = data?.top_products   || [];
  const health   = data?.stock_health   || {};

  const total   = n(health.total_products);
  const out     = n(health.out_of_stock);
  const low     = n(health.low_stock);
  const healthy = n(health.healthy_stock);

  const INSIGHT_BG     = { success:'rgba(16,185,129,0.08)', warning:'rgba(245,158,11,0.08)', danger:'rgba(239,68,68,0.08)', info:'rgba(59,130,246,0.08)' };
  const INSIGHT_BORDER = { success:'rgba(16,185,129,0.25)', warning:'rgba(245,158,11,0.25)', danger:'rgba(239,68,68,0.25)', info:'rgba(59,130,246,0.25)' };
  const INSIGHT_COLOR  = { success:'#10b981', warning:'#f59e0b', danger:'#ef4444', info:'#3b82f6' };
  const PRIORITY_COLOR = { HIGH:'#ef4444', MEDIUM:'#f59e0b', LOW:'#10b981' };
  const CATEGORY_COLOR = { Stock:'#3b82f6', Revenue:'#10b981', Growth:'#8b5cf6', Marketing:'#f59e0b', Planning:'#06b6d4', Finance:'#ef4444', Inventory:'#3b82f6' };

  return (
    <div style={s.page}>

      {/* ── HEADER ── */}
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>Demand Forecast & AI Intelligence</h1>
          <p style={s.sub}>Predictive analytics · Smart recommendations · Real-time insights</p>
        </div>
        <button onClick={runAnalysis} disabled={aiLoading} style={s.aiBtn}>
          {aiLoading ? <><span style={s.btnSpinner}/> Analyzing...</> : 'Run AI Analysis'}
        </button>
      </div>

      {/* ── ERROR BANNER ── */}
      {error && (
        <div style={s.errorBanner}>
          <span>!</span>
          <span style={{ color:'#fca5a5', fontSize:13 }}>{error}</span>
          <button onClick={() => window.location.reload()} style={s.retryBtn}>Retry</button>
        </div>
      )}

      {/* ── TOP KPI STRIP ── */}
      <div style={s.kpiStrip}>
        {[
          { icon:'box', label:'Need Reorder',    val:reorder.length,               color:'#ef4444' },
          { icon:'store', label:'Total Products',  val:total,                         color:'#3b82f6' },
          { icon:'check', label:'Healthy Stock',   val:healthy,                       color:'#10b981' },
          { icon:'warning', label:'Low Stock',       val:low,                           color:'#f59e0b' },
          { icon:'alert', label:'Out of Stock',    val:out,                           color:'#ef4444' },
          { icon:'trophy', label:'Top Category',    val:bycat[0]?.category    || '—',  color:'#8b5cf6' },
          { icon:'thermometer', label:'Peak Season',     val:byseason[0]?.season   || '—',  color:'#06b6d4' },
          { icon:'calendar', label:'Forecast Months', val:'3',                           color:'#f59e0b' },
        ].map(k => (
          <div key={k.label} style={s.kpiItem}>
            <span style={{ fontSize:18 }}>{k.icon}</span>
            <div style={{ ...s.kpiVal, color:k.color }}>{k.val}</div>
            <div style={s.kpiLabel}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* ── TABS ── */}
      <div style={s.tabs}>
        {[
          ['overview', 'Overview'],
          ['forecast', 'Forecast Chart'],
          ['reorder',  'Reorder', reorder.length],
          ['trends',   'Trends'],
          ['products', 'Top Products'],
          ['ai',       'AI Intelligence'],
        ].map(([id, label, count]) => (
          <button key={id} onClick={() => setActiveTab(id)}
            style={{ ...s.tab, ...(activeTab===id ? s.tabActive : {}) }}>
            {label}
            {count > 0 && <span style={s.tabBadge}>{count}</span>}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW TAB ── */}
      {activeTab === 'overview' && (
        <div>
          {/* No-data hint */}
          {monthly.length === 0 && bycat.length === 0 && (
            <div style={s.noDataBanner}>
              <span style={{ fontSize:28 }}>📭</span>
              <div>
                <div style={{ color:'#f1f5f9', fontWeight:600, marginBottom:4 }}>No sales data yet</div>
                <div style={{ color:'#64748b', fontSize:12 }}>Add sales records to see revenue trends and category analytics here.</div>
              </div>
            </div>
          )}

          <div style={s.chartsRow}>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Revenue Trend</h3>
              {monthly.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={[...monthly]}>
                    <defs>
                      <linearGradient id="revG" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="proG" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b"/>
                    <XAxis dataKey="month" tick={{ fill:'#64748b', fontSize:10 }}/>
                    <YAxis tick={{ fill:'#64748b', fontSize:10 }} tickFormatter={fmtK}/>
                    <Tooltip contentStyle={{ background:'#0f172a', border:'1px solid #334155', borderRadius:10 }} formatter={v => fmt(v)}/>
                    <Legend/>
                    <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fill="url(#revG)" name="Revenue"/>
                    <Area type="monotone" dataKey="profit"  stroke="#3b82f6" strokeWidth={2} fill="url(#proG)" name="Profit"/>
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div style={s.emptyChart}>No sales data yet</div>
              )}
            </div>

            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Sales by Category</h3>
              {bycat.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={bycat}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b"/>
                    <XAxis dataKey="category" tick={{ fill:'#64748b', fontSize:11 }}/>
                    <YAxis tick={{ fill:'#64748b', fontSize:10 }}/>
                    <Tooltip contentStyle={{ background:'#0f172a', border:'1px solid #334155', borderRadius:10 }}/>
                    <Bar dataKey="units_sold" name="Units Sold" radius={[4,4,0,0]}>
                      {bycat.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={s.emptyChart}>No category data yet</div>
              )}
            </div>
          </div>

          <div style={s.chartsRow}>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Demand by Season</h3>
              {byseason.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={byseason}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b"/>
                    <XAxis dataKey="season" tick={{ fill:'#64748b', fontSize:11 }}/>
                    <YAxis tick={{ fill:'#64748b', fontSize:10 }}/>
                    <Tooltip contentStyle={{ background:'#0f172a', border:'1px solid #334155', borderRadius:10 }}/>
                    <Bar dataKey="units_sold" name="Units Sold" radius={[4,4,0,0]}>
                      {byseason.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={s.emptyChart}>No season data — add a "season" field to products</div>
              )}
            </div>

            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Stock Health Overview</h3>
              <div style={s.healthGrid}>
                {[
                  { label:'Healthy Stock', val:healthy, color:'#10b981', icon:'check' },
                  { label:'Low Stock',     val:low,     color:'#f59e0b', icon:'warning' },
                  { label:'Out of Stock',  val:out,     color:'#ef4444', icon:'alert' },
                  { label:'Total Items',   val:total,   color:'#3b82f6', icon:'box' },
                ].map(h => (
                  <div key={h.label} style={{ ...s.healthItem, border:`1px solid ${h.color}33` }}>
                    <span style={{ fontSize:24 }}>{h.icon}</span>
                    <div style={{ color:h.color, fontSize:28, fontWeight:800 }}>{h.val}</div>
                    <div style={{ fontSize:11, color:'#64748b' }}>{h.label}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:16 }}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'#64748b', marginBottom:6 }}>
                  <span>Stock Health Score</span>
                  <span style={{ color: total > 0 && (healthy/total)*100 >= 70 ? '#10b981' : '#f59e0b', fontWeight:700 }}>
                    {total > 0 ? Math.round((healthy/total)*100) : 0}%
                  </span>
                </div>
                <div style={s.healthBar}>
                  <div style={{ height:'100%', borderRadius:total===0?10:0, background:'#10b981', width:`${total>0?(healthy/total)*100:0}%`, transition:'width 0.5s' }}/>
                  <div style={{ height:'100%', background:'#f59e0b', width:`${total>0?(low/total)*100:0}%`, transition:'width 0.5s' }}/>
                  <div style={{ height:'100%', borderRadius:'0 10px 10px 0', background:'#ef4444', width:`${total>0?(out/total)*100:0}%`, transition:'width 0.5s' }}/>
                </div>
                <div style={{ display:'flex', gap:16, marginTop:6 }}>
                  {[['#10b981','Healthy'],['#f59e0b','Low'],['#ef4444','Out']].map(([c,l]) => (
                    <div key={l} style={{ display:'flex', alignItems:'center', gap:4, fontSize:10, color:'#64748b' }}>
                      <div style={{ width:8, height:8, borderRadius:'50%', background:c }}/>
                      {l}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── FORECAST CHART TAB ── */}
      {activeTab === 'forecast' && (
        <div>
          <div style={s.chartCard}>
            <div style={s.chartHeaderRow}>
              <div>
                <h3 style={s.chartTitle}>🔮 AI Revenue Forecast — Next 3 Months</h3>
                <p style={{ color:'#64748b', fontSize:12, margin:0 }}>Solid bars = actual data · Lighter bars = AI predicted</p>
              </div>
              <div style={s.forecastLegend}>
                {[['#3b82f6','Actual Revenue'],['#8b5cf6','Predicted Revenue'],['#10b981','Actual Profit'],['#06b6d4','Predicted Profit']].map(([c,l]) => (
                  <div key={l} style={{ display:'flex', alignItems:'center', gap:5, fontSize:11, color:'#94a3b8' }}>
                    <div style={{ width:10, height:10, borderRadius:3, background:c }}/>
                    {l}
                  </div>
                ))}
              </div>
            </div>
            {forecastChart.length > 0 ? (
              <ResponsiveContainer width="100%" height={360}>
                <BarChart data={forecastChart} barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b"/>
                  <XAxis dataKey="period" tick={{ fill:'#64748b', fontSize:11 }}/>
                  <YAxis tick={{ fill:'#64748b', fontSize:10 }} tickFormatter={fmtK}/>
                  <Tooltip contentStyle={{ background:'#0f172a', border:'1px solid #334155', borderRadius:10 }} formatter={v => fmt(v)}/>
                  <Bar dataKey="actual"         fill="#3b82f6" name="Actual Revenue"    radius={[4,4,0,0]}/>
                  <Bar dataKey="predicted"      fill="#8b5cf6" name="Predicted Revenue" radius={[4,4,0,0]} opacity={0.75}/>
                  <Bar dataKey="profit"         fill="#10b981" name="Actual Profit"     radius={[4,4,0,0]}/>
                  <Bar dataKey="profitForecast" fill="#06b6d4" name="Predicted Profit"  radius={[4,4,0,0]} opacity={0.75}/>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={s.emptyChart}>Not enough sales data to build a forecast (need at least 2 months)</div>
            )}
          </div>

          {aiResult ? (
            <div>
              <h3 style={{ ...s.chartTitle, marginBottom:12 }}>📍 AI Predictions</h3>
              <div style={s.predGrid}>
                {aiResult.predictions.map((p,i) => (
                  <div key={i} style={{ ...s.predCard, border:`1px solid ${p.color}33` }}>
                    <div style={{ fontSize:24, marginBottom:8 }}>{p.icon}</div>
                    <div style={{ color:p.color, fontSize:20, fontWeight:800 }}>{p.value}</div>
                    <div style={{ color:'#94a3b8', fontSize:12, margin:'4px 0' }}>{p.label}</div>
                    <div style={{ color:p.color, fontSize:11, fontWeight:600 }}>{p.change}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={s.runAiHint}>
              <span style={{ fontSize:20 }}>i</span>
              <span style={{ color:'#64748b', fontSize:13 }}>Run AI Analysis to see detailed predictions and recommendations</span>
              <button onClick={runAnalysis} style={s.hintBtn}>Run Now</button>
            </div>
          )}
        </div>
      )}

      {/* ── REORDER TAB ── */}
      {activeTab === 'reorder' && (
        <div style={s.chartCard}>
          <div style={s.chartHeaderRow}>
            <h3 style={s.chartTitle}>Reorder Required — {reorder.length} Products</h3>
            {reorder.length > 0 && (
              <div style={s.reorderTotal}>
                Total Investment: <b style={{ color:'#ef4444' }}>{fmt(reorder.reduce((a,r)=>a+(n(r.cost)*n(r.suggested_reorder_qty)),0))}</b>
              </div>
            )}
          </div>
          {reorder.length === 0 ? (
            <div style={s.emptyBox}>
              <div style={{ fontSize:48, marginBottom:12 }}>check</div>
              <div style={{ color:'#10b981', fontSize:15, fontWeight:600 }}>All products are well stocked!</div>
              <div style={{ color:'#64748b', fontSize:12, marginTop:4 }}>No reorders needed at this time.</div>
            </div>
          ) : (
            <div style={{ overflowX:'auto' }}>
              <table style={s.table}>
                <thead><tr>
                  {['SKU','Product','Category','Stock','Reorder Point','Shortage','Avg Sales/Mo','Suggested Qty','Est. Cost','Status'].map(h =>
                    <th key={h} style={s.th}>{h}</th>
                  )}
                </tr></thead>
                <tbody>
                  {reorder.map((item,idx) => (
                    <tr key={item.id || idx} style={s.tr}>
                      <td style={{ ...s.td, fontFamily:'monospace', color:'#64748b', fontSize:11 }}>{item.sku}</td>
                      <td style={{ ...s.td, fontWeight:600, color:'#f1f5f9' }}>{item.name}</td>
                      <td style={s.td}><span style={s.catBadge}>{item.category}</span></td>
                      <td style={{ ...s.td, color:n(item.stock_quantity)===0?'#ef4444':'#f59e0b', fontWeight:700 }}>{item.stock_quantity}</td>
                      <td style={s.td}>{item.reorder_point}</td>
                      <td style={{ ...s.td, color:'#ef4444', fontWeight:600 }}>-{item.shortage}</td>
                      <td style={s.td}>{Number(n(item.avg_monthly_sales)).toFixed(0)}</td>
                      <td style={{ ...s.td, color:'#10b981', fontWeight:700 }}>{item.suggested_reorder_qty}</td>
                      <td style={{ ...s.td, color:'#f1f5f9', fontWeight:600 }}>{fmt(n(item.cost)*n(item.suggested_reorder_qty))}</td>
                      <td style={s.td}>
                        <span style={{ ...s.statusBadge, background:n(item.stock_quantity)===0?'rgba(239,68,68,0.15)':'rgba(245,158,11,0.15)', color:n(item.stock_quantity)===0?'#ef4444':'#f59e0b' }}>
                          {n(item.stock_quantity)===0 ? 'Out' : 'Low'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TRENDS TAB ── */}
      {activeTab === 'trends' && (
        <div>
          <div style={s.chartCard}>
            <h3 style={s.chartTitle}>Monthly Revenue & Profit Trend</h3>
            {monthly.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={[...monthly]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b"/>
                  <XAxis dataKey="month" tick={{ fill:'#64748b', fontSize:11 }}/>
                  <YAxis tick={{ fill:'#64748b', fontSize:10 }} tickFormatter={fmtK}/>
                  <Tooltip contentStyle={{ background:'#0f172a', border:'1px solid #334155', borderRadius:10 }} formatter={v => fmt(v)}/>
                  <Legend/>
                  <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} dot={{ fill:'#10b981', r:4 }} name="Revenue"/>
                  <Line type="monotone" dataKey="profit"  stroke="#3b82f6" strokeWidth={2.5} dot={{ fill:'#3b82f6', r:4 }} name="Profit"/>
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div style={s.emptyChart}>No sales data yet</div>
            )}
          </div>
          <div style={s.chartsRow}>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Revenue by Category</h3>
              {bycat.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={bycat}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b"/>
                    <XAxis dataKey="category" tick={{ fill:'#64748b', fontSize:10 }}/>
                    <YAxis tick={{ fill:'#64748b', fontSize:10 }} tickFormatter={fmtK}/>
                    <Tooltip contentStyle={{ background:'#0f172a', border:'1px solid #334155', borderRadius:10 }} formatter={v => fmt(v)}/>
                    <Bar dataKey="revenue" name="Revenue" radius={[4,4,0,0]}>
                      {bycat.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={s.emptyChart}>No category data</div>
              )}
            </div>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Revenue by Season</h3>
              {byseason.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={byseason}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b"/>
                    <XAxis dataKey="season" tick={{ fill:'#64748b', fontSize:11 }}/>
                    <YAxis tick={{ fill:'#64748b', fontSize:10 }} tickFormatter={fmtK}/>
                    <Tooltip contentStyle={{ background:'#0f172a', border:'1px solid #334155', borderRadius:10 }} formatter={v => fmt(v)}/>
                    <Bar dataKey="revenue" name="Revenue" radius={[4,4,0,0]}>
                      {byseason.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={s.emptyChart}>No season data — add "season" field to products</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TOP PRODUCTS TAB ── */}
      {activeTab === 'products' && (
        <div>
          <div style={s.chartsRow}>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Top Products by Units Sold</h3>
              {topProds.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={topProds.slice(0,8)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false}/>
                    <XAxis type="number" tick={{ fill:'#64748b', fontSize:10 }}/>
                    <YAxis type="category" dataKey="name" tick={{ fill:'#94a3b8', fontSize:9 }} width={120}/>
                    <Tooltip contentStyle={{ background:'#0f172a', border:'1px solid #334155', borderRadius:10 }}/>
                    <Bar dataKey="units_sold" name="Units Sold" radius={[0,4,4,0]}>
                      {topProds.slice(0,8).map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={s.emptyChart}>No product sales data yet</div>
              )}
            </div>
            <div style={s.chartCard}>
              <h3 style={s.chartTitle}>Top Products by Revenue</h3>
              {topProds.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={topProds.slice(0,8)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false}/>
                    <XAxis type="number" tick={{ fill:'#64748b', fontSize:10 }} tickFormatter={fmtK}/>
                    <YAxis type="category" dataKey="name" tick={{ fill:'#94a3b8', fontSize:9 }} width={120}/>
                    <Tooltip contentStyle={{ background:'#0f172a', border:'1px solid #334155', borderRadius:10 }} formatter={v => fmt(v)}/>
                    <Bar dataKey="revenue" name="Revenue" radius={[0,4,4,0]}>
                      {topProds.slice(0,8).map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div style={s.emptyChart}>No product revenue data yet</div>
              )}
            </div>
          </div>
          <div style={s.chartCard}>
            <h3 style={s.chartTitle}>Product Performance Table</h3>
            <table style={s.table}>
              <thead><tr>
                {['Rank','SKU','Product','Category','Stock','Units Sold','Revenue','Profit'].map(h =>
                  <th key={h} style={s.th}>{h}</th>
                )}
              </tr></thead>
              <tbody>
                {topProds.map((p,i) => (
                  <tr key={p.id||i} style={s.tr}>
                    <td style={s.td}>
                      <div style={{ ...s.rankBadge, background:i===0?'#f59e0b':i===1?'#94a3b8':i===2?'#cd7c2f':'#334155' }}>#{i+1}</div>
                    </td>
                    <td style={{ ...s.td, fontFamily:'monospace', fontSize:11, color:'#64748b' }}>{p.sku}</td>
                    <td style={{ ...s.td, fontWeight:600, color:'#f1f5f9' }}>{p.name}</td>
                    <td style={s.td}><span style={s.catBadge}>{p.category}</span></td>
                    <td style={{ ...s.td, color:n(p.stock_quantity)<=n(p.reorder_point)?'#f59e0b':'#10b981', fontWeight:600 }}>{p.stock_quantity}</td>
                    <td style={s.td}>{p.units_sold || 0}</td>
                    <td style={{ ...s.td, color:'#10b981', fontWeight:600 }}>{fmt(p.revenue)}</td>
                    <td style={{ ...s.td, color:'#3b82f6', fontWeight:600 }}>{fmt(p.profit)}</td>
                  </tr>
                ))}
                {topProds.length === 0 && <tr><td colSpan={8} style={{ ...s.td, textAlign:'center', color:'#475569', padding:30 }}>No product data yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── AI INTELLIGENCE TAB ── */}
      {activeTab === 'ai' && (
        <div>
          {aiLoading && (
            <div style={s.aiLoadBox}>
              <div style={s.aiSpinner}/>
              <div style={{ color:'#a78bfa', fontSize:15, fontWeight:600, marginTop:20 }}>🤖 AI Intelligence Engine Running...</div>
              <div style={{ color:'#64748b', fontSize:12, marginTop:8 }}>Analyzing stock levels · Revenue trends · Seasonal patterns · Product performance</div>
              <div style={s.aiProgressBar}>
                <div style={{ ...s.aiProgressFill, width:`${(animTick % 100)}%` }}/>
              </div>
            </div>
          )}

          {!aiLoading && !aiResult && (
            <div style={s.aiPromptBox}>
              <div style={{ fontSize:72, marginBottom:16 }}>🤖</div>
              <h2 style={{ color:'#f1f5f9', margin:'0 0 8px' }}>AI Demand Intelligence</h2>
              <p style={{ color:'#64748b', maxWidth:500, textAlign:'center', lineHeight:1.7, marginBottom:28 }}>
                Analyze your entire supply chain with AI. Get stock health scores, revenue predictions, demand forecasts, seasonal insights, and prioritized action recommendations — all based on your real data.
              </p>
              <button onClick={runAnalysis} style={s.bigAiBtn}>🚀 Launch AI Analysis</button>
            </div>
          )}

          {!aiLoading && aiResult && (
            <div>
              {/* Score banner */}
              <div style={{ ...s.scoreBanner, borderColor: aiResult.scoreColor+'44' }}>
                <div style={s.scoreLeft}>
                  <div style={{ fontSize:11, color:'#64748b', marginBottom:6, letterSpacing:'0.1em', textTransform:'uppercase' }}>AI Supply Chain Health Score</div>
                  <div style={{ fontSize:56, fontWeight:900, color:aiResult.scoreColor, lineHeight:1 }}>{aiResult.score}</div>
                  <div style={{ fontSize:13, color:aiResult.scoreColor, fontWeight:600, marginTop:4 }}>{aiResult.scoreLabel}</div>
                </div>
                <div style={s.scoreMetrics}>
                  {[
                    { label:'Growth Rate',   val:`${aiResult.growthRate}%`,                                color:Number(aiResult.growthRate)>=0?'#10b981':'#ef4444' },
                    { label:'Stock Health',  val:`${aiResult.stockScore}%`,                               color:aiResult.stockScore>=70?'#10b981':'#f59e0b' },
                    { label:'Need Reorder',  val:`${reorder.length}`,                                     color:reorder.length===0?'#10b981':'#ef4444' },
                    { label:'Next Mo. Rev.', val:`$${Math.round(aiResult.nextMonthRev).toLocaleString()}`, color:'#3b82f6' },
                  ].map(m => (
                    <div key={m.label} style={s.scoreMetric}>
                      <div style={{ color:m.color, fontSize:18, fontWeight:700 }}>{m.val}</div>
                      <div style={{ color:'#64748b', fontSize:11 }}>{m.label}</div>
                    </div>
                  ))}
                </div>
                <button onClick={runAnalysis} style={s.rerunBtn}>🔄 Re-run</button>
              </div>

              {/* Alerts */}
              {aiResult.alerts.length > 0 && (
                <div style={s.alertsSection}>
                  <h3 style={{ color:'#ef4444', fontSize:14, margin:'0 0 10px', display:'flex', alignItems:'center', gap:8 }}>🚨 Critical Alerts</h3>
                  {aiResult.alerts.map((a,i) => (
                    <div key={i} style={{ ...s.alertItem, background:a.level==='critical'?'rgba(239,68,68,0.08)':'rgba(245,158,11,0.08)', border:`1px solid ${a.level==='critical'?'rgba(239,68,68,0.3)':'rgba(245,158,11,0.3)'}` }}>
                      <span style={{ fontSize:20 }}>{a.icon}</span>
                      <span style={{ fontSize:13, color:a.level==='critical'?'#fca5a5':'#fde68a' }}>{a.text}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Predictions */}
              {aiResult.predictions.length > 0 && (
                <div style={{ marginBottom:24 }}>
                  <h3 style={s.sectionTitle}>AI Predictions</h3>
                  <div style={s.predGrid}>
                    {aiResult.predictions.map((p,i) => (
                      <div key={i} style={{ ...s.predCard, border:`1px solid ${p.color}33`, background:`${p.color}08` }}>
                        <span style={{ fontSize:24 }}>{p.icon}</span>
                        <div style={{ color:p.color, fontSize:18, fontWeight:800, margin:'6px 0 2px' }}>{p.value}</div>
                        <div style={{ color:'#94a3b8', fontSize:11, marginBottom:4 }}>{p.label}</div>
                        <div style={{ color:p.color, fontSize:11, fontWeight:600 }}>{p.change}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Insights */}
              <h3 style={{ ...s.sectionTitle, marginBottom:12 }}>📊 AI Insights</h3>
              <div style={s.insightsGrid}>
                {aiResult.insights.map((ins,i) => (
                  <div key={i} style={{ ...s.insightCard, background:INSIGHT_BG[ins.type], border:`1px solid ${INSIGHT_BORDER[ins.type]}` }}>
                    <div style={s.insightHead}>
                      <span style={{ fontSize:20 }}>{ins.icon}</span>
                      <span style={{ ...s.insightTitle, color:INSIGHT_COLOR[ins.type] }}>{ins.title}</span>
                    </div>
                    <p style={s.insightText}>{ins.text}</p>
                  </div>
                ))}
              </div>

              {/* Recommendations */}
              <h3 style={{ ...s.sectionTitle, margin:'24px 0 12px' }}>💡 Prioritized Recommendations</h3>
              <div style={s.recList}>
                {aiResult.recommendations.map((rec,i) => (
                  <div key={i} style={s.recItem}>
                    <div style={{ ...s.recPriority, background:PRIORITY_COLOR[rec.priority]+'22', color:PRIORITY_COLOR[rec.priority] }}>{rec.priority}</div>
                    <div style={{ ...s.recCategory, background:(CATEGORY_COLOR[rec.category]||'#64748b')+'22', color:CATEGORY_COLOR[rec.category]||'#94a3b8' }}>{rec.category}</div>
                    <span style={{ fontSize:18 }}>{rec.icon}</span>
                    <span style={s.recText}>{rec.action}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const s = {
  page:{fontFamily:'Inter,sans-serif'},
  loadingBox:{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:400},
  spinner:{width:36,height:36,border:'3px solid #334155',borderTopColor:'#7c3aed',borderRadius:'50%',animation:'spin 0.8s linear infinite'},
  header:{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:20},
  h1:{fontSize:22,fontWeight:700,color:'#f1f5f9',margin:'0 0 4px'},
  sub:{fontSize:13,color:'#64748b',margin:0},
  aiBtn:{display:'flex',alignItems:'center',gap:8,padding:'10px 20px',borderRadius:10,border:'none',background:'linear-gradient(135deg,#7c3aed,#3b82f6)',color:'#fff',fontSize:13,fontWeight:600,cursor:'pointer',boxShadow:'0 0 20px rgba(124,58,237,0.3)'},
  btnSpinner:{width:14,height:14,border:'2px solid rgba(255,255,255,0.3)',borderTopColor:'#fff',borderRadius:'50%',animation:'spin 0.8s linear infinite'},
  errorBanner:{display:'flex',alignItems:'center',gap:12,background:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.25)',borderRadius:10,padding:'12px 16px',marginBottom:16},
  retryBtn:{marginLeft:'auto',padding:'5px 12px',borderRadius:7,border:'1px solid rgba(239,68,68,0.4)',background:'transparent',color:'#fca5a5',cursor:'pointer',fontSize:12},
  noDataBanner:{display:'flex',alignItems:'center',gap:16,background:'rgba(59,130,246,0.06)',border:'1px solid rgba(59,130,246,0.2)',borderRadius:10,padding:'16px 20px',marginBottom:20},
  kpiStrip:{display:'grid',gridTemplateColumns:'repeat(8,1fr)',gap:8,marginBottom:20},
  kpiItem:{background:'#1e293b',borderRadius:10,padding:'12px 8px',border:'1px solid #334155',textAlign:'center'},
  kpiVal:{fontSize:16,fontWeight:700,marginTop:4},
  kpiLabel:{fontSize:10,color:'#64748b',marginTop:2},
  tabs:{display:'flex',gap:4,marginBottom:20,borderBottom:'1px solid #334155',flexWrap:'wrap'},
  tab:{padding:'10px 16px',borderRadius:'8px 8px 0 0',border:'1px solid transparent',background:'transparent',color:'#64748b',fontSize:12,cursor:'pointer',display:'flex',alignItems:'center',gap:6,position:'relative',bottom:-1},
  tabActive:{background:'#1e293b',border:'1px solid #334155',borderBottomColor:'#1e293b',color:'#f1f5f9',fontWeight:600},
  tabBadge:{background:'#ef4444',color:'#fff',borderRadius:10,padding:'1px 6px',fontSize:10,fontWeight:700},
  chartsRow:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:20},
  chartCard:{background:'#1e293b',borderRadius:12,padding:20,border:'1px solid #334155',marginBottom:20},
  chartTitle:{fontSize:15,fontWeight:600,color:'#f1f5f9',margin:'0 0 16px'},
  chartHeaderRow:{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:16},
  forecastLegend:{display:'flex',flexDirection:'column',gap:6},
  emptyChart:{display:'flex',alignItems:'center',justifyContent:'center',height:200,color:'#475569',fontSize:13,fontStyle:'italic'},
  healthGrid:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:8},
  healthItem:{borderRadius:10,padding:'14px',textAlign:'center',background:'#0f172a'},
  healthBar:{display:'flex',background:'#334155',borderRadius:10,height:10,overflow:'hidden'},
  table:{width:'100%',borderCollapse:'collapse'},
  th:{padding:'10px 12px',textAlign:'left',fontSize:11,color:'#64748b',fontWeight:600,borderBottom:'1px solid #334155',whiteSpace:'nowrap'},
  tr:{borderBottom:'1px solid rgba(51,65,85,0.4)'},
  td:{padding:'9px 12px',fontSize:12,color:'#cbd5e1'},
  catBadge:{background:'rgba(59,130,246,0.15)',color:'#60a5fa',padding:'2px 8px',borderRadius:10,fontSize:11,fontWeight:600},
  statusBadge:{padding:'3px 10px',borderRadius:10,fontSize:11,fontWeight:600},
  rankBadge:{width:28,height:28,borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:700,color:'#fff'},
  emptyBox:{textAlign:'center',padding:'50px 20px'},
  reorderTotal:{fontSize:13,color:'#94a3b8'},
  runAiHint:{display:'flex',alignItems:'center',gap:12,background:'rgba(124,58,237,0.08)',border:'1px solid rgba(124,58,237,0.2)',borderRadius:10,padding:'14px 18px'},
  hintBtn:{marginLeft:'auto',padding:'7px 16px',borderRadius:8,border:'none',background:'rgba(124,58,237,0.3)',color:'#c4b5fd',cursor:'pointer',fontSize:12,fontWeight:600},
  aiLoadBox:{textAlign:'center',padding:'80px 20px'},
  aiSpinner:{width:56,height:56,border:'4px solid #334155',borderTopColor:'#7c3aed',borderRadius:'50%',animation:'spin 1s linear infinite',margin:'0 auto'},
  aiProgressBar:{width:300,height:4,background:'#334155',borderRadius:10,margin:'20px auto 0',overflow:'hidden'},
  aiProgressFill:{height:'100%',background:'linear-gradient(90deg,#7c3aed,#3b82f6)',borderRadius:10,transition:'width 0.1s'},
  aiPromptBox:{textAlign:'center',padding:'60px 20px',display:'flex',flexDirection:'column',alignItems:'center'},
  bigAiBtn:{padding:'14px 32px',borderRadius:12,border:'none',background:'linear-gradient(135deg,#7c3aed,#3b82f6)',color:'#fff',fontSize:15,fontWeight:700,cursor:'pointer',boxShadow:'0 0 30px rgba(124,58,237,0.4)'},
  scoreBanner:{background:'#1e293b',borderRadius:14,border:'2px solid',padding:24,display:'flex',alignItems:'center',gap:24,marginBottom:20,position:'relative'},
  scoreLeft:{textAlign:'center',minWidth:130},
  scoreMetrics:{flex:1,display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10},
  scoreMetric:{background:'#0f172a',borderRadius:10,padding:'12px',textAlign:'center'},
  rerunBtn:{position:'absolute',top:16,right:16,padding:'6px 14px',borderRadius:8,border:'1px solid #334155',background:'transparent',color:'#94a3b8',cursor:'pointer',fontSize:12},
  alertsSection:{background:'rgba(239,68,68,0.05)',border:'1px solid rgba(239,68,68,0.2)',borderRadius:12,padding:16,marginBottom:20},
  alertItem:{display:'flex',alignItems:'flex-start',gap:12,borderRadius:8,padding:'10px 12px',marginBottom:8},
  predGrid:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))',gap:12,marginBottom:24},
  predCard:{borderRadius:12,padding:'18px',textAlign:'center'},
  sectionTitle:{fontSize:16,fontWeight:700,color:'#f1f5f9',margin:0},
  insightsGrid:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))',gap:14,marginBottom:8},
  insightCard:{borderRadius:12,padding:16},
  insightHead:{display:'flex',alignItems:'center',gap:10,marginBottom:8},
  insightTitle:{fontSize:14,fontWeight:700},
  insightText:{fontSize:13,color:'#94a3b8',margin:0,lineHeight:1.6},
  recList:{display:'flex',flexDirection:'column',gap:10},
  recItem:{display:'flex',alignItems:'center',gap:10,background:'#1e293b',border:'1px solid #334155',borderRadius:10,padding:'14px 16px'},
  recPriority:{padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:700,flexShrink:0},
  recCategory:{padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:600,flexShrink:0},
  recText:{fontSize:13,color:'#cbd5e1',lineHeight:1.5},
};






