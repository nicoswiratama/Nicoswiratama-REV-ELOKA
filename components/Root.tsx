import React, { useCallback, useEffect, useRef, useState } from 'react';
import App, { initialMyProperties } from '../App';
import { isCloud, Profile, supabase } from '../lib/supabase';
import * as store from '../lib/store';
import { AuthScreen, NewPasswordScreen } from './Auth';
import { inputClass, linkButton, Loading, primaryButton, Screen } from './ui';

export const logout = async () => {
  await store.flush();
  if (store.hasUnsaved() && !confirm('Ada perubahan yang belum tersimpan. Tetap keluar?')) return;
  store.stop();
  await supabase!.auth.signOut({ scope: 'local' });
  window.location.reload(); // buang semua data dari memori
};

const Root: React.FC = () => (isCloud ? <CloudRoot /> : <LocalRoot />);
export default Root;

const LocalRoot: React.FC = () => {
  store.initLocal(initialMyProperties);
  const [id] = store.useActivePropertyId();
  return <><Notices /><App key={id} /></>;
};

const CloudRoot: React.FC = () => {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [recovering, setRecovering] = useState(false);
  const current = useRef<string | null>(null);

  useEffect(() => {
    const { data } = supabase!.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      const next = session?.user.id ?? null;
      if (current.current && current.current !== next) {
        // Logout atau ganti akun dari tab lain: jangan campur data dua user.
        store.stop();
        window.location.reload();
        return;
      }
      current.current = next;
      setUserId(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (userId === undefined) return <Loading />;
  if (!userId) return <AuthScreen />;
  if (recovering) return <NewPasswordScreen onDone={() => setRecovering(false)} />;
  return <Session />;
};

const touch = async (): Promise<Profile | null> => {
  const { data, error } = await supabase!.rpc('touch_session');
  if (error) throw error;
  return data?.id ? data : null;
};

/** Memeriksa status akun, memuat data, lalu menjaga keduanya tetap terbaru. */
const Session: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(false);

  const check = useCallback(async () => {
    const p = await touch();
    if (active.current && (!p || p.status !== 'active')) {
      store.stop(); // akses dicabut saat sedang dipakai
      window.location.reload();
      return;
    }
    if (p?.status === 'active') {
      if (!active.current) {
        await store.initCloud(p);
        active.current = true;
        setReady(true);
      } else store.setProfile(p);
    }
    setProfile(p);
  }, []);

  const start = useCallback(() => {
    setError('');
    check().catch(e => setError(e?.message ?? String(e)));
  }, [check]);

  useEffect(() => {
    start();
    const every = (ms: number, fn: () => Promise<unknown>) => setInterval(() => {
      if (!document.hidden) fn().catch(e => console.warn('Sinkronisasi tertunda', e));
    }, ms);
    const a = every(60_000, check);
    const b = every(15_000, async () => { if (active.current) await store.pull(); });
    return () => { clearInterval(a); clearInterval(b); };
  }, [start, check]);

  if (error && !ready) return (
    <Screen title="Data gagal dimuat" subtitle={error}>
      <button className={primaryButton} onClick={start}>Coba lagi</button>
      <button className={linkButton} onClick={logout}>Keluar</button>
    </Screen>
  );
  if (profile === undefined) return <Loading />;
  if (!profile || profile.status === 'suspended') return (
    <Screen title="Akses dinonaktifkan" subtitle="Hubungi admin kalau menurut Anda ini keliru.">
      <button className={primaryButton} onClick={logout}>Keluar</button>
    </Screen>
  );
  if (profile.status === 'pending') return (
    <Screen title="Menunggu persetujuan" subtitle={`Akun ${profile.email} sudah terdaftar. Admin perlu mengaktifkannya dan memilih properti Anda.`}>
      <button className={primaryButton} onClick={start}>Cek lagi</button>
      <button className={linkButton} onClick={logout}>Keluar</button>
    </Screen>
  );
  return ready ? <><Notices /><PropertyGate /></> : <Loading />;
};

const PropertyGate: React.FC = () => {
  const [properties, setProperties] = store.useProperties();
  const [id] = store.useActivePropertyId();
  const [loaded, setLoaded] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [rooms, setRooms] = useState('');

  useEffect(() => {
    if (!id) return;
    let live = true;
    setError('');
    store.ensurePropertyLoaded(id)
      .then(() => { if (live) setLoaded(id); })
      .catch(e => { if (live) setError(e?.message ?? String(e)); });
    return () => { live = false; };
  }, [id, attempt]);

  if (!properties.length) {
    if (!store.canManageProperties()) return (
      <Screen title="Belum ada properti" subtitle="Akun Anda aktif, tapi belum ditugaskan ke properti mana pun. Hubungi admin.">
        <button className={linkButton} onClick={logout}>Keluar</button>
      </Screen>
    );
    return (
      <Screen title="Tambah properti pertama" subtitle="Detail lain dan impor data lama bisa diatur nanti di menu Settings.">
        <form className="space-y-4" onSubmit={e => {
          e.preventDefault();
          setProperties([{ id: store.newPropertyId(), name: name.trim(), price: Number(price), rating: 0, totalRooms: Number(rooms), url: '', competitors: [] }]);
        }}>
          <input className={inputClass} placeholder="Nama properti" aria-label="Nama properti" required value={name} onChange={e => setName(e.target.value)} />
          <input className={inputClass} type="number" min="1" placeholder="Harga dasar (IDR)" aria-label="Harga dasar" required value={price} onChange={e => setPrice(e.target.value)} />
          <input className={inputClass} type="number" min="1" placeholder="Jumlah kamar" aria-label="Jumlah kamar" required value={rooms} onChange={e => setRooms(e.target.value)} />
          <button className={primaryButton}>Simpan properti</button>
        </form>
        <button className={linkButton} onClick={logout}>Keluar</button>
      </Screen>
    );
  }
  if (error) return (
    <Screen title="Data properti gagal dimuat" subtitle={error}>
      <button className={primaryButton} onClick={() => setAttempt(a => a + 1)}>Coba lagi</button>
    </Screen>
  );
  // key: pindah properti = tampilan mulai bersih, tidak ada sisa properti sebelumnya
  return loaded === id || store.isPropertyLoaded(id) ? <App key={id} /> : <Loading />;
};

const Notices: React.FC = () => {
  const [items, setItems] = useState<{ id: number; text: string }[]>([]);
  const next = useRef(0);
  useEffect(() => store.onNotice(text => {
    const id = next.current++;
    setItems(prev => [...prev.filter(i => i.text !== text), { id, text }]);
    setTimeout(() => setItems(prev => prev.filter(i => i.id !== id)), 8000);
  }), []);
  return (
    <div role="status" className="fixed top-4 left-1/2 -translate-x-1/2 z-[500] space-y-2 w-full max-w-lg px-4">
      {items.map(i => <div key={i.id} className="bg-slate-900 text-white text-sm font-bold rounded-2xl px-5 py-4 shadow-2xl">{i.text}</div>)}
    </div>
  );
};
