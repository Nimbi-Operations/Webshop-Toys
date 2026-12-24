import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// NIMBI_API_URL: where /api/store, /api/files, /api/beeld and /api/fonts are forwarded to by `npm run dev`
// and `npm run preview`. Production: let your web server do the same (README).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = (env.NIMBI_API_URL || 'https://dev.nimbi.world').replace(/\/+$/, '');
  const proxy = Object.fromEntries(['/api/store', '/api/files', '/api/beeld', '/api/fonts'].map((p) => [p, { target, changeOrigin: true, secure: true }]));
  const base = `${(env.VITE_BASE_PATH || '').replace(/\/+$/, '')}/`;
  return {
    base,
    plugins: [react()],
    server: { port: 5173, proxy },
    preview: { port: 4173, proxy },
    build: { outDir: 'dist', sourcemap: false },
  };
});
