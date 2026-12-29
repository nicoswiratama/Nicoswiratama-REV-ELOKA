import React from 'react';
import { Loader } from 'lucide-react';

export const inputClass = 'w-full border-2 border-slate-100 bg-slate-50 p-3 rounded-xl outline-none focus:border-indigo-500 font-bold text-sm';
export const primaryButton = 'w-full bg-indigo-600 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-colors hover:bg-indigo-700 disabled:opacity-50';
export const linkButton = 'text-xs font-bold text-indigo-600 hover:underline';

export const Screen: React.FC<{ title: string; subtitle?: string; children?: React.ReactNode }> = ({ title, subtitle, children }) => (
  <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
    <div className="w-full max-w-md bg-white rounded-[32px] border border-slate-100 shadow-xl p-8 space-y-6">
      <div>
        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black mb-4">N</div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {children}
    </div>
  </div>
);

export const Loading: React.FC = () => (
  <div className="min-h-screen bg-slate-50 flex items-center justify-center">
    <Loader className="animate-spin text-indigo-600" size={32} aria-label="Memuat" />
  </div>
);
