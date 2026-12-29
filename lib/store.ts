import React, { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { MyProperty } from '../types';
import { isAdminRole, isCloud, Profile, supabase } from './supabase';

/**
 * Satu tempat untuk semua data aplikasi.
 * - Mode cloud: disimpan otomatis ke Supabase, dengan nomor versi supaya dua orang
 *   yang mengedit bersamaan tidak saling menimpa diam-diam.
 * - Mode lokal: disimpan ke localStorage browser ini.
 */

type Scope = 'org' | 'property' | 'user';

// Key yang tidak terdaftar di sini dianggap milik properti yang sedang aktif.
const KEY_SCOPES: Record<string, Scope> = {
  revmax_sop_data_v2: 'org',
  ecommerce_standard_setup_v600: 'org',
  revmax_active_tab: 'user',
  revmax_active_prop_id: 'user',
  revmax_chat_history: 'user',
  ecommerce_sop_tab_v600: 'user',
  property_type_v600: 'user',
  selected_ota_pricing_v1: 'user',
};
const PROPERTY_KEYS = [
  'revmax_camp_props', 'revmax_all_campaigns', 'revmax_camp_results', 'revmax_active_camp',
  'revmax_proposal_history', 'revmax_production_reports', 'revmax_events_v2', 'revmax_selected_area',
  'revmax_dashboard_insight', 'revmax_ai_recs_v3', 'revmax_bar_rate',
  'revmax_active_promotions', 'revmax_parity_analysis', 'revmax_reviews_data', 'revmax_review_responses',
  'revmax_reputation_score', 'revmax_guest_mood', 'revmax_ota_analyses', 'revmax_ota_checker_data_v1',
  'revmax_ota_checker_history_v1', 'revmax_property_rules_notes', 'revmax_market_intel',
  'revmax_comp_analysis', 'ota_static_rates_v1', 'ota_logics_v5', 'revmax_forecast_v1',
];
const PER_PROPERTY_LISTS = ['revmax_ota_analyses', 'revmax_property_rules_notes'];
const ORG_KEYS = Object.keys(KEY_SCOPES).filter(k => KEY_SCOPES[k] === 'org');

interface Cell {
  value: unknown;
  version: number;
  dirty: boolean;
  saving: Promise<void> | null;
  timer?: ReturnType<typeof setTimeout>;
  retries: number;
}
export type SaveStatus = 'saved' | 'saving' | 'error';

const cells = new Map<string, Cell>();       // "scope|scopeId|key"
const properties = new Map<string, Cell>();  // id properti, urut sesuai tanggal dibuat
const loadedProperties = new Set<string>();
const listeners = new Set<() => void>();
const noticeListeners = new Set<(message: string) => void>();

let profile: Profile | null = null;
let propertyList: MyProperty[] = [];
let status: SaveStatus = 'saved';
let since = '1970-01-01T00:00:00Z';
let stopped = false;

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const cellId = (scope: Scope, scopeId: string, key: string) => `${scope}|${scopeId}|${key}`;
const parseId = (id: string) => {
  const [scope, scopeId, ...rest] = id.split('|');
  return { scope: scope as Scope, scopeId, key: rest.join('|') };
};
const userId = () => profile?.id ?? 'local';

const emit = () => {
  propertyList = [...properties.values()].map(c => c.value as MyProperty);
  const all = [...cells.values(), ...properties.values()];
  status = all.some(c => c.dirty && c.retries > 0) ? 'error'
    : all.some(c => c.dirty || c.saving) ? 'saving' : 'saved';
  listeners.forEach(l => l());
};
const notify = (message: string) => noticeListeners.forEach(l => l(message));
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export const onNotice = (l: (message: string) => void) => {
  noticeListeners.add(l);
  return () => { noticeListeners.delete(l); };
};

// ---------- Hak akses (aturan sebenarnya ada di database) ----------

export const canEdit = (scope: Scope) => {
  if (!isCloud || scope === 'user') return true;
  if (scope === 'org') return isAdminRole(profile?.role);
  return profile?.role !== 'viewer' && profile !== null;
};
export const canManageProperties = () => !isCloud || isAdminRole(profile?.role);

// ---------- Mode lokal ----------

const LOCAL_CELLS = 'nicorev_cells_v1';
const LOCAL_PROPS = 'nicorev_properties_v1';

const saveLocal = () => {
  try {
    localStorage.setItem(LOCAL_CELLS, JSON.stringify([...cells].map(([id, c]) => [id, c.value])));
    localStorage.setItem(LOCAL_PROPS, JSON.stringify(propertyList));
  } catch {
    notify('Penyimpanan browser penuh. Data terakhir belum tersimpan.');
  }
};

const newCell = (value: unknown, version = 0): Cell => ({ value, version, dirty: false, saving: null, retries: 0 });

const readJson = (key: string): any => {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch { return undefined; }
};

/** Baca data mode lokal; kalau belum ada, pindahkan data format lama (satu untuk semua properti). */
const readLocal = (): { props: MyProperty[]; entries: [string, unknown][] } => {
  const props = readJson(LOCAL_PROPS);
  if (Array.isArray(props)) return { props, entries: readJson(LOCAL_CELLS) ?? [] };

  const oldProps: MyProperty[] = readJson('revmax_my_properties') ?? [];
  const entries: [string, unknown][] = [];
  if (!oldProps.length) return { props: [], entries };
  const oldActive = readJson('revmax_active_prop_id');
  const activeId = oldProps.some(p => p.id === oldActive) ? oldActive : oldProps[0].id;
  for (const [key, scope] of Object.entries(KEY_SCOPES)) {
    const v = readJson(key);
    if (v !== undefined) entries.push([cellId(scope, scope === 'org' ? 'org' : 'local', key), v]);
  }
  for (const key of PROPERTY_KEYS) {
    const v = readJson(key);
    if (v === undefined) continue;
    if (PER_PROPERTY_LISTS.includes(key) && Array.isArray(v)) {
      for (const p of oldProps) {
        const own = v.filter((x: any) => x?.propertyId === p.id);
        if (own.length) entries.push([cellId('property', p.id, key), own]);
      }
    } else entries.push([cellId('property', activeId, key), v]);
  }
  return { props: oldProps, entries };
};

export const initLocal = (defaults: MyProperty[]) => {
  if (properties.size) return;
  const { props, entries } = readLocal();
  (props.length ? props : defaults).forEach(p => properties.set(p.id, newCell(p)));
  entries.forEach(([id, v]) => cells.set(id, newCell(v)));
  emit();
};

// ---------- Mode cloud: memuat ----------

interface Row { scope: Scope; scope_id: string; key: string; value: unknown; version: number; updated_at: string }

const PAGE = 500;
async function fetchRows(build: () => any): Promise<any[]> {
  const out: any[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...data);
    if (data.length < PAGE) return out;
  }
}

