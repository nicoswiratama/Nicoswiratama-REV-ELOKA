
import { GoogleGenAI } from "@google/genai";

// Initialize the Gemini AI client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Calls the Gemini API to generate content based on a prompt and system instruction.
 * 
 * @param prompt The user prompt to send to the model.
 * @param systemInstruction Optional system instruction to guide the model's behavior.
 * @returns The generated text response.
 */
export const callGeminiAPI = async (
  prompt: string, 
  systemInstruction: string = "You are a Hotel Revenue Management Expert AI."
): Promise<string> => {
  try {
    // Fixed: Use gemini-3-flash-preview for basic text tasks as per coding guidelines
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
