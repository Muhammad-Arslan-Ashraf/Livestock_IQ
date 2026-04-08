import React, { useState, useCallback } from 'react';
import {
  FileSpreadsheet, LayoutDashboard, MapPin, Pill,
  Users, Upload, DollarSign, Activity, BarChart2,
  GitCompare, Users2
} from 'lucide-react';
import UploadScreen from './components/UploadScreen';
import StatCard from './components/StatCard';
import OverviewTab from './components/OverviewTab';
import DistrictTab from './components/DistrictTab';
import MedicineTab from './components/MedicineTab';
import SalesmanTab from './components/SalesmanTab';
import CompareTab from './components/CompareTab';
import { parseExcel } from './utils/excelParser';

const fmt = (n) => n >= 1e6 ? `₨${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `₨${(n / 1e3).toFixed(1)}K` : `₨${n}`;

const TABS = [
  { id: 'overview',  label: 'Overview',   icon: LayoutDashboard },
  { id: 'district',  label: 'Districts',  icon: MapPin },
  { id: 'medicine',  label: 'Medicines',  icon: Pill },
  { id: 'salesman',  label: 'Salesmen',   icon: Users },
  { id: 'compare',   label: 'Compare',    icon: GitCompare, highlight: true },
];

export default function App() {
  const [data, setData]         = useState(null);
  const [fileName, setFileName] = useState('');
  const [tab, setTab]           = useState('overview');

  const handleParsed = useCallback((parsed, name) => {
    setData(parsed);
    setFileName(name);
    setTab('overview');
  }, []);

  const reset = () => { setData(null); setFileName(''); };

  if (!data) return <UploadScreen onParsed={handleParsed} />;

  const { summary } = data;

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#060b14' }}>

      {/* Sidebar */}
      <aside className="w-56 flex flex-col border-r border-white/[0.06] flex-shrink-0"
        style={{ background: 'rgba(6,11,20,0.98)' }}>

        <div className="flex items-center gap-2.5 px-4 py-5 border-b border-white/[0.06]">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center flex-shrink-0">
            <FileSpreadsheet size={15} className="text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm font-display">Livestock IQ</p>
            <p className="text-slate-500 text-xs">Sales Analyzer</p>
          </div>
        </div>

        <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
          <p className="text-slate-600 text-xs px-3 pt-3 pb-1 uppercase tracking-wider font-medium">Analysis</p>
          {TABS.filter(t => t.id !== 'compare').map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all
                ${tab === id ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20' : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.04]'}`}>
              <Icon size={16} />
              {label}
            </button>
          ))}

          <p className="text-slate-600 text-xs px-3 pt-4 pb-1 uppercase tracking-wider font-medium">Tools</p>
          <button onClick={() => setTab('compare')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all
              ${tab === 'compare'
                ? 'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.04]'}`}>
            <GitCompare size={16} />
            <span>Compare</span>
            <span className="ml-auto text-xs px-1.5 py-0.5 bg-violet-500/20 text-violet-400 rounded-md font-medium">New</span>
          </button>
        </nav>

        {/* File info */}
        <div className="p-3 border-t border-white/[0.06] space-y-2">
          <div className="p-3 rounded-xl bg-slate-900/60 border border-white/[0.06]">
            <p className="text-slate-500 text-xs mb-1">Loaded File</p>
            <p className="text-teal-400 text-xs font-medium truncate">{fileName}</p>
            <p className="text-slate-600 text-xs mt-1">{data.meta?.totalRows} records · {data.meta?.sheetName}</p>
          </div>
          <button onClick={reset}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-white border border-white/[0.06] hover:border-teal-500/30 rounded-xl transition-all hover:bg-teal-500/5">
            <Upload size={13} /> Nai File Upload
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06] flex-shrink-0"
          style={{ background: 'rgba(6,11,20,0.95)' }}>
          <div>
            <h1 className="text-white font-bold font-display text-lg flex items-center gap-2">
              {TABS.find(t => t.id === tab)?.label}
              {tab !== 'compare' && (
                <span className="text-xs font-normal text-slate-500 bg-slate-800 px-2 py-0.5 rounded-full ml-1">
                  {summary.uniqueDistricts.length} districts
                </span>
              )}
            </h1>
            <p className="text-slate-500 text-xs mt-0.5">
              {tab === 'compare'
                ? 'Do mahine ki files upload kar ke comparison dekhein'
                : `${summary.uniqueSalesmen.length} salesmen · ${summary.medNames.length} medicines detected`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 bg-teal-500/10 border border-teal-500/20 rounded-xl text-xs text-teal-400 font-medium">
              ✓ {data.meta?.totalRows} rows loaded
            </div>
          </div>
        </header>

        {/* Stat Cards — hidden on compare tab */}
        {tab !== 'compare' && (
          <div className="px-6 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4 border-b border-white/[0.04] flex-shrink-0">
            <StatCard icon={DollarSign} label="Total Sales"    value={fmt(summary.totalSales)}    sub="Grand total"                    color="#14b8a6" />
            <StatCard icon={Activity}   label="Medicine Sales" value={fmt(summary.totalMedSales)} sub={`${summary.medNames.length} medicines`} color="#6366f1" />
            <StatCard icon={Users2}     label="Salesmen"       value={summary.uniqueSalesmen.length} sub={`${summary.uniqueDistricts.length} districts`} color="#f59e0b" />
            <StatCard icon={BarChart2}  label="Avg/Salesman"   value={summary.uniqueSalesmen.length > 0 ? fmt(Math.round(summary.totalSales / summary.uniqueSalesmen.length)) : '₨0'} sub="Per salesman sales" color="#ec4899" />
          </div>
        )}

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-screen-xl mx-auto">
            {tab === 'overview'  && <OverviewTab  data={data} />}
            {tab === 'district'  && <DistrictTab  data={data} />}
            {tab === 'medicine'  && <MedicineTab  data={data} />}
            {tab === 'salesman'  && <SalesmanTab  data={data} />}
            {tab === 'compare'   && <CompareTab   parseExcel={parseExcel} />}
          </div>
        </div>
      </main>
    </div>
  );
}
