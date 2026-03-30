import axios from 'axios';
import { useEffect, useState } from 'react';
import API from '../utils/api';

function runFinanceAI(data) {
  const insights = [];
  const recommendations = [];
  const alerts = [];

  const trend = data?.revenue_trend || [];
  const totals = data?.totals || {};
  const topProducts = data?.top_products || [];

  const revenue = Number(totals.total_revenue || 0);
  const profit = Number(totals.total_profit || 0);
  const transactions = Number(totals.total_transactions || 0);
  const avgOrder = Number(totals.avg_order_value || 0);
  const margin = revenue > 0 ? ((profit / revenue) * 100) : 0;
  const cost = revenue - profit;

  if (margin >= 30) {
    insights.push({ type:'success', icon:'🏆', title:'Excellent Profit Margin', text:`Your profit margin is ${margin.toFixed(1)}% — well above the 20% industry benchmark. Strong financial health.` });
  } else if (margin >= 20) {
    insights.push({ type:'success', icon:'✅', title:'Healthy Profit Margin', text:`Profit margin of ${margin.toFixed(1)}% is above the 20% industry benchmark. Business is performing well.` });
  } else if (margin >= 10) {
    insights.push({ type:'warning', icon:'⚠️', title:'Moderate Profit Margin', text:`Profit margin of ${margin.toFixed(1)}% is below the 20% benchmark. Consider reducing costs or increasing prices.` });
    recommendations.push({ priority:'HIGH', icon:'💡', text:'Review supplier costs and consider negotiating better rates to improve margins.' });
  } else if (margin > 0) {
    insights.push({ type:'danger', icon:'🚨', title:'Low Profit Margin', text:`Profit margin of only ${margin.toFixed(1)}% is critically low. Immediate cost reduction needed.` });
    alerts.push({ icon:'🚨', text:`Critical: Profit margin is only ${margin.toFixed(1)}%. Review pricing strategy immediately.` });
    recommendations.push({ priority:'HIGH', icon:'💰', text:'Increase product prices by 10-15% or reduce procurement costs to improve profitability.' });
  }

  if (trend.length >= 3) {
    const recent3 = trend.slice(-3);
    const prev3 = trend.slice(-6, -3);
    const recentR = recent3.reduce((a,m) => a + Number(m.revenue||0), 0) / 3;
    const prevR = prev3.length ? prev3.reduce((a,m) => a + Number(m.revenue||0), 0) / prev3.length : recentR;
    const growth = prevR > 0 ? (((recentR - prevR) / prevR) * 100) : 0;

    if (growth > 15) {
      insights.push({ type:'success', icon:'📈', title:'Strong Revenue Growth', text:`Revenue grew ${growth.toFixed(1)}% in the last 3 months. Excellent momentum!` });
      recommendations.push({ priority:'MEDIUM', icon:'📦', text:`Revenue is up ${growth.toFixed(1)}%. Increase inventory levels to meet growing demand.` });
    } else if (growth > 0) {
      insights.push({ type:'info', icon:'📊', title:'Steady Revenue Growth', text:`Revenue is growing at ${growth.toFixed(1)}% — steady positive trend.` });
    } else if (growth < -15) {
      insights.push({ type:'danger', icon:'📉', title:'Revenue Declining Fast', text:`Revenue dropped ${Math.abs(growth).toFixed(1)}% in the last 3 months. Urgent action needed.` });
      alerts.push({ icon:'📉', text:`Revenue declining ${Math.abs(growth).toFixed(1)}%. Consider promotions or new product lines.` });
      recommendations.push({ priority:'HIGH', icon:'🎯', text:'Launch promotional campaigns or discounts to stimulate revenue recovery.' });
    } else {
      insights.push({ type:'warning', icon:'📉', title:'Revenue Slightly Declining', text:`Revenue dipped ${Math.abs(growth).toFixed(1)}%. Monitor closely and consider promotions.` });
    }

    const lastRevenue = Number(trend[trend.length-1]?.revenue || 0);
    const predicted = lastRevenue * (1 + growth / 100);
    const predProfit = predicted * (margin / 100);
    insights.push({ type:'info', icon:'🔮', title:'AI Revenue Forecast', text:`Next month projected revenue: $${predicted.toLocaleString(undefined,{maximumFractionDigits:0})} | Projected profit: $${predProfit.toLocaleString(undefined,{maximumFractionDigits:0})}` });
  }

  const costRatio = revenue > 0 ? ((cost / revenue) * 100) : 0;
  if (costRatio > 80) {
    alerts.push({ icon:'💸', text:`Cost ratio is ${costRatio.toFixed(1)}% of revenue. Only ${(100-costRatio).toFixed(1)}% remains as profit.` });
    recommendations.push({ priority:'HIGH', icon:'✂️', text:'Cost ratio exceeds 80%. Negotiate better supplier prices or find cheaper alternatives.' });
  } else if (costRatio > 60) {
    recommendations.push({ priority:'MEDIUM', icon:'💵', text:`Cost ratio is ${costRatio.toFixed(1)}%. Aim to reduce to below 60% for better profitability.` });
  }

  if (transactions > 0) {
    insights.push({ type:'info', icon:'🧾', title:'Transaction Summary', text:`${transactions} total transactions with average order value of $${avgOrder.toFixed(2)}.` });
    if (avgOrder < 100) {
      recommendations.push({ priority:'MEDIUM', icon:'🛒', text:'Average order value is low. Consider upselling or bundle offers to increase order sizes.' });
    }
  }

  if (topProducts.length > 0) {
    const topP = topProducts[0];
    insights.push({ type:'success', icon:'🏆', title:'Top Revenue Product', text:`"${topP.name}" is your highest revenue product with $${Number(topP.revenue||0).toLocaleString(undefined,{maximumFractionDigits:0})} in sales.` });
    recommendations.push({ priority:'LOW', icon:'📦', text:`Keep "${topP.name}" well stocked — it's your top revenue driver.` });
  }

  let score = 50;
  if (margin >= 30) score += 30;
  else if (margin >= 20) score += 20;
  else if (margin >= 10) score += 10;
  else score -= 10;
  if (trend.length >= 3) {
    const g = ((Number(trend[trend.length-1]?.revenue||0) - Number(trend[0]?.revenue||0)) / (Number(trend[0]?.revenue||1))) * 100;
    if (g > 0) score += 20; else score -= 10;
  }
  score = Math.min(100, Math.max(0, score));

  return { insights, recommendations, alerts, score, margin: margin.toFixed(1), costRatio: costRatio.toFixed(1) };
}