const applyRow = (row: Row) => {
  const id = cellId(row.scope, row.scope_id, row.key);
  const cell = cells.get(id);
  if (!cell) cells.set(id, newCell(row.value, row.version));
  // Editan yang belum tersimpan tidak ditimpa; bentroknya ditangani saat menyimpan.
  else if (!cell.dirty && !cell.saving && row.version > cell.version) {
    cell.value = row.value;
    cell.version = row.version;
  }
};

const appData = () => supabase!.from('app_data').select('scope,scope_id,key,value,version,updated_at')
  .order('scope').order('scope_id').order('key');

async function refreshProperties() {
  const rows = await fetchRows(() => supabase!.from('properties').select('id,data,version').order('created_at').order('id'));
  const seen = new Set(rows.map(r => r.id));
  for (const [id, cell] of properties) {
    // versi 0 = baru dibuat di sini dan belum terkirim
    if (!seen.has(id) && cell.version > 0) forgetProperty(id);
  }
  for (const r of rows) {
    const cell = properties.get(r.id);
    if (!cell) { if (!deleting.has(r.id)) properties.set(r.id, newCell(r.data, r.version)); }
    else if (!cell.dirty && !cell.saving && r.version > cell.version) {
      cell.value = r.data;
      cell.version = r.version;
    }
  }
}

