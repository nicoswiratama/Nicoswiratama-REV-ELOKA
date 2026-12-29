import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode, command }) => {
    const env = loadEnv(mode, '.', '');
    // Key Gemini hanya untuk `npm run dev`. Jangan pernah ikut ke hasil build karena
    // siapa pun bisa membacanya; versi online memakai Edge Function Supabase.
    const devKey = command === 'serve' ? env.GEMINI_API_KEY ?? '' : '';
    return {
      base: './',
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        'process.env.GEMINI_API_KEY': JSON.stringify(devKey)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
