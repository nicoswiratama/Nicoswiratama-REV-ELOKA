import type { ForecastDay } from '../types';

const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/** Data contoh yang tetap (bukan acak), dipakai sampai user mengimpor forecast asli. */
export const sampleForecast = (): ForecastDay[] =>
  Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    return {
      date: `${d.getDate()}/${d.getMonth() + 1}`,
      day: DAYS[d.getDay()],
      occupancy: (weekend ? 85 : 55) + (i * 7) % 13,
      adr: weekend ? 1_500_000 : 1_100_000 + (i * 37_000) % 150_000,
      competitorPrice: 0,
      ourPrice: 0,
      pickup: (i * 3) % 10,
    };
  });

/** Angka format Indonesia maupun Inggris: "1.250.000", "1,250,000", "75,5", "75.5%", "Rp 900.000". */
export const parseNumber = (raw: string): number => {
  let s = raw.replace(/[^\d.,-]/g, '');
  if (!/\d/.test(s)) return NaN;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    const thousands = lastDot > lastComma ? /,/g : /\./g;
    s = s.replace(thousands, '');
  } else if (/^-?[1-9]\d{0,2}([.,]\d{3})+$/.test(s)) {
    s = s.replace(/[.,]/g, '');
  }
  return Number(s.replace(',', '.'));
};

const parseDate = (raw: string): Date | null => {
  let m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  let parts = m && [+m[1], +m[2], +m[3]];
  if (!parts) {
    m = raw.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); // hari/bulan/tahun
    parts = m && [+m[3], +m[2], +m[1]];
  }
  if (!parts) return null;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.getMonth() === parts[1] - 1 && d.getDate() === parts[2] ? d : null;
};

const splitLine = (line: string, sep: string) => {
  const out: string[] = [];
  let cur = '', quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === sep && !quoted) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  return [...out, cur.trim()];
};

/** Baca CSV template: Date, Occupancy (%), Pickup, ADR, RevPAR. */
export const parseForecastCsv = (text: string): ForecastDay[] => {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) throw new Error('File kosong.');
  const sep = [';', '\t', ','].find(s => lines[0].includes(s)) ?? ',';
  const head = splitLine(lines[0], sep).map(h => h.toLowerCase());
  const col = (name: string) => head.findIndex(h => h.startsWith(name));
  const [iDate, iOcc, iPickup, iAdr] = ['date', 'occupancy', 'pickup', 'adr'].map(col);
  if (iDate < 0 || iOcc < 0 || iAdr < 0) throw new Error('Kolom Date, Occupancy (%), dan ADR wajib ada. Pakai template yang disediakan.');

  return lines.slice(1).map((line, i) => {
    const c = splitLine(line, sep);
    const date = parseDate(c[iDate] ?? '');
    const occupancy = parseNumber(c[iOcc] ?? '');
    const adr = parseNumber(c[iAdr] ?? '');
    const pickup = iPickup >= 0 && c[iPickup] ? parseNumber(c[iPickup]) : 0;
    if (!date) throw new Error(`Baris ${i + 2}: tanggal "${c[iDate]}" tidak terbaca. Pakai format 2026-01-31 atau 31/01/2026.`);
    if (!(occupancy >= 0 && occupancy <= 100)) throw new Error(`Baris ${i + 2}: occupancy harus 0-100.`);
    if (!(adr >= 0) || Number.isNaN(pickup)) throw new Error(`Baris ${i + 2}: ADR atau pickup bukan angka.`);
    return { date: `${date.getDate()}/${date.getMonth() + 1}`, day: DAYS[date.getDay()], occupancy, adr, pickup, competitorPrice: 0, ourPrice: 0 };
  });
};
