import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const fmt = (n) => n >= 1e6 ? `₨${(n/1e6).toFixed(2)}M` : n >= 1e3 ? `₨${(n/1e3).toFixed(1)}K` : `₨${n}`;
const COLORS = ['#14b8a6','#06b6d4','#6366f1','#f59e0b','#ec4899','#10b981','#8b5cf6','#f97316','#ef4444','#a855f7'];

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-xl p-3 text-xs shadow-xl border border-white/10">
      <p className="text-slate-300 font-semibold mb-1">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex gap-2">
          <span className="text-slate-400">{p.name}:</span>
          <span className="text-white font-medium">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

export default function MedicineTab({ data }) {
  const { medicines, districts } = data;
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const filtered = medicines.filter(m =>
    m.medicine.toLowerCase().includes(search.toLowerCase())
  );

  const top10 = medicines.slice(0, 10);
  const totalMedSales = medicines.reduce((a, m) => a + m.totalSales, 0);

  // Selected medicine: district breakdown
  const selectedMed = medicines.find(m => m.medicine === selected);

  const distBreakdown = selectedMed
    ? Object.entries(selectedMed.districtSales)
        .sort((a, b) => b[1] - a[1])
        .map(([d, v]) => ({ name: d, Sales: v }))
    : [];

  return (
    <div className="space-y-6">
      {/* Top 10 bar chart */}
      <div className="gcard p-5">
        <p className="text-white font-semibold font-display mb-1">Top 10 Medicines by Sales</p>
        <p className="text-slate-500 text-xs mb-4">Click on any bar to see district breakdown</p>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={top10.map(m => ({ name: m.medicine.length > 12 ? m.medicine.slice(0,12)+'…' : m.medicine, fullName: m.medicine, Sales: m.totalSales }))}
            layout="vertical" onClick={e => e?.activePayload && setSelected(e.activePayload[0]?.payload?.fullName)}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
            <XAxis type="number" tick={{ fill:'#64748b', fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={v => v>=1e6?`${(v/1e6).toFixed(1)}M`:v>=1e3?`${(v/1e3).toFixed(0)}K`:v} />
            <YAxis dataKey="name" type="category" tick={{ fill:'#94a3b8', fontSize:11 }} axisLine={false} tickLine={false} width={100} />
            <Tooltip content={<Tip />} cursor={{ fill:'rgba(255,255,255,0.02)' }} />
            <Bar dataKey="Sales" radius={[0,6,6,0]}>
              {top10.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} opacity={!selected || selected === top10[i].medicine ? 1 : 0.4} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* District breakdown for selected medicine */}
      {selected && selectedMed && (
        <div className="gcard p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-white font-semibold font-display">{selected}</p>
              <p className="text-slate-500 text-xs">District wise sales breakdown</p>
            </div>
            <button onClick={() => setSelected(null)}
              className="text-xs text-slate-500 hover:text-slate-300 px-3 py-1.5 border border-white/[0.06] rounded-lg transition-colors">
              ✕ Close
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={distBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill:'#64748b', fontSize:11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill:'#64748b', fontSize:11 }} axisLine={false} tickLine={false} tickFormatter={v => v>=1e3?`${(v/1e3).toFixed(0)}K`:v} />
                <Tooltip content={<Tip />} cursor={{ fill:'rgba(255,255,255,0.02)' }} />
                <Bar dataKey="Sales" fill="#14b8a6" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {distBreakdown.map((d, i) => (
                <div key={d.name} className="flex items-center gap-3">
                  <span className="text-xs font-medium w-4 text-slate-500">#{i+1}</span>
                  <span className="text-slate-300 text-sm flex-1">{d.name}</span>
                  <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-teal-500" style={{ width:`${(d.Sales/distBreakdown[0]?.Sales||1)*100}%` }} />
                  </div>
                  <span className="text-teal-400 text-xs font-medium w-16 text-right">{fmt(d.Sales)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full medicine table */}
      <div className="gcard overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-white font-semibold font-display">All Medicines</p>
            <p className="text-slate-500 text-xs">{filtered.length} medicines — Total: {fmt(totalMedSales)}</p>
          </div>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Medicine dhoondein..."
            className="px-3 py-2 text-sm bg-slate-900/60 border border-white/[0.07] rounded-xl text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500/40 w-52 transition-colors" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                {['#','Medicine Name','Total Sales','% Share','Best District','Occurrences'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-slate-500 font-medium text-xs uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((m, i) => {
                const bestDist = Object.entries(m.districtSales).sort((a,b)=>b[1]-a[1])[0];
                const share = totalMedSales > 0 ? ((m.totalSales/totalMedSales)*100).toFixed(1) : 0;
                return (
                  <tr key={m.medicine}
                    className={`border-b border-white/[0.03] hover:bg-white/[0.025] cursor-pointer transition-colors ${selected === m.medicine ? 'bg-teal-500/5' : ''}`}
                    onClick={() => setSelected(prev => prev === m.medicine ? null : m.medicine)}>
                    <td className="px-4 py-3 text-slate-500">{i+1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-white font-medium">{m.medicine}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-teal-400 font-semibold">{fmt(m.totalSales)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-teal-500" style={{ width:`${share}%` }} />
                        </div>
                        <span className="text-slate-400 text-xs">{share}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{bestDist?.[0] || '—'}</td>
                    <td className="px-4 py-3 text-slate-400">{m.count}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-10 text-slate-600">
              <p>Koi medicine nahi mili</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
