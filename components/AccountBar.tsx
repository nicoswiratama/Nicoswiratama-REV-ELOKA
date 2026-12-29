import React from 'react';
import { Cloud, CloudOff, HardDrive, Loader, LogOut } from 'lucide-react';
import { isCloud } from '../lib/supabase';
import { canEdit, flush, useProfile, useSaveStatus } from '../lib/store';
import { logout } from './Root';

/** Status penyimpanan + identitas user di header. */
export const AccountBar: React.FC<{ orgData: boolean }> = ({ orgData }) => {
  const status = useSaveStatus();
  const profile = useProfile();
  if (!isCloud) return (
    <span className="flex items-center gap-1 text-xs font-bold text-amber-700" title="Supabase belum dihubungkan. Lihat README.">
      <HardDrive size={14} /> Tersimpan di browser ini saja
    </span>
  );
  return (
    <div className="flex items-center gap-4 text-xs font-bold">
      {!canEdit(orgData ? 'org' : 'property')
        ? <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800">Lihat saja, perubahan tidak disimpan</span>
        : status === 'saved' ? <span className="flex items-center gap-1 text-emerald-600"><Cloud size={14} /> Tersimpan</span>
        : status === 'saving' ? <span className="flex items-center gap-1 text-slate-500"><Loader size={14} className="animate-spin" /> Menyimpan...</span>
        : <button onClick={() => void flush()} className="flex items-center gap-1 text-rose-600"><CloudOff size={14} /> Belum tersimpan, coba lagi</button>}
      <span className="hidden md:block text-right leading-tight text-slate-700">
        {profile?.full_name || profile?.email}
        <span className="block text-slate-400 capitalize">{profile?.role}</span>
      </span>
      <button onClick={logout} aria-label="Keluar" title="Keluar" className="text-slate-400 hover:text-rose-600"><LogOut size={18} /></button>
    </div>
  );
};
