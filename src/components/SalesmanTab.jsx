import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Search, Award } from 'lucide-react';

const fmt = (n) => n >= 1e6 ? `₨${(n/1e6).toFixed(2)}M` : n >= 1e3 ? `₨${(n/1e3).toFixed(1)}K` : `₨${n}`;

function PerfBadge({ sales, max }) {
  const pct = max > 0 ? (sales / max) * 100 : 0;
  if (pct >= 70) return <span className="px-2.5 py-1 bg-teal-500/10 border border-teal-500/20 text-teal-400 rounded-full text-xs font-medium flex items-center gap-1"><Award size={10}/>Excellent</span>;
  if (pct >= 40) return <span className="px-2.5 py-1 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-full text-xs font-medium flex items-center gap-1"><TrendingUp size={10}/>Good</span>;
  return <span className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full text-xs font-medium flex items-center gap-1"><Minus size={10}/>Average</span>;
}

export default function SalesmanTab({ data }) {
  const { salesmen, admins } = data;
  const [search, setSearch] = useState('');
  const [distFilter, setDistFilter] = useState('All');
  const [sortBy, setSortBy] = useState('totalSales');

  const districts = ['All', ...new Set(salesmen.map(s => s.district))];
  const maxSales = Math.max(...salesmen.map(s => s.totalSales), 1);

  const filtered = salesmen
    .filter(s => {
      const q = search.toLowerCase();
      return (
        (distFilter === 'All' || s.district === distFilter) &&
        (s.salesman.toLowerCase().includes(q) || s.district.toLowerCase().includes(q) || s.admin.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => b[sortBy] - a[sortBy]);

  return (
    <div className="space-y-6">

      {/* Admin summary */}
      {admins.length > 0 && (
        <div>
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-3">Admin / Head Performance</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {admins.map((a, i) => (
              <div key={a.admin} className="gcard p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-sm font-bold text-indigo-400">
                    {a.admin.split(' ').map(w => w[0]).join('').slice(0,2)}
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">{a.admin}</p>
                    <p className="text-slate-500 text-xs">{a.districts.length} districts · {a.salesmen.length} salesmen</p>
                  </div>
                </div>
                <p className="text-teal-400 font-bold font-display text-lg">{fmt(a.totalSales)}</p>
                <div className="mt-2 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-indigo-500"
                    style={{ width:`${(a.totalSales/Math.max(...admins.map(x=>x.totalSales),1))*100}%` }} />
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {a.districts.map(d => (
                    <span key={d} className="px-2 py-0.5 bg-slate-800 text-slate-400 rounded text-xs">{d}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Salesman dhoondein..."
              className="pl-8 pr-3 py-2 text-sm bg-slate-900/60 border border-white/[0.07] rounded-xl text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500/40 w-48 transition-colors" />
          </div>
          <select value={distFilter} onChange={e => setDistFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-900/60 border border-white/[0.07] rounded-xl text-slate-300 focus:outline-none">
            {districts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-900/60 border border-white/[0.07] rounded-xl text-slate-300 focus:outline-none">
            <option value="totalSales">Sort: Sales</option>
            <option value="totalAnimals">Sort: Animals</option>
          </select>
        </div>
        <p className="text-slate-500 text-sm">{filtered.length} salesmen</p>
      </div>

      {/* Table */}
      <div className="gcard overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                {['Rank','Salesman','District','Admin','Animals Sold','Total Sales','Performance','Top Medicine'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-slate-500 font-medium text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, i) => {
                const topMed = Object.entries(s.medicines || {}).sort((a,b)=>b[1]-a[1])[0];
                return (
                  <tr key={`${s.salesman}-${s.district}`}
                    className="border-b border-white/[0.03] hover:bg-white/[0.025] transition-colors">
                    <td className="px-4 py-3">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold
                        ${i === 0 ? 'bg-amber-500/20 text-amber-400' : i === 1 ? 'bg-slate-400/20 text-slate-300' : i === 2 ? 'bg-orange-600/20 text-orange-400' : 'bg-slate-800 text-slate-500'}`}>
                        {i+1}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-400/20 to-indigo-400/20 border border-white/10 flex items-center justify-center text-xs font-bold text-teal-400">
                          {s.salesman.split(' ').map(w=>w[0]).join('').slice(0,2)}
                        </div>
                        <span className="text-white font-medium">{s.salesman}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{s.district}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{s.admin || '—'}</td>
                    <td className="px-4 py-3 text-slate-300">{(s.totalAnimals||0).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-teal-400 font-semibold">{fmt(s.totalSales)}</p>
                        <div className="w-20 h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                          <div className="h-full rounded-full bg-teal-500" style={{ width:`${(s.totalSales/maxSales)*100}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><PerfBadge sales={s.totalSales} max={maxSales} /></td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{topMed?.[0] || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-10 text-slate-600">Koi salesman nahi mila</div>
          )}
        </div>
      </div>
    </div>
  );
}
