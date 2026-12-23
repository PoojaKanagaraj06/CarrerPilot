import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => {
  if (command === 'build' && process.env.VERCEL && !process.env.VITE_API_URL) {
    throw new Error(
      'VITE_API_URL is required for Vercel builds. Set it to your API deployment URL ending in /api.'
    );
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
  };
});
