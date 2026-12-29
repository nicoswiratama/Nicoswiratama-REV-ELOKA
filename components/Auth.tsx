import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { inputClass, linkButton, primaryButton, Screen } from './ui';

type Mode = 'login' | 'register' | 'forgot';

const message = (e: any) => {
  const m = String(e?.message ?? e);
  if (/invalid login credentials/i.test(m)) return 'Email atau password salah.';
  if (/not confirmed/i.test(m)) return 'Email belum dikonfirmasi. Cek inbox Anda dan klik link konfirmasinya.';
  if (/already registered/i.test(m)) return 'Email ini sudah terdaftar. Silakan login.';
  if (/rate limit/i.test(m)) return 'Terlalu sering mencoba. Tunggu beberapa menit lalu coba lagi.';
  if (/failed to fetch/i.test(m)) return 'Tidak bisa terhubung ke server. Cek koneksi internet.';
  return m;
};
const appUrl = () => window.location.origin + window.location.pathname;

export const AuthScreen: React.FC = () => {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const go = (m: Mode) => { setMode(m); setError(''); setInfo(''); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(''); setInfo('');
    try {
      if (mode === 'login') {
        const { error } = await supabase!.auth.signInWithPassword({ email, password });
        if (error) throw error;
        void supabase!.rpc('log_login').then(() => {});
      } else if (mode === 'register') {
        const { data, error } = await supabase!.auth.signUp({
          email, password, options: { data: { full_name: name.trim() }, emailRedirectTo: appUrl() },
        });
        if (error) throw error;
        if (!data.session) {
          setMode('login');
          setInfo('Pendaftaran diterima. Cek email Anda untuk konfirmasi, lalu login.');
        }
      } else {
        const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: appUrl() });
        if (error) throw error;
        setInfo('Kalau email ini terdaftar, link reset password sudah dikirim.');
      }
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  const titles: Record<Mode, [string, string]> = {
    login: ['Masuk ke NICO REV AI', 'Hotel revenue management'],
    register: ['Daftar akun', 'Akun baru perlu disetujui admin sebelum bisa dipakai.'],
    forgot: ['Lupa password', 'Kami kirim link untuk membuat password baru.'],
  };

  return (
    <Screen title={titles[mode][0]} subtitle={titles[mode][1]}>
      <form onSubmit={submit} className="space-y-4">
        {mode === 'register' && (
          <input className={inputClass} placeholder="Nama lengkap" aria-label="Nama lengkap" autoComplete="name" required value={name} onChange={e => setName(e.target.value)} />
        )}
        <input className={inputClass} type="email" placeholder="Email" aria-label="Email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
        {mode !== 'forgot' && (
          <input className={inputClass} type="password" placeholder={mode === 'register' ? 'Password (min. 8 karakter)' : 'Password'} aria-label="Password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={mode === 'register' ? 8 : undefined} required
            value={password} onChange={e => setPassword(e.target.value)} />
        )}
        {error && <p role="alert" className="text-sm font-bold text-rose-600">{error}</p>}
        {info && <p role="status" className="text-sm font-bold text-emerald-600">{info}</p>}
        <button className={primaryButton} disabled={busy}>
          {busy ? 'Memproses...' : mode === 'login' ? 'Masuk' : mode === 'register' ? 'Daftar' : 'Kirim link'}
        </button>
      </form>
      <div className="flex justify-between">
        {mode === 'login' ? <>
          <button className={linkButton} onClick={() => go('register')}>Daftar akun baru</button>
          <button className={linkButton} onClick={() => go('forgot')}>Lupa password?</button>
        </> : <button className={linkButton} onClick={() => go('login')}>Kembali ke login</button>}
      </div>
    </Screen>
  );
};

export const NewPasswordScreen: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase!.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(message(error)); else onDone();
  };
  return (
    <Screen title="Buat password baru">
      <form onSubmit={submit} className="space-y-4">
        <input className={inputClass} type="password" placeholder="Password baru (min. 8 karakter)" aria-label="Password baru" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
        {error && <p role="alert" className="text-sm font-bold text-rose-600">{error}</p>}
        <button className={primaryButton} disabled={busy}>Simpan password</button>
      </form>
    </Screen>
  );
};
