// Perantara ke Gemini. API key disimpan sebagai secret GEMINI_API_KEY di Supabase,
// jadi tidak pernah ikut terkirim ke browser. Hanya user berstatus aktif yang bisa memakai.
declare const Deno: any;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const MODEL = 'gemini-3-flash-preview';
const MAX_CHARS = 200_000;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'Method not allowed' });

  const authorization = req.headers.get('Authorization');
  if (!authorization) return reply(401, { error: 'Belum login' });

  const quota = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/consume_ai_quota`, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      apikey: req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      'Content-Type': 'application/json',
    },
    body: '{}',
  });
  if (!quota.ok) return reply(403, { error: 'Akses AI ditolak' });
  if ((await quota.json()) !== true) return reply(429, { error: 'Kuota AI harian Anda sudah habis' });

  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) return reply(500, { error: 'GEMINI_API_KEY belum diisi di Supabase' });

  let input: any;
  try { input = await req.json(); } catch { return reply(400, { error: 'JSON tidak valid' }); }
  const { prompt, systemInstruction, responseSchema } = input ?? {};
  if (typeof prompt !== 'string' || !prompt || prompt.length > MAX_CHARS) {
    return reply(400, { error: 'Prompt kosong atau terlalu panjang' });
  }

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      ...(typeof systemInstruction === 'string' ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
      ...(responseSchema ? { generationConfig: { responseMimeType: 'application/json', responseSchema } } : {}),
    }),
  });
  if (!res.ok) {
    console.error('Gemini', res.status, await res.text());
    return reply(502, { error: `Gemini menolak permintaan (${res.status})` });
  }
  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? '').join('');
  return reply(200, { text });
});
