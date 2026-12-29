import React, { useCallback, useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { isAdminRole, Profile, Role, Status, supabase } from '../lib/supabase';
import { useProfile, useProperties } from '../lib/store';
import { inputClass } from './ui';

interface Log { id: number; at: string; actor_email: string | null; action: string; target: string; detail: any }

const ROLE_INFO: Record<Role, string> = {
  master: 'Akses penuh, termasuk menghapus user',
  admin: 'Semua properti, SOP, dan mengatur editor/viewer',
  editor: 'Lihat dan ubah properti yang ditugaskan',
  viewer: 'Hanya lihat properti yang ditugaskan',
};
const STATUS: Record<Status, [string, string]> = {
  pending: ['Menunggu', 'bg-amber-100 text-amber-700'],
  active: ['Aktif', 'bg-emerald-100 text-emerald-700'],
  suspended: ['Nonaktif', 'bg-rose-100 text-rose-700'],
};
const ACTIONS: Record<string, string> = {
  'user.register': 'mendaftar', 'user.login': 'login', 'user.update': 'mengubah akses', 'user.delete': 'menghapus user',
  'property.create': 'menambah properti', 'property.update': 'mengubah properti', 'property.archive': 'menghapus properti',
  'property.restore': 'memulihkan properti', 'data.update': 'mengubah data',
};
const online = (p: Profile) => !!p.last_seen_at && Date.now() - Date.parse(p.last_seen_at) < 130_000;
const time = (v: string | null) => v ? new Date(v).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'Belum pernah';

const UserRow: React.FC<{ user: Profile; assigned: string[]; me: Profile; onChange: () => void }> = ({ user, assigned, me, onChange }) => {
  const [properties] = useProperties();
  const [role, setRole] = useState(user.role);
  const [ids, setIds] = useState(assigned);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setRole(user.role); setIds(assigned); }, [user.role, assigned.join()]);

  const locked = user.id === me.id || (me.role !== 'master' && isAdminRole(user.role));
  const roles: Role[] = me.role === 'master' ? ['master', 'admin', 'editor', 'viewer'] : ['editor', 'viewer'];
  const changed = role !== user.role || [...ids].sort().join() !== [...assigned].sort().join();

  const run = async (call: () => PromiseLike<{ error: any }>) => {
    setBusy(true); setError('');
    const { error } = await call();
    setBusy(false);
    if (error) setError(error.message); else onChange();
  };
  const save = (status: Status) => run(() => supabase!.rpc('admin_update_user', {
    p_user: user.id, p_role: role, p_status: status, p_property_ids: isAdminRole(role) ? [] : ids,
  }));
  const button = 'px-3 py-2 rounded-xl text-xs font-bold disabled:opacity-40';

  return (
    <div data-user={user.email} className="p-5 bg-white rounded-2xl border border-slate-100 space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="min-w-0">
          <p className="font-black text-slate-800 truncate">{user.full_name || user.email}{user.id === me.id && ' (Anda)'}</p>
          <p className="text-xs text-slate-500">{user.email} · {online(user) ? <b className="text-emerald-600">Online</b> : `Terakhir online: ${time(user.last_seen_at)}`}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${STATUS[user.status][1]}`}>{STATUS[user.status][0]}</span>
          <select aria-label={`Level ${user.email}`} disabled={locked || busy} value={role} onChange={e => setRole(e.target.value as Role)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold capitalize">
            {(roles.includes(user.role) ? roles : [user.role, ...roles]).map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      {!locked && <>
        <p className="text-xs text-slate-500">{ROLE_INFO[role]}</p>
        {!isAdminRole(role) && (
          <div className="flex flex-wrap gap-2">
            {properties.map(p => (
              <label key={p.id} className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${ids.includes(p.id) ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                <input type="checkbox" checked={ids.includes(p.id)} onChange={e => setIds(e.target.checked ? [...ids, p.id] : ids.filter(i => i !== p.id))} />
                {p.name}
              </label>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {user.status === 'active'
            ? <>
                <button className={`${button} bg-indigo-600 text-white`} disabled={busy || !changed} onClick={() => save('active')}>Simpan akses</button>
                <button className={`${button} bg-slate-100 text-slate-600`} disabled={busy} onClick={() => save('suspended')}>Nonaktifkan</button>
              </>
            : <button className={`${button} bg-emerald-600 text-white`} disabled={busy} onClick={() => save('active')}>{user.status === 'pending' ? 'Setujui' : 'Aktifkan lagi'}</button>}
          {me.role === 'master' && (
            <button className={`${button} bg-rose-50 text-rose-600 flex items-center gap-1`} disabled={busy} onClick={() => {
              if (confirm(`Hapus akun ${user.email} secara permanen? Data properti yang pernah diubahnya tetap ada.`)) {
                void run(() => supabase!.rpc('admin_delete_user', { p_user: user.id }));
              }
            }}><Trash2 size={14} /> Hapus user</button>
          )}
        </div>
      </>}
      {error && <p role="alert" className="text-sm font-bold text-rose-600">{error}</p>}
    </div>
  );
};

export const UsersView: React.FC = () => {
  const me = useProfile();
  const [properties] = useProperties();
  const [users, setUsers] = useState<Profile[]>([]);
  const [members, setMembers] = useState<{ property_id: string; user_id: string }[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [u, m, l] = await Promise.all([
      supabase!.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase!.from('property_members').select('*'),
      supabase!.from('activity_log').select('*').order('id', { ascending: false }).limit(50),
    ]);
    const failed = u.error ?? m.error ?? l.error;
    if (failed) { setError(failed.message); return; }
    setError('');
    setUsers(u.data as Profile[]); setMembers(m.data!); setLogs(l.data as Log[]);
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(() => { if (!document.hidden) void load(); }, 30_000);
    return () => clearInterval(t);
  }, [load]);

  if (!me || !isAdminRole(me.role)) return <p className="font-bold text-slate-500">Menu ini hanya untuk master dan admin.</p>;

  const q = search.trim().toLowerCase();
  const order: Status[] = ['pending', 'active', 'suspended'];
  const shown = users
    .filter(u => !q || u.email.toLowerCase().includes(q) || u.full_name.toLowerCase().includes(q))
    .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));

  const describe = (l: Log) => {
    const where = l.detail?.property ? ` (${l.detail.property})` : '';
    const extra = l.action === 'user.update' ? `: ${l.detail.role}, ${STATUS[l.detail.status as Status]?.[0].toLowerCase()}` : '';
    return `${ACTIONS[l.action] ?? l.action} ${l.action === 'user.register' ? '' : l.target}${extra}${where}`;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 animate-fade-in">
      <section className="xl:col-span-2 space-y-4">
        <div className="flex flex-wrap gap-4 text-sm font-bold text-slate-600">
          <span>{users.length} user</span>
          <span>{users.filter(online).length} online</span>
          <span className="text-amber-700">{users.filter(u => u.status === 'pending').length} menunggu persetujuan</span>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${inputClass} pl-10`} placeholder="Cari nama atau email" aria-label="Cari user" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        {error && <p role="alert" className="text-sm font-bold text-rose-600">{error}</p>}
        {shown.map(u => (
          <UserRow key={u.id} user={u} me={me} onChange={load}
            assigned={members.filter(m => m.user_id === u.id && properties.some(p => p.id === m.property_id)).map(m => m.property_id)} />
        ))}
      </section>
      <section className="bg-white rounded-2xl border border-slate-100 p-6 h-fit">
        <h3 className="font-black text-slate-800 mb-4">Aktivitas terakhir</h3>
        <ul className="space-y-3 max-h-[70vh] overflow-y-auto">
          {logs.map(l => (
            <li key={l.id} className="text-xs text-slate-600">
              <b className="text-slate-800">{l.actor_email ?? 'Sistem'}</b> {describe(l)}
              <span className="block text-slate-400">{time(l.at)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
