import React, { useState, useCallback } from 'react';
import {
  Upload, TrendingUp, TrendingDown, Minus,
  FileSpreadsheet, ArrowRight, X, CheckCircle, Loader2
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, ReferenceLine
} from 'recharts';

const fmt  = (n) => n == null ? '—' : n >= 1e6 ? `₨${(n/1e6).toFixed(2)}M` : n >= 1e3 ? `₨${(n/1e3).toFixed(1)}K` : `₨${Math.round(n)}`;
const pct  = (prev, curr) => prev > 0 ? (((curr - prev) / prev) * 100).toFixed(1) : curr > 0 ? '100' : '0';
const diff = (prev, curr) => curr - prev;

function ChangeChip({ prev, curr, small }) {
  const p = parseFloat(pct(prev, curr));
  const up = p > 0, dn = p < 0;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium
      ${small ? 'text-xs' : 'text-sm'}
      ${up ? 'bg-teal-500/10 text-teal-400' : dn ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-700 text-slate-400'}`}>
      {up ? <TrendingUp size={11}/> : dn ? <TrendingDown size={11}/> : <Minus size={11}/>}
      {up ? '+' : ''}{p}%
    </span>
  );
}

// ── Mini upload box ──────────────────────────────────────────────────────────
function MiniUpload({ label, month, fileName, onFile, onClear, color }) {
  const [drag, setDrag] = useState(false);
  const id = `file-${label.replace(/\s/g,'')}`;

  const handle = (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx','xls','csv'].includes(ext)) return alert('Sirf .xlsx, .xls ya .csv allowed hai');
    onFile(file);
  };

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]); }}
      className={`relative flex-1 rounded-2xl border-2 border-dashed transition-all duration-200 p-6 text-center
        ${drag ? 'scale-105' : ''}
        ${fileName ? 'border-opacity-40' : 'cursor-pointer hover:scale-[1.01]'}`}
      style={{ borderColor: fileName ? color : drag ? color : '#334155', background: fileName ? `${color}08` : 'rgba(15,23,42,0.5)' }}
      onClick={() => !fileName && document.getElementById(id).click()}
    >
      <input id={id} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={e => handle(e.target.files[0])} />

      {fileName ? (
        <div className="flex flex-col items-center gap-2">
          <CheckCircle size={28} style={{ color }} />
          <p className="text-white font-semibold text-sm">{fileName}</p>
          <p className="text-slate-400 text-xs">{label}</p>
          <button onClick={e => { e.stopPropagation(); onClear(); }}
            className="mt-1 flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 transition-colors">
            <X size={12}/> Remove
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
            <Upload size={20} style={{ color }} />
          </div>
          <div>
            <p className="text-white font-semibold text-sm mb-0.5">{label}</p>
            <p className="text-slate-500 text-xs">Excel file drop karein ya click karein</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Custom tooltip ───────────────────────────────────────────────────────────
const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'rgba(10,15,30,0.95)', border:'1px solid rgba(255,255,255,0.08)' }} className="rounded-xl p-3 text-xs shadow-xl">
      <p className="text-slate-300 font-semibold mb-1.5">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }}/>
          <span className="text-slate-400">{p.name}:</span>
          <span className="text-white font-medium">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

