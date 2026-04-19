
import { GoogleGenAI, Type } from "@google/genai";

// Initialize the Gemini AI client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * Calls the Gemini API to generate content based on a prompt and system instruction.
 */
export const callGeminiAPI = async (
  prompt: string, 
  systemInstruction: string = "You are a Hotel Revenue Management Expert AI."
): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
      }
    });
    
    return response.text || "Maaf, saya tidak dapat memproses permintaan saat ini.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Terjadi kesalahan koneksi AI. Silakan coba lagi.";
  }
};

/**
 * Calls the Gemini API and expects a JSON response.
 */
export const callGeminiJSON = async (
  prompt: string,
  responseSchema: any,
  systemInstruction: string = "You are a Hotel Revenue Management Expert AI. Return only valid JSON."
): Promise<any> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      }
    });
    
    const text = response.text || "{}";
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini JSON API Error:", error);
    throw error;
  }
};