const deleting = new Set<string>();
const forgetProperty = (id: string) => {
  clearTimeout(properties.get(id)?.timer);
  properties.delete(id);
  loadedProperties.delete(id);
  for (const [cid, c] of cells) {
    if (cid.startsWith(`property|${id}|`)) { clearTimeout(c.timer); cells.delete(cid); }
  }
};

export async function initCloud(p: Profile) {
  profile = p;
  await refreshProperties();
  (await fetchRows(() => appData().in('scope', ['org', 'user']))).forEach(applyRow);
  emit();
}

export async function ensurePropertyLoaded(id: string) {
  if (!isCloud || loadedProperties.has(id)) return;
  (await fetchRows(() => appData().eq('scope', 'property').eq('scope_id', id))).forEach(applyRow);
  loadedProperties.add(id);
  emit();
}
export const isPropertyLoaded = (id: string) => !isCloud || loadedProperties.has(id);

export const setProfile = (p: Profile) => { profile = p; emit(); };

/** Ambil perubahan dari user lain. */
export async function pull() {
  if (!isCloud || stopped) return;
  await refreshProperties();
  const scopeIds = ['org', userId(), ...loadedProperties];
  const rows: Row[] = await fetchRows(() => appData().in('scope_id', scopeIds).gt('updated_at', since));
  rows.forEach(applyRow);
  const newest = rows.reduce((max, r) => Math.max(max, Date.parse(r.updated_at)), 0);
  // Mundur 30 detik supaya transaksi yang selesai belakangan tidak terlewat.
  if (newest) since = new Date(Math.max(Date.parse(since), newest - 30_000)).toISOString();
  emit();
}

// ---------- Mode cloud: menyimpan ----------

const DENIED = '42501';

async function send(cell: Cell, call: (value: unknown, base: number) => any, label: string) {
  const value = cell.value;
  cell.dirty = false;
  try {
    const { data, error } = await call(value, cell.version);
    if (error) throw error;
    cell.retries = 0;
    cell.version = data.version;
    if (!data.ok) {
      cell.value = data.value;
      cell.dirty = false;
      notify(`${label} baru saja diubah orang lain. Versi terbaru dimuat, silakan ulangi perubahan Anda.`);
    }
  } catch (e: any) {
    if (e?.code === DENIED || e?.code === '22023') {
      cell.retries = 0;
      cell.dirty = false;
      notify(`${label} tidak tersimpan: ${e.message}`);
      return;
    }
    console.error('Gagal menyimpan', label, e);
    cell.dirty = true;
    cell.retries += 1;
  }
}

function saveCell(id: string): Promise<void> {
  const isProp = !id.includes('|');
  const cell = isProp ? properties.get(id) : cells.get(id);
  if (!cell || stopped) return Promise.resolve();
  clearTimeout(cell.timer);
  if (cell.saving) return cell.saving.then(() => (cell.dirty && !cell.retries ? saveCell(id) : undefined));
  if (!cell.dirty) return Promise.resolve();

  const run = async () => {
    if (isProp) {
      await send(cell, (v, base) => supabase!.rpc('save_property', { p_id: id, p_data: v, p_base: base }),
        `Properti "${(cell.value as MyProperty).name}"`);
      return;
    }
    const { scope, scopeId, key } = parseId(id);
    if (scope === 'property' && properties.get(scopeId)?.version === 0) {
      // Properti baru harus tercatat dulu sebelum isinya.
      await saveCell(scopeId);
      if (properties.get(scopeId)?.version === 0) { cell.retries += 1; return; }
    }
    await send(cell, (v, base) => supabase!.rpc('save_app_data',
      { p_scope: scope, p_scope_id: scopeId, p_key: key, p_value: v, p_base: base }), 'Data ini');
  };
  cell.saving = run().finally(() => {
    cell.saving = null;
    if (cell.dirty) schedule(id, cell);
    emit();
  });
  emit();
  return cell.saving;
}

const schedule = (id: string, cell: Cell) => {
  clearTimeout(cell.timer);
  cell.timer = setTimeout(() => saveCell(id), cell.retries ? Math.min(30_000, 1000 * 2 ** cell.retries) : 700);
};

export async function flush() {
  const ids = [...properties, ...cells].filter(([, c]) => c.dirty || c.saving).map(([id]) => id);
  await Promise.all(ids.map(saveCell));
}
export const hasUnsaved = () => isCloud && status !== 'saved';

/** Hentikan semua penulisan (dipakai saat logout / akses dicabut, sebelum halaman dimuat ulang). */
export const stop = () => { stopped = true; };

const write = (id: string, cell: Cell, value: unknown, persist: boolean) => {
  cell.value = value;
  if (isCloud && persist) { cell.dirty = true; cell.retries = 0; schedule(id, cell); }
  emit();
  if (!isCloud) saveLocal();
};

const setCell = (id: string, value: unknown) => {
  let cell = cells.get(id);
  if (!cell) cells.set(id, cell = newCell(undefined));
  write(id, cell, value, canEdit(parseId(id).scope));
};

// ---------- Properti ----------

export const updateProperties = (next: MyProperty[]) => {
  const keep = new Set(next.map(p => p.id));
  for (const p of next) {
    const cell = properties.get(p.id);
    if (!cell) {
      if (!canManageProperties()) continue;
      const created = newCell(p);
      properties.set(p.id, created);
      loadedProperties.add(p.id);
      write(p.id, created, p, true);
    } else if (!same(cell.value, p)) write(p.id, cell, p, canEdit('property'));
  }
  for (const id of [...properties.keys()]) if (!keep.has(id)) void removeProperty(id);
};

async function removeProperty(id: string) {
  if (!canManageProperties()) return;
  const cell = properties.get(id)!;
  if (isCloud) {
    deleting.add(id);
    try {
      if (cell.saving) await cell.saving;
      if (cell.version > 0) {
        const { error } = await supabase!.rpc('delete_property', { p_id: id });
        if (error) { notify(`Properti gagal dihapus: ${error.message}`); return; }
      }
    } finally { deleting.delete(id); }
  }
  forgetProperty(id);
  emit();
  if (!isCloud) saveLocal();
}

// ---------- Backup ----------

export interface Backup {
  app: 'nico-rev-ai';
  exportedAt: string;
  properties: { property: MyProperty; data: Record<string, unknown> }[];
  org: Record<string, unknown>;
}

const collect = (scope: Scope, scopeId: string) => {
  const prefix = `${scope}|${scopeId}|`;
  const out: Record<string, unknown> = {};
  for (const [id, c] of cells) if (id.startsWith(prefix)) out[id.slice(prefix.length)] = c.value;
  return out;
};

export async function exportBackup(): Promise<Backup> {
  for (const id of [...properties.keys()]) await ensurePropertyLoaded(id);
  return {
    app: 'nico-rev-ai',
    exportedAt: new Date().toISOString(),
    properties: propertyList.map(p => ({ property: p, data: collect('property', p.id) })),
    org: collect('org', 'org'),
  };
}

/** Data lama di browser ini (sebelum ada login), kalau ada. */
export const readBrowserBackup = (): Backup | null => {
  const { props, entries } = readLocal();
  if (!props.length) return null;
  const pick = (prefix: string) => Object.fromEntries(
    entries.filter(([id]) => id.startsWith(prefix)).map(([id, v]) => [id.slice(prefix.length), v]));
  return {
    app: 'nico-rev-ai',
    exportedAt: new Date().toISOString(),
    properties: props.map(p => ({ property: p, data: pick(`property|${p.id}|`) })),
    org: pick('org|org|'),
  };
};

/** Impor selalu membuat properti baru dan tidak pernah menimpa yang sudah ada. */
export async function importBackup(b: Backup): Promise<number> {
  if (b?.app !== 'nico-rev-ai' || !Array.isArray(b.properties)
    || b.properties.some(x => typeof x?.property?.name !== 'string' || !x.data)) {
    throw new Error('File ini bukan backup NICO REV AI.');
  }
  for (const { property, data } of b.properties) {
    const id = newPropertyId();
    updateProperties([...propertyList, { ...property, id, competitors: property.competitors ?? [] }]);
    for (const [key, v] of Object.entries(data)) {
      if (!PROPERTY_KEYS.includes(key)) continue;
      setCell(cellId('property', id, key), PER_PROPERTY_LISTS.includes(key) && Array.isArray(v)
        ? v.map((x: any) => ({ ...x, propertyId: id })) : v);
    }
  }
  for (const [key, v] of Object.entries(b.org ?? {})) {
    if (ORG_KEYS.includes(key) && !cells.has(cellId('org', 'org', key))) setCell(cellId('org', 'org', key), v);
  }
  if (isCloud) {
    await flush();
    if (hasUnsaved()) throw new Error('Sebagian data belum terkirim. Jangan tutup halaman, sistem mencoba lagi otomatis.');
  }
  return b.properties.length;
}

export const newPropertyId = () => `prop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// ---------- Hook React ----------

export const useSaveStatus = () => useSyncExternalStore(subscribe, () => status);
export const useProfile = () => useSyncExternalStore(subscribe, () => profile);

export function useProperties(): [MyProperty[], React.Dispatch<React.SetStateAction<MyProperty[]>>] {
  const list = useSyncExternalStore(subscribe, () => propertyList);
  const set = useCallback((next: React.SetStateAction<MyProperty[]>) => {
    updateProperties(typeof next === 'function' ? next(propertyList) : next);
  }, []);
  return [list, set];
}

const ACTIVE_KEY = 'revmax_active_prop_id';
export const getActivePropertyId = () => {
  const saved = cells.get(cellId('user', userId(), ACTIVE_KEY))?.value as string | undefined;
  return saved && properties.has(saved) ? saved : propertyList[0]?.id ?? '';
};
export const useActivePropertyId = (): [string, (id: string) => void] => [
  useSyncExternalStore(subscribe, getActivePropertyId),
  useCallback((id: string) => setCell(cellId('user', userId(), ACTIVE_KEY), id), []),
];

/** Seperti useState, tapi tersimpan. Nilai null/kosong berarti memakai defaultValue. */
export function useStickyState<T>(defaultValue: T, key: string): [T, React.Dispatch<React.SetStateAction<T>>] {
  const scope = KEY_SCOPES[key] ?? 'property';
  const activeId = useSyncExternalStore(subscribe, getActivePropertyId);
  const id = cellId(scope, scope === 'org' ? 'org' : scope === 'user' ? userId() : activeId, key);
  // Default berupa objek dibekukan per data supaya tidak memicu render berulang.
  const frozen = useMemo(() => defaultValue, [id]);
  const fallback = typeof defaultValue === 'object' ? frozen : defaultValue;
  const stored = useSyncExternalStore(subscribe, () => cells.get(id)?.value) as T | null | undefined;

  // `id` ikut terkunci di sini: hasil AI yang selesai setelah user pindah properti
  // tetap masuk ke properti asalnya.
  const set = useCallback((next: React.SetStateAction<T>) => {
    const current = (cells.get(id)?.value ?? fallback) as T;
    const value = typeof next === 'function' ? (next as (prev: T) => T)(current) : next;
    if (!same(current, value)) setCell(id, value ?? null);
  }, [id, fallback]);

  return [(stored ?? fallback) as T, set];
}

export const resetStickyState = (key: string) =>
  setCell(cellId(KEY_SCOPES[key] ?? 'property', getActivePropertyId(), key), null);

if (typeof window !== 'undefined' && isCloud) {
  window.addEventListener('beforeunload', e => { if (!stopped && hasUnsaved()) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) void flush(); });
}
