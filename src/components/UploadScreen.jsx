import React, { useCallback, useState } from 'react';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

export default function UploadScreen({ onParsed }) {
  const [drag, setDrag]     = useState(false);
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [errMsg, setErrMsg] = useState('');

  const process = useCallback(async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx','xls','csv'].includes(ext)) {
      setStatus('error'); setErrMsg('Sirf .xlsx, .xls ya .csv files support hoti hain'); return;
    }
    setStatus('loading');
    try {
      const { parseExcel } = await import('../utils/excelParser');
      const data = await parseExcel(file);
      if (data.records.length === 0) {
        setStatus('error'); setErrMsg('File mein koi data nahi mila. Columns check karein.'); return;
      }
      onParsed(data, file.name);
    } catch (e) {
      setStatus('error'); setErrMsg('File parse nahi ho saki: ' + e.message);
    }
  }, [onParsed]);

  const onDrop = (e) => {
    e.preventDefault(); setDrag(false);
    process(e.dataTransfer.files[0]);
  };
  const onFile = (e) => process(e.target.files[0]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(20,184,166,0.08) 0%, #060b14 60%)' }}>

      {/* Logo */}
      <div className="flex items-center gap-3 mb-10">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-500/20">
          <FileSpreadsheet size={22} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold font-display text-white">Livestock Analyzer</h1>
          <p className="text-slate-400 text-sm">District · Salesman · Medicine Sales Intelligence</p>
        </div>
      </div>

      {/* Upload box */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={`w-full max-w-xl rounded-3xl border-2 border-dashed transition-all duration-300 p-12 text-center cursor-pointer
          ${drag ? 'border-teal-400 bg-teal-500/5 scale-105' : 'border-slate-700 hover:border-teal-600 hover:bg-teal-500/5'}`}
        onClick={() => document.getElementById('fileInput').click()}
      >
        <input id="fileInput" type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={onFile} />

        {status === 'loading' ? (
          <div className="flex flex-col items-center gap-4">
            <Loader2 size={40} className="text-teal-400 animate-spin" />
            <p className="text-slate-300 font-medium">Excel file analyze ho rahi hai...</p>
            <p className="text-slate-500 text-sm">Columns detect ho rahe hain</p>
          </div>
        ) : status === 'error' ? (
          <div className="flex flex-col items-center gap-4">
            <AlertCircle size={40} className="text-rose-400" />
            <p className="text-rose-300 font-medium">{errMsg}</p>
            <button onClick={(e) => { e.stopPropagation(); setStatus('idle'); }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm transition-colors">
              Dobara Try Karein
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
              <Upload size={32} className="text-teal-400" />
            </div>
            <div>
              <p className="text-white font-semibold text-lg mb-1">Excel File Yahan Drop Karein</p>
              <p className="text-slate-400 text-sm">ya click karke select karein</p>
            </div>
            <div className="flex gap-2 flex-wrap justify-center">
              {['.xlsx','.xls','.csv'].map(f => (
                <span key={f} className="px-3 py-1 bg-slate-800 border border-slate-700 rounded-full text-xs text-slate-400">{f}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-3 gap-4 mt-8 w-full max-w-xl">
        {[
          { icon:'📊', title:'District Analysis', desc:'Har district ki sales, animals aur performance' },
          { icon:'💊', title:'Medicine Tracking', desc:'50+ medicines ki sales district wise' },
          { icon:'👤', title:'Salesman Report', desc:'Admin aur salesman wise breakdown' },
        ].map(c => (
          <div key={c.title} className="gcard p-4 text-center">
            <div className="text-2xl mb-2">{c.icon}</div>
            <p className="text-white text-xs font-semibold mb-1">{c.title}</p>
            <p className="text-slate-500 text-xs">{c.desc}</p>
          </div>
        ))}
      </div>

      <p className="text-slate-600 text-xs mt-8 max-w-md text-center">
        Sample Excel chahiye? Dashboard ke andar se download kar sakte hain.<br/>
        Aapka data browser mein hi rehta hai — server par nahi jata.
      </p>
    </div>
  );
}