// Helper functions
const fmt = n => `$${Number(n||0).toLocaleString('en',{maximumFractionDigits:2})}`;
const fmtK = n => n >= 1000 ? `$${(n/1000).toFixed(1)}K` : fmt(n);

const INSIGHT_STYLES = {
  success: { bg:'rgba(16,185,129,0.08)', border:'rgba(16,185,129,0.25)', color:'#10b981' },
  warning: { bg:'rgba(245,158,11,0.08)', border:'rgba(245,158,11,0.25)', color:'#f59e0b' },
  danger:  { bg:'rgba(239,68,68,0.08)', border:'rgba(239,68,68,0.25)', color:'#ef4444' },
  info:    { bg:'rgba(59,130,246,0.08)', border:'rgba(59,130,246,0.25)', color:'#3b82f6' },
};

const PRIORITY_COLORS = { HIGH:'#ef4444', MEDIUM:'#f59e0b', LOW:'#10b981' };

export default function Finance() {
  const [data, setData] = useState(null);
  const [margins, setMargins] = useState([]);
  const [period, setPeriod] = useState('monthly');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gemma3:1b');

  useEffect(() => {
    setLoading(true);
    setAiResult(null);
    Promise.all([
      API.get('/finance/summary', { params: { period } }),
      API.get('/finance/profit-margin'),
    ]).then(([sumRes, marginRes]) => {
      setData(sumRes.data);
      setMargins(marginRes.data || []);
    }).catch(() => {
      setData({ revenue_trend:[], totals:{}, top_products:[] });
      setMargins([]);
    }).finally(() => setLoading(false));
  }, [period]);

  const runAI = async () => {
    setAiLoading(true);
    setActiveTab('ai');

    try {
      const response = await axios.post('http://localhost:5000/api/finance/ai-analysis', {
        data: data,
        model: selectedModel
      });

      const aiText = response.data.analysis || "No analysis received.";

      const ruleBased = runFinanceAI(data);

      setAiResult({
        ...ruleBased,
        llmInsight: aiText,
        usedLLM: true
      });
    } catch (error) {
      console.error(error);
      setAiResult({
        ...runFinanceAI(data),
        usedLLM: false,
        llmInsight: "Could not connect to AI backend.\nMake sure Python server is running on port 5000."
      });
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) return (
    <div style={s.loadingPage}>
      <div style={s.spinner}/>
      <div style={{ color:'#64748b', marginTop:16 }}>Loading financial data...</div>
    </div>
  );

  const trend = (data?.revenue_trend || []).slice().reverse();
  const totals = data?.totals || {};
  const topProducts = data?.top_products || [];
  const totalRev = Number(totals.total_revenue || 0);
  const totalProfit = Number(totals.total_profit || 0);
  const totalCost = totalRev - totalProfit;
  const margin = totalRev > 0 ? ((totalProfit/totalRev)*100) : 0;
  const transactions = Number(totals.total_transactions || 0);
  const avgOrder = Number(totals.avg_order_value || 0);

  const cashFlowData = trend.map(m => ({
    period: m.period,
    revenue: Number(m.revenue||0),
    cost: Number(m.revenue||0) - Number(m.profit||0),
    profit: Number(m.profit||0),
  }));

  const waterfallData = [
    { name:'Revenue', value: totalRev, fill:'#10b981' },
    { name:'Cost', value: -totalCost, fill:'#ef4444' },
    { name:'Net Profit', value: totalProfit, fill:'#3b82f6' },
  ];

  const scoreColor = (aiResult?.score||0) >= 70 ? '#10b981' : (aiResult?.score||0) >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div style={s.page}>

      {/* Header */}
      <div style={s.topHeader}>
        <div>
          <h1 style={s.h1}>💰 Financial Dashboard</h1>
          <p style={s.sub}>Real-time financial performance & AI analysis</p>
        </div>
        <div style={s.headerRight}>
          <div style={s.periodTabs}>
            {['daily','monthly','yearly'].map(p => (
              <button key={p} onClick={() => setPeriod(p)}
                style={{ ...s.periodBtn, ...(period===p ? s.periodActive : {}) }}>
                {p[0].toUpperCase()+p.slice(1)}
              </button>
            ))}
          </div>
          <button onClick={runAI} disabled={aiLoading} style={s.aiBtn}>
            {aiLoading ? '🤖 Analyzing...' : '🤖 AI Analysis'}
          </button>
        </div>
      </div>

      {/* Balance Cards */}
      <div style={s.balanceRow}>
        {[
          { label:'Total Revenue', val:fmt(totalRev), change:'+12.5%', color:'#10b981', icon:'💵', bg:'linear-gradient(135deg,#064e3b,#065f46)' },
          { label:'Total Profit', val:fmt(totalProfit), change:`${margin.toFixed(1)}% margin`, color:'#3b82f6', icon:'📈', bg:'linear-gradient(135deg,#1e3a5f,#1e40af)' },
          { label:'Total Cost', val:fmt(totalCost), change:`${totalRev>0?((totalCost/totalRev)*100).toFixed(1):0}% of revenue`, color:'#ef4444', icon:'💸', bg:'linear-gradient(135deg,#450a0a,#7f1d1d)' },
          { label:'Avg Order Value', val:fmt(avgOrder), change:`${transactions} transactions`, color:'#f59e0b', icon:'🧾', bg:'linear-gradient(135deg,#451a03,#78350f)' },
        ].map(card => (
          <div key={card.label} style={{ ...s.balanceCard, background:card.bg }}>
            <div style={s.balanceTop}>
              <span style={s.balanceIcon}>{card.icon}</span>
              <span style={{ ...s.balanceChange, color:card.color }}>{card.change}</span>
            </div>
            <div style={{ ...s.balanceVal, color:card.color }}>{card.val}</div>
            <div style={s.balanceLabel}>{card.label}</div>
          </div>
        ))}
      </div>

      {/* Profit Meters */}
      <div style={s.meterRow}>
        <div style={s.meterCard}>
          <div style={s.meterLabel}>Profit Margin</div>
          <div style={s.meterBar}>
            <div style={{ ...s.meterFill, width:`${Math.min(margin,100)}%`, background: margin>=20?'#10b981':margin>=10?'#f59e0b':'#ef4444' }}/>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'#64748b', marginTop:4 }}>
            <span>0%</span><span style={{ color: margin>=20?'#10b981':margin>=10?'#f59e0b':'#ef4444', fontWeight:700 }}>{margin.toFixed(1)}%</span><span>100%</span>
          </div>
        </div>
        <div style={s.meterCard}>
          <div style={s.meterLabel}>Cost Ratio</div>
          <div style={s.meterBar}>
            <div style={{ ...s.meterFill, width:`${Math.min(totalRev>0?(totalCost/totalRev)*100:0,100)}%`, background:'#ef4444' }}/>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'#64748b', marginTop:4 }}>
            <span>0%</span><span style={{ color:'#ef4444', fontWeight:700 }}>{totalRev>0?((totalCost/totalRev)*100).toFixed(1):0}%</span><span>100%</span>
          </div>
        </div>
        <div style={s.meterCard}>
          <div style={s.meterLabel}>Revenue vs Target</div>
          <div style={s.meterBar}>
            <div style={{ ...s.meterFill, width:`${Math.min((totalRev/100000)*100,100)}%`, background:'#3b82f6' }}/>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'#64748b', marginTop:4 }}>
            <span>$0</span><span style={{ color:'#3b82f6', fontWeight:700 }}>{fmtK(totalRev)}</span><span>$100K</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={s.tabs}>
        {[
          ['dashboard', '📊 Overview'],
          ['cashflow', '💹 Cash Flow'],
          ['products', '🏆 Products'],
          ['ledger', '🧾 Ledger'],
          ['ai', '🤖 AI Analysis'],
        ].map(([id, label]) => (
          <button key={id} onClick={() => setActiveTab(id)}
            style={{ ...s.tab, ...(activeTab===id ? s.tabActive : {}) }}>
            {label}
          </button>
        ))}
      </div>

      {/* AI TAB */}
      {activeTab === 'ai' && (
        <div>
          {/* Model Selector */}
          <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
            <label style={{ color: '#94a3b8', fontSize: 14, fontWeight: 500 }}>AI Model:</label>
            <select 
              value={selectedModel} 
              onChange={(e) => setSelectedModel(e.target.value)}
              style={{
                padding: '10px 14px',
                background: '#1e293b',
                color: '#f1f5f9',
                border: '1px solid #334155',
                borderRadius: 8,
                fontSize: 14
              }}
            >
              <option value="gemma3:1b">gemma3:1b (Fast & Light)</option>
              <option value="phi4-mini">phi4-mini (Better Quality)</option>
            </select>
          </div>

          {aiLoading && (
            <div style={s.aiLoadingBox}>
              <div style={s.spinner}/>
              <div style={{ color:'#94a3b8', marginTop:16, fontSize:14 }}>🤖 AI is analyzing your financial data...</div>
            </div>
          )}

          {!aiLoading && !aiResult && (
            <div style={s.aiPrompt}>
              <div style={{ fontSize:64 }}>🤖</div>
              <h3 style={{ color:'#f1f5f9', margin:'12px 0 8px' }}>AI Financial Analysis</h3>
              <p style={{ color:'#64748b', maxWidth:400, textAlign:'center', lineHeight:1.6 }}>
                Get smart insights about your profit margins, revenue trends, cost ratios, and personalized recommendations.
              </p>
              <button onClick={runAI} style={{ ...s.aiBtn, marginTop:20, padding:'12px 28px' }}>
                🤖 Run AI Financial Analysis
              </button>
            </div>
          )}

          {!aiLoading && aiResult && (
            <div>
              {/* Score Card */}
              <div style={s.scoreCard}>
                <div style={s.scoreLeft}>
                  <div style={{ fontSize:13, color:'#94a3b8', marginBottom:8 }}>AI Financial Health Score</div>
                  <div style={{ fontSize:48, fontWeight:800, color:scoreColor }}>{aiResult.score}</div>
                  <div style={{ fontSize:12, color:'#64748b' }}>out of 100</div>
                </div>
                <div style={s.scoreRight}>
                  <div style={s.scoreMetric}>
                    <span style={{ color:'#64748b', fontSize:12 }}>Profit Margin</span>
                    <span style={{ color: parseFloat(aiResult.margin)>=20?'#10b981':'#f59e0b', fontWeight:700 }}>{aiResult.margin}%</span>
                  </div>
                  <div style={s.scoreMetric}>
                    <span style={{ color:'#64748b', fontSize:12 }}>Cost Ratio</span>
                    <span style={{ color: parseFloat(aiResult.costRatio)>80?'#ef4444':'#f59e0b', fontWeight:700 }}>{aiResult.costRatio}%</span>
                  </div>
                  <div style={s.scoreMetric}>
                    <span style={{ color:'#64748b', fontSize:12 }}>Transactions</span>
                    <span style={{ color:'#3b82f6', fontWeight:700 }}>{transactions}</span>
                  </div>
                </div>
                <button onClick={runAI} style={s.rerunBtn}>🔄 Re-run</button>
              </div>

              {/* Deep AI Analysis */}
              {aiResult.llmInsight && (
                <div style={s.chartCard}>
                  <h3 style={s.sectionTitle}>🤖 Deep AI Analysis ({selectedModel})</h3>
                  <div style={{ 
                    background: '#0f172a', 
                    padding: 20, 
                    borderRadius: 12, 
                    lineHeight: 1.7,
                    color: '#cbd5e1',
                    whiteSpace: 'pre-wrap',
                    fontSize: 14.5
                  }}>
                    {aiResult.llmInsight}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const s = {
  page: { fontFamily: 'Inter,sans-serif' },
  loadingPage: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400 },
  spinner: { width: 40, height: 40, border: '3px solid #334155', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 0.8s linear infinite' },
  topHeader: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 },
  h1: { fontSize: 22, fontWeight: 700, color: '#f1f5f9', margin: '0 0 4px' },
  sub: { fontSize: 13, color: '#64748b', margin: 0 },
  headerRight: { display: 'flex', alignItems: 'center', gap: 10 },
  periodTabs: { display: 'flex', gap: 4, background: '#1e293b', borderRadius: 10, padding: 4, border: '1px solid #334155' },
  periodBtn: { padding: '6px 14px', borderRadius: 8, border: 'none', background: 'transparent', color: '#64748b', fontSize: 12, cursor: 'pointer' },
  periodActive: { background: '#334155', color: '#f1f5f9', fontWeight: 600 },
  aiBtn: { padding: '9px 18px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#7c3aed,#3b82f6)', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', boxShadow: '0 0 20px rgba(124,58,237,0.3)' },
  balanceRow: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 },
  balanceCard: { borderRadius: 14, padding: 20, border: '1px solid rgba(255,255,255,0.08)' },
  balanceTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  balanceIcon: { fontSize: 24 },
  balanceChange: { fontSize: 12, fontWeight: 600 },
  balanceVal: { fontSize: 22, fontWeight: 800, marginBottom: 4 },
  balanceLabel: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  meterRow: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 20 },
  meterCard: { background: '#1e293b', borderRadius: 12, padding: 16, border: '1px solid #334155' },
  meterLabel: { fontSize: 12, color: '#94a3b8', marginBottom: 8, fontWeight: 500 },
  meterBar: { background: '#334155', borderRadius: 10, height: 8, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: 10, transition: 'width 0.5s' },
  tabs: { display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid #334155' },
  tab: { padding: '10px 18px', borderRadius: '8px 8px 0 0', border: '1px solid transparent', background: 'transparent', color: '#64748b', fontSize: 13, cursor: 'pointer', position: 'relative', bottom: -1 },
  tabActive: { background: '#1e293b', border: '1px solid #334155', borderBottomColor: '#1e293b', color: '#f1f5f9', fontWeight: 600 },
  chartCard: { background: '#1e293b', borderRadius: 12, padding: 20, border: '1px solid #334155', marginBottom: 20 },
  chartTitle: { fontSize: 15, fontWeight: 600, color: '#f1f5f9', margin: '0 0 16px' },
  aiLoadingBox: { textAlign: 'center', padding: '60px 20px' },
  aiPrompt: { textAlign: 'center', padding: '60px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  scoreCard: { background: '#1e293b', borderRadius: 14, border: '1px solid #334155', padding: 24, display: 'flex', alignItems: 'center', gap: 24, marginBottom: 20, position: 'relative' },
  scoreLeft: { textAlign: 'center', minWidth: 120 },
  scoreRight: { flex: 1, display: 'flex', flexDirection: 'column', gap: 10 },
  scoreMetric: { display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#0f172a', borderRadius: 8 },
  rerunBtn: { position: 'absolute', top: 16, right: 16, padding: '6px 14px', borderRadius: 8, border: '1px solid #334155', background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontSize: 12 },
  sectionTitle: { fontSize: 16, fontWeight: 700, color: '#f1f5f9', margin: '0 0 12px' },
};