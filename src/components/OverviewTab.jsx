import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const fmt = (n) => n >= 1e6 ? `₨${(n/1e6).toFixed(2)}M` : n >= 1e3 ? `₨${(n/1e3).toFixed(1)}K` : `₨${n}`;
const COLORS = ['#14b8a6','#6366f1','#f59e0b','#ec4899','#10b981','#8b5cf6'];

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-xl p-3 text-xs shadow-xl border border-white/10">
      <p className="text-slate-300 font-semibold mb-1">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex gap-2 items-center">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-400">{p.name}:</span>
          <span className="text-white font-medium">{typeof p.value === 'number' && p.value > 1000 ? fmt(p.value) : p.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function OverviewTab({ data }) {
  const { monthlyTrend, animals, districts, summary } = data;

  const topDistricts = districts.slice(0, 5);

  return (
    <div className="space-y-6">

      {/* Monthly trend */}
      {monthlyTrend.length > 0 && (
        <div className="gcard p-5">
          <p className="text-white font-semibold font-display mb-1">Monthly Sales Trend</p>
          <p className="text-slate-500 text-xs mb-4">Grand Total aur Medicine Sales trend</p>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={monthlyTrend}>
              <defs>
                <linearGradient id="og1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="og2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false}/>
              <XAxis dataKey="month" tick={{ fill:'#64748b', fontSize:11 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill:'#64748b', fontSize:11 }} axisLine={false} tickLine={false}
                tickFormatter={v => v>=1e6?`${(v/1e6).toFixed(1)}M`:v>=1e3?`${(v/1e3).toFixed(0)}K`:v}/>
              <Tooltip content={<Tip />}/>
              <Area type="monotone" dataKey="totalSales" name="Grand Total" stroke="#14b8a6" strokeWidth={2.5} fill="url(#og1)" dot={{ fill:'#14b8a6', r:4, strokeWidth:0 }} activeDot={{ r:6 }}/>
              <Area type="monotone" dataKey="medSales" name="Med Sales" stroke="#6366f1" strokeWidth={2} fill="url(#og2)" dot={{ fill:'#6366f1', r:3, strokeWidth:0 }} activeDot={{ r:5 }}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Animal breakdown */}
        {animals.length > 0 && (
          <div className="gcard p-5">
            <p className="text-white font-semibold font-display mb-4">Animal Type Breakdown</p>
            <div className="flex flex-col gap-4">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={animals} dataKey="count" nameKey="name" cx="50%" cy="50%"
                    innerRadius={50} outerRadius={75} paddingAngle={3}>
                    {animals.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none"/>)}
                  </Pie>
                  <Tooltip content={<Tip />}/>
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-2">
                {animals.map((a, i) => (
                  <div key={a.name} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }}/>
                    <span className="text-slate-300 text-sm flex-1">{a.name}</span>
                    <span className="text-white font-medium text-sm">{a.count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Top districts ranking */}
        <div className="gcard p-5">
          <p className="text-white font-semibold font-display mb-4">Top Districts Ranking</p>
          <div className="space-y-3">
            {topDistricts.map((d, i) => {
              const pct = (d.grandTotal / (topDistricts[0]?.grandTotal || 1)) * 100;
              return (
                <div key={d.district}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold
                        ${i===0?'bg-amber-500/20 text-amber-400':i===1?'bg-slate-400/20 text-slate-300':i===2?'bg-orange-600/20 text-orange-400':'bg-slate-800 text-slate-500'}`}>
                        {i+1}
                      </span>
                      <span className="text-slate-200 text-sm font-medium">{d.district}</span>
                    </div>
                    <span className="text-teal-400 font-semibold text-sm">{fmt(d.grandTotal)}</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width:`${pct}%`, background: COLORS[i % COLORS.length] }}/>
                  </div>
                  <p className="text-slate-600 text-xs mt-0.5">{d.admins?.[0] || ''} · {d.totalAnimals?.toLocaleString()} animals</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