// ── Main CompareTab ──────────────────────────────────────────────────────────
export default function CompareTab({ parseExcel }) {
  const [prevFile, setPrevFile]     = useState(null);
  const [currFile, setCurrFile]     = useState(null);
  const [prevName, setPrevName]     = useState('');
  const [currName, setCurrName]     = useState('');
  const [prevData, setPrevData]     = useState(null);
  const [currData, setCurrData]     = useState(null);
  const [loading, setLoading]       = useState('');
  const [view, setView]             = useState('district'); // district | medicine | salesman

  const load = async (file, setData, setName, which) => {
    setLoading(which);
    try {
      const d = await parseExcel(file);
      setData(d);
      setName(file.name);
    } catch(e) { alert('File parse nahi ho saki: ' + e.message); }
    setLoading('');
  };

  const handlePrev = (file) => { setPrevFile(file); load(file, setPrevData, setPrevName, 'prev'); };
  const handleCurr = (file) => { setCurrFile(file); load(file, setCurrData, setCurrName, 'curr'); };

  const ready = prevData && currData;

  // ── Build comparison data ─────────────────────────────────────────────────
  let districtRows = [], medicineRows = [], salesmanRows = [];
  let summaryStats = null;

  if (ready) {
    // District comparison
    const prevDistMap = Object.fromEntries(prevData.districts.map(d => [d.district, d]));
    const currDistMap = Object.fromEntries(currData.districts.map(d => [d.district, d]));
    const allDists = [...new Set([...Object.keys(prevDistMap), ...Object.keys(currDistMap)])];
    districtRows = allDists.map(d => ({
      name: d,
      prev: prevDistMap[d]?.grandTotal || 0,
      curr: currDistMap[d]?.grandTotal || 0,
      prevMed: prevDistMap[d]?.totalMedSales || 0,
      currMed: currDistMap[d]?.totalMedSales || 0,
      admin: currDistMap[d]?.admins?.[0] || prevDistMap[d]?.admins?.[0] || '—',
    })).sort((a,b) => b.curr - a.curr);

    // Medicine comparison
    const prevMedMap = Object.fromEntries(prevData.medicines.map(m => [m.medicine, m]));
    const currMedMap = Object.fromEntries(currData.medicines.map(m => [m.medicine, m]));
    const allMeds = [...new Set([...Object.keys(prevMedMap), ...Object.keys(currMedMap)])];
    medicineRows = allMeds.map(m => ({
      name: m,
      prev: prevMedMap[m]?.totalSales || 0,
      curr: currMedMap[m]?.totalSales || 0,
    })).sort((a,b) => b.curr - a.curr);

    // Salesman comparison
    const key = s => `${s.salesman}__${s.district}`;
    const prevSmMap = Object.fromEntries(prevData.salesmen.map(s => [key(s), s]));
    const currSmMap = Object.fromEntries(currData.salesmen.map(s => [key(s), s]));
    const allSm = [...new Set([...Object.keys(prevSmMap), ...Object.keys(currSmMap)])];
    salesmanRows = allSm.map(k => ({
      name: currSmMap[k]?.salesman || prevSmMap[k]?.salesman || k,
      district: currSmMap[k]?.district || prevSmMap[k]?.district || '—',
      admin: currSmMap[k]?.admin || prevSmMap[k]?.admin || '—',
      prev: prevSmMap[k]?.totalSales || 0,
      curr: currSmMap[k]?.totalSales || 0,
    })).sort((a,b) => b.curr - a.curr);

    // Summary
    const ps = prevData.summary, cs = currData.summary;
    summaryStats = {
      totalSales:    { prev: ps.totalSales,    curr: cs.totalSales },
      totalMedSales: { prev: ps.totalMedSales, curr: cs.totalMedSales },
      salesmen:      { prev: ps.uniqueSalesmen.length, curr: cs.uniqueSalesmen.length },
      districts:     { prev: ps.uniqueDistricts.length, curr: cs.uniqueDistricts.length },
    };
  }

  // ── Upload state ──────────────────────────────────────────────────────────
  if (!ready) {
    return (
      <div className="space-y-8">
        <div>
          <h3 className="text-white font-semibold font-display text-lg mb-1">Month-to-Month Comparison</h3>
          <p className="text-slate-500 text-sm">Pichle mahine aur is mahine ki Excel files upload karein — pura comparison automatic ho jayega</p>
        </div>

        <div className="flex gap-5 items-stretch">
          <MiniUpload label="Pichla Mahina" fileName={prevName}
            color="#6366f1"
            onFile={handlePrev}
            onClear={() => { setPrevFile(null); setPrevData(null); setPrevName(''); }} />

          <div className="flex items-center justify-center flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center">
              <ArrowRight size={18} className="text-slate-500" />
            </div>
          </div>

          <MiniUpload label="Is Mahina" fileName={currName}
            color="#14b8a6"
            onFile={handleCurr}
            onClear={() => { setCurrFile(null); setCurrData(null); setCurrName(''); }} />
        </div>

        {(loading || prevName || currName) && (
          <div className="gcard p-4 flex items-center gap-3">
            {loading ? (
              <><Loader2 size={16} className="text-teal-400 animate-spin" /><span className="text-slate-400 text-sm">File parse ho rahi hai...</span></>
            ) : (
              <div className="w-full space-y-2">
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${prevData ? 'bg-indigo-400' : 'bg-slate-600'}`}/>
                  <span className="text-sm text-slate-300">Pichla Mahina: {prevName ? <span className="text-indigo-400">{prevName} ✓</span> : <span className="text-slate-500">upload karein</span>}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${currData ? 'bg-teal-400' : 'bg-slate-600'}`}/>
                  <span className="text-sm text-slate-300">Is Mahina: {currName ? <span className="text-teal-400">{currName} ✓</span> : <span className="text-slate-500">upload karein</span>}</span>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-4">
          {[
            { icon:'📊', t:'District Comparison', d:'Har district ki prev vs curr sales' },
            { icon:'💊', t:'Medicine Comparison', d:'Har medicine ki growth ya decline' },
            { icon:'👤', t:'Salesman Ranking', d:'Kaun improve hua, kaun peeche raha' },
          ].map(c => (
            <div key={c.t} className="gcard p-4 text-center">
              <div className="text-2xl mb-2">{c.icon}</div>
              <p className="text-white text-xs font-semibold mb-1">{c.t}</p>
              <p className="text-slate-500 text-xs">{c.d}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Results ───────────────────────────────────────────────────────────────
  const rows = view === 'district' ? districtRows : view === 'medicine' ? medicineRows : salesmanRows;
  const chartData = rows.slice(0, 10).map(r => ({
    name: r.name.length > 10 ? r.name.slice(0,10)+'…' : r.name,
    fullName: r.name,
    Pichla: r.prev,
    'Is Mahina': r.curr,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-white font-semibold font-display text-lg">Comparison Report</h3>
          <div className="flex items-center gap-3 mt-1 text-xs">
            <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-sm bg-indigo-400"/><span className="text-slate-400">{prevName}</span></span>
            <ArrowRight size={12} className="text-slate-600"/>
            <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-sm bg-teal-400"/><span className="text-slate-400">{currName}</span></span>
          </div>
        </div>
        <button onClick={() => { setPrevData(null); setCurrData(null); setPrevName(''); setCurrName(''); }}
          className="flex items-center gap-1.5 px-3 py-2 text-xs text-slate-400 hover:text-white border border-white/[0.06] hover:border-rose-500/30 rounded-xl transition-all">
          <X size={13}/> Reset
        </button>
      </div>

      {/* Summary stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label:'Total Sales', prev: summaryStats.totalSales.prev, curr: summaryStats.totalSales.curr, fmtFn: fmt },
          { label:'Medicine Sales', prev: summaryStats.totalMedSales.prev, curr: summaryStats.totalMedSales.curr, fmtFn: fmt },
          { label:'Districts', prev: summaryStats.districts.prev, curr: summaryStats.districts.curr, fmtFn: n => n },
          { label:'Salesmen', prev: summaryStats.salesmen.prev, curr: summaryStats.salesmen.curr, fmtFn: n => n },
        ].map(s => {
          const p = parseFloat(pct(s.prev, s.curr));
          const up = p > 0;
          return (
            <div key={s.label} className="gcard p-4">
              <p className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2">{s.label}</p>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-white font-bold font-display text-xl">{s.fmtFn(s.curr)}</p>
                  <p className="text-slate-600 text-xs mt-0.5">Pichla: {s.fmtFn(s.prev)}</p>
                </div>
                <ChangeChip prev={s.prev} curr={s.curr} />
              </div>
              <div className="mt-3 h-1 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all"
                  style={{ width:`${Math.min(100,Math.abs(p))}%`, background: up ? '#14b8a6' : '#f43f5e' }}/>
              </div>
            </div>
          );
        })}
      </div>

      {/* View toggle */}
      <div className="flex items-center gap-2">
        {[
          { id:'district', label:'District Wise' },
          { id:'medicine', label:'Medicine Wise' },
          { id:'salesman', label:'Salesman Wise' },
        ].map(v => (
          <button key={v.id} onClick={() => setView(v.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${view === v.id ? 'bg-teal-500/15 text-teal-400 border border-teal-500/25' : 'text-slate-500 hover:text-slate-300 border border-transparent hover:border-white/[0.06]'}`}>
            {v.label}
          </button>
        ))}
      </div>

      {/* Bar chart */}
      <div className="gcard p-5">
        <p className="text-white font-semibold font-display mb-1">
          Top 10 — {view === 'district' ? 'Districts' : view === 'medicine' ? 'Medicines' : 'Salesmen'}
        </p>
        <div className="flex gap-4 mb-4 text-xs">
          <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-sm bg-indigo-500"/>Pichla Mahina</span>
          <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-sm bg-teal-500"/>Is Mahina</span>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} barGap={4} barCategoryGap="28%">
            <defs>
              <linearGradient id="cg1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.9}/>
                <stop offset="100%" stopColor="#6366f1" stopOpacity={0.4}/>
              </linearGradient>
              <linearGradient id="cg2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.95}/>
                <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.5}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false}/>
            <XAxis dataKey="name" tick={{ fill:'#64748b', fontSize:11 }} axisLine={false} tickLine={false}/>
            <YAxis tick={{ fill:'#64748b', fontSize:11 }} axisLine={false} tickLine={false}
              tickFormatter={v => v>=1e6?`${(v/1e6).toFixed(1)}M`:v>=1e3?`${(v/1e3).toFixed(0)}K`:v}/>
            <Tooltip content={<Tip />} cursor={{ fill:'rgba(255,255,255,0.02)' }}/>
            <Bar dataKey="Pichla" fill="url(#cg1)" radius={[5,5,0,0]}/>
            <Bar dataKey="Is Mahina" fill="url(#cg2)" radius={[5,5,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detail table */}
      <div className="gcard overflow-hidden">
        <div className="p-4 border-b border-white/5">
          <p className="text-white font-semibold font-display">
            {view === 'district' ? 'District' : view === 'medicine' ? 'Medicine' : 'Salesman'} Wise Detail
          </p>
          <p className="text-slate-500 text-xs mt-0.5">{rows.length} rows</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                {view === 'salesman' ? (
                  ['#','Salesman','District','Admin','Pichla','Is Mahina','Farq (₨)','Change %'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-slate-500 font-medium text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))
                ) : (
                  ['#', view === 'district' ? 'District' : 'Medicine', view === 'district' ? 'Admin' : null, 'Pichla','Is Mahina','Farq (₨)','Change %'].filter(Boolean).map(h => (
                    <th key={h} className="text-left px-4 py-3 text-slate-500 font-medium text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const d = diff(r.prev, r.curr);
                const up = d > 0, dn = d < 0;
                return (
                  <tr key={r.name + i} className="border-b border-white/[0.03] hover:bg-white/[0.025] transition-colors">
                    <td className="px-4 py-3 text-slate-500 text-xs">{i+1}</td>
                    <td className="px-4 py-3 text-white font-medium">{r.name}</td>
                    {view === 'district' && <td className="px-4 py-3 text-slate-400 text-xs">{r.admin}</td>}
                    {view === 'salesman' && <>
                      <td className="px-4 py-3 text-slate-400 text-xs">{r.district}</td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{r.admin}</td>
                    </>}
                    <td className="px-4 py-3 text-indigo-400">{fmt(r.prev)}</td>
                    <td className="px-4 py-3 text-teal-400 font-semibold">{fmt(r.curr)}</td>
                    <td className={`px-4 py-3 font-medium ${up?'text-teal-400':dn?'text-rose-400':'text-slate-400'}`}>
                      {up?'+':''}{fmt(d)}
                    </td>
                    <td className="px-4 py-3"><ChangeChip prev={r.prev} curr={r.curr} small /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="text-center py-10 text-slate-600">Koi data nahi mila</div>
          )}
        </div>
      </div>
    </div>
  );
}
