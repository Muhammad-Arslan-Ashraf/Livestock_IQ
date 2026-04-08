import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { MapPin, TrendingUp, Package, Users, ChevronDown, ChevronUp } from 'lucide-react';

const fmt = (n) => n >= 1e6 ? `₨${(n/1e6).toFixed(1)}M` : n >= 1e3 ? `₨${(n/1e3).toFixed(0)}K` : `₨${n}`;

const COLORS = ['#14b8a6','#06b6d4','#6366f1','#f59e0b','#ec4899','#10b981','#8b5cf6','#f97316'];

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-xl p-3 text-xs shadow-xl border border-white/10">
      <p className="text-slate-300 font-semibold mb-1">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-400">{p.name}:</span>
          <span className="text-white font-medium">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

function DistrictCard({ d, rank, expanded, onToggle }) {
  const topMed = Object.entries(d.medicines || {}).sort((a,b) => b[1]-a[1])[0];
  const topAnimal = Object.entries(d.animals || {}).sort((a,b) => b[1]-a[1])[0];

  return (
    <div className="gcard overflow-hidden hover:border-white/10 transition-all">
      <div className="p-4 cursor-pointer" onClick={onToggle}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
              style={{ background: `${COLORS[rank % COLORS.length]}20`, color: COLORS[rank % COLORS.length] }}>
              #{rank + 1}
            </div>
            <div>
              <p className="text-white font-semibold font-display flex items-center gap-1.5">
                <MapPin size={13} className="text-teal-400" />{d.district}
              </p>
              <p className="text-slate-500 text-xs">Admin: {d.admins?.[0] || '—'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-teal-400 font-bold font-display">{fmt(d.grandTotal)}</p>
              <p className="text-slate-500 text-xs">{d.salesmen?.length || 0} salesmen</p>
            </div>
            {expanded ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Animals Sold', val: (d.totalAnimals||0).toLocaleString(), icon: '🐄' },
            { label: 'Med Sales', val: fmt(d.totalMedSales||0), icon: '💊' },
            { label: 'Top Medicine', val: topMed?.[0] || '—', icon: '⭐' },
          ].map(s => (
            <div key={s.label} className="bg-slate-900/50 rounded-xl p-2.5 text-center">
              <p className="text-base mb-0.5">{s.icon}</p>
              <p className="text-white text-xs font-semibold truncate">{s.val}</p>
              <p className="text-slate-600 text-xs">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-white/5 p-4 space-y-4">
          {/* Salesmen */}
          {d.salesmen?.length > 0 && (
            <div>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-2">Salesmen</p>
              <div className="flex flex-wrap gap-1.5">
                {d.salesmen.map(s => (
                  <span key={s} className="px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-full text-xs">{s}</span>
                ))}
              </div>
            </div>
          )}
          {/* Medicine breakdown */}
          {Object.keys(d.medicines || {}).length > 0 && (
            <div>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-2">Medicine Sales</p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {Object.entries(d.medicines).sort((a,b)=>b[1]-a[1]).map(([med, val]) => (
                  <div key={med} className="flex items-center gap-2">
                    <span className="text-slate-300 text-xs w-32 truncate flex-shrink-0">{med}</span>
                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-teal-500" style={{ width: `${Math.min(100,(val/Math.max(...Object.values(d.medicines)))*100)}%` }} />
                    </div>
                    <span className="text-teal-400 text-xs font-medium w-16 text-right">{fmt(val)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Animal breakdown */}
          {Object.keys(d.animals || {}).length > 0 && (
            <div>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-2">Animal Types</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(d.animals).map(([an, cnt]) => (
                  <span key={an} className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full text-xs">
                    {an}: {cnt.toLocaleString()}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DistrictTab({ data }) {
  const { districts } = data;
  const [expanded, setExpanded] = useState(null);
  const [search, setSearch] = useState('');

  const filtered = districts.filter(d =>
    d.district.toLowerCase().includes(search.toLowerCase()) ||
    (d.admins || []).some(a => a.toLowerCase().includes(search.toLowerCase()))
  );

  const chartData = districts.slice(0, 8).map(d => ({
    name: d.district.length > 8 ? d.district.slice(0, 8) + '…' : d.district,
    'Grand Total': d.grandTotal,
    'Med Sales': d.totalMedSales,
  }));

  return (
    <div className="space-y-6">
      {/* Chart */}
      <div className="gcard p-5">
        <p className="text-white font-semibold font-display mb-4">District Wise Sales Comparison (Top 8)</p>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} barGap={4} barCategoryGap="30%">
            <defs>
              <linearGradient id="dg1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.95}/>
                <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.5}/>
              </linearGradient>
              <linearGradient id="dg2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.9}/>
                <stop offset="100%" stopColor="#6366f1" stopOpacity={0.4}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis dataKey="name" tick={{ fill:'#64748b', fontSize:11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill:'#64748b', fontSize:11 }} axisLine={false} tickLine={false} tickFormatter={v => v>=1e6?`${(v/1e6).toFixed(1)}M`:v>=1e3?`${(v/1e3).toFixed(0)}K`:v} />
            <Tooltip content={<Tip />} cursor={{ fill:'rgba(255,255,255,0.02)' }} />
            <Bar dataKey="Grand Total" fill="url(#dg1)" radius={[6,6,0,0]} />
            <Bar dataKey="Med Sales" fill="url(#dg2)" radius={[6,6,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Search + Cards */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-slate-400 text-sm">{filtered.length} districts</p>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="District ya admin dhoondein..."
          className="px-3 py-2 text-sm bg-slate-900/60 border border-white/[0.07] rounded-xl text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500/40 w-60 transition-colors" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((d, i) => (
          <DistrictCard key={d.district} d={d} rank={i}
            expanded={expanded === d.district}
            onToggle={() => setExpanded(prev => prev === d.district ? null : d.district)} />
        ))}
      </div>
    </div>
  );
}
