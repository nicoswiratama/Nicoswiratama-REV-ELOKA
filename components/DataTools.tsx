import React, { useCallback, useEffect, useRef, useState } from 'react';
import { isCloud, supabase } from '../lib/supabase';
import * as store from '../lib/store';

/** Backup, impor data lama, dan arsip properti (bagian bawah menu Settings). */
export const DataTools: React.FC = () => {
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [old] = useState(() => (isCloud ? store.readBrowserBackup() : null));
  const [archived, setArchived] = useState<{ id: string; name: string; deleted_at: string }[]>([]);
  const [properties] = store.useProperties();

  const loadArchive = useCallback(async () => {
    if (!isCloud) return;
    const { data } = await supabase!.rpc('archived_properties');
    setArchived(data ?? []);
  }, []);
  useEffect(() => { void loadArchive(); }, [loadArchive, properties.length]);

  if (!store.canManageProperties()) return null;

  const run = async (task: () => Promise<string>) => {
    setBusy(true); setMessage('');
    try { setMessage(await task()); }
    catch (e: any) { setMessage(e instanceof SyntaxError ? 'File bukan JSON yang valid.' : e?.message ?? String(e)); }
    finally { setBusy(false); }
  };
  const download = () => run(async () => {
    const backup = await store.exportBackup();
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `nico-rev-ai-backup-${backup.exportedAt.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    return `${backup.properties.length} properti diunduh.`;
  });
  const button = 'px-4 py-3 rounded-xl text-xs font-black uppercase bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50';

  return (
    <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm mt-8 space-y-4">
      <h3 className="font-black text-slate-800">Backup & impor data</h3>
      <p className="text-sm text-slate-500">Impor selalu membuat properti baru, tidak menimpa data yang sudah ada.</p>
      <div className="flex flex-wrap gap-3">
        <button className={button} disabled={busy} onClick={download}>Unduh backup</button>
        <button className={button} disabled={busy} onClick={() => file.current?.click()}>Impor file backup</button>
        {old && <button className={button} disabled={busy} onClick={() => run(async () => `${await store.importBackup(old)} properti dari browser ini berhasil diimpor.`)}>
          Impor data lama di browser ini ({old.properties.length} properti)
        </button>}
        <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={e => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void run(async () => `${await store.importBackup(JSON.parse(await f.text()))} properti berhasil diimpor.`);
        }} />
      </div>
      {message && <p role="status" className="text-sm font-bold text-indigo-700">{message}</p>}
      {archived.length > 0 && (
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <h4 className="text-sm font-black text-slate-700">Properti yang dihapus</h4>
          {archived.map(p => (
            <div key={p.id} className="flex justify-between items-center text-sm text-slate-600">
              <span>{p.name}</span>
              <button className="text-xs font-bold text-indigo-600 hover:underline" disabled={busy} onClick={() => run(async () => {
                const { error } = await supabase!.rpc('restore_property', { p_id: p.id });
                if (error) throw error;
                await store.pull();
                await loadArchive();
                return `${p.name} dipulihkan.`;
              })}>Pulihkan</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
