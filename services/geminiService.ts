import { isCloud, supabase } from '../lib/supabase';

/** Tipe skema JSON Gemini (sama dengan enum Type di @google/genai). */
export const Type = {
  STRING: 'STRING', NUMBER: 'NUMBER', INTEGER: 'INTEGER', BOOLEAN: 'BOOLEAN', ARRAY: 'ARRAY', OBJECT: 'OBJECT',
} as const;

const generate = async (prompt: string, systemInstruction: string, responseSchema?: any): Promise<string> => {
  if (isCloud) {
    const { data, error } = await supabase!.functions.invoke('gemini', {
      body: { prompt, systemInstruction, responseSchema },
    });
    if (error) {
      const detail = await (error as any).context?.json?.().catch(() => null);
      throw new Error(detail?.error ?? error.message);
    }
    if (!data?.text) throw new Error('AI tidak memberikan jawaban');
    return data.text;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('AI belum aktif: hubungkan Supabase, atau isi GEMINI_API_KEY di .env.local saat development');
  const { GoogleGenAI } = await import('@google/genai');
  const response = await new GoogleGenAI({ apiKey }).models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      systemInstruction,
      ...(responseSchema ? { responseMimeType: 'application/json', responseSchema } : {}),
    },
  });
  if (!response.text) throw new Error('AI tidak memberikan jawaban');
  return response.text;
};

/** Melempar error kalau gagal, supaya pesan error tidak ikut tersimpan sebagai hasil analisa. */
export const callGeminiAPI = (
  prompt: string,
  systemInstruction: string = 'You are a Hotel Revenue Management Expert AI.',
): Promise<string> => generate(prompt, systemInstruction);

export const callGeminiJSON = async (
  prompt: string,
  responseSchema: any,
  systemInstruction: string = 'You are a Hotel Revenue Management Expert AI. Return only valid JSON.',
): Promise<any> => JSON.parse(await generate(prompt, systemInstruction, responseSchema));
