import {
    AlertCircle, CheckCircle2,
    Database,
    Download,
    History,
    RefreshCw,
    Shield,
    User
} from 'lucide-react';
import { useState } from 'react';

const AuditLogs = () => {
  const [filter, setFilter] = useState('all');

  // Simulated system logs mapping to your 8 core features
  const logs = [
    { id: 'LOG-882', user: 'Sushmita (Admin)', action: 'Updated Inventory', target: 'BrandA Bed', status: 'success', time: '2 mins ago' },
    { id: 'LOG-881', user: 'Staff_User_01', action: 'Processed Sale', target: 'Order #SCOS-442', status: 'success', time: '14 mins ago' },
    { id: 'LOG-880', user: 'System', action: 'Auto-Reorder Alert', target: 'BrandC Sofa', status: 'warning', time: '1h ago' },
    { id: 'LOG-879', user: 'Sushmita (Admin)', action: 'Modified Supplier', target: 'BrandD Logistics', status: 'info', time: '3h ago' },
    { id: 'LOG-878', user: 'System', action: 'Database Backup', target: 'Local MySQL', status: 'success', time: '12h ago' },
  ];

  return (
    <div className="p-8 bg-[#F8FAFC] min-h-screen font-sans text-slate-800">
      
      {/* 1. HEADER (Requirement: Security & Monitoring) */}
      <header className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter flex items-center gap-3">
            <History className="text-blue-600" /> SYSTEM AUDIT LOGS
          </h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1 italic">
            Security Compliance & Transactional History
          </p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white border border-slate-200 p-3 rounded-2xl text-slate-500 hover:text-blue-600 shadow-sm">
            <RefreshCw size={18} />
          </button>
          <button className="bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-2 hover:bg-blue-600 transition-all font-black text-xs uppercase">
            <Download size={16} /> Export Logs
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* 2. LOG STATISTICS */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
            <Shield className="text-blue-600 mb-4" size={32} />
            <h3 className="font-black text-slate-800 text-lg">System Integrity</h3>
            <p className="text-xs text-slate-400 font-bold uppercase mt-1 mb-6">Localhost Activity</p>
            <div className="space-y-4">
              <div className="flex justify-between text-xs font-black">
                <span className="text-slate-400">Total Events</span>
                <span className="text-slate-900">2,450</span>
              </div>
              <div className="flex justify-between text-xs font-black">
                <span className="text-slate-400">Security Flags</span>
                <span className="text-rose-500">0 Critical</span>
              </div>
            </div>
          </div>
          
          <div className="bg-blue-600 p-8 rounded-[2.5rem] text-white shadow-xl">
             <Database className="mb-4 text-blue-200" size={32} />
             <h4 className="font-black uppercase text-[10px] tracking-widest text-blue-100">Storage Status</h4>
             <p className="text-2xl font-black mt-2">12.4 GB</p>
             <p className="text-[9px] font-bold text-blue-200 mt-1 uppercase">Local MySQL Instance</p>
          </div>
        </div>

        {/* 3. LOG FEED (Desktop List View) */}
        <div className="lg:col-span-3 bg-white rounded-[3rem] border border-slate-200 shadow-2xl overflow-hidden">
          <div className="p-6 border-b flex justify-between items-center bg-slate-50/50">
            <div className="flex gap-4">
               <button className="text-[10px] font-black text-blue-600 uppercase border-b-2 border-blue-600 pb-1">All Events</button>
               <button className="text-[10px] font-black text-slate-400 uppercase hover:text-slate-600">Security</button>
               <button className="text-[10px] font-black text-slate-400 uppercase hover:text-slate-600">Errors</button>
            </div>
          </div>

          <div className="overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 text-[10px] font-black text-slate-400 border-b uppercase">
                <tr>
                  <th className="px-8 py-4 tracking-widest">Identifier</th>
                  <th className="px-8 py-4 tracking-widest">User / Origin</th>
                  <th className="px-8 py-4 tracking-widest">Action Details</th>
                  <th className="px-8 py-4 tracking-widest text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {logs.map((log, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-8 py-5 text-[11px] font-black text-slate-400">{log.id}</td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-slate-100 rounded-lg flex items-center justify-center"><User size={12}/></div>
                        <span className="text-xs font-black text-slate-700">{log.user}</span>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        {log.status === 'success' && <CheckCircle2 size={14} className="text-emerald-500" />}
                        {log.status === 'warning' && <AlertCircle size={14} className="text-rose-500 animate-pulse" />}
                        {log.status === 'info' && <Info size={14} className="text-blue-500" />}
                        <span className="text-xs font-bold text-slate-600">{log.action}: </span>
                        <span className="text-xs text-slate-400 font-medium italic">{log.target}</span>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-right">
                       <span className="text-[10px] font-black text-slate-400 uppercase">{log.time}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AuditLogs;
