import React from 'react';

export default function StatCard({ icon: Icon, label, value, sub, color = '#14b8a6', iconBg }) {
  return (
    <div className="gcard p-5 flex items-start gap-4 hover:-translate-y-0.5 transition-transform duration-200">
      <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: iconBg || `${color}18`, border: `1px solid ${color}30` }}>
        <Icon size={20} style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-1">{label}</p>
        <p className="text-white text-xl font-bold font-display leading-tight">{value}</p>
        {sub && <p className="text-slate-500 text-xs mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}
