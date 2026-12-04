import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    fs: { deny: ['**/functions/**', '**/backend/**', '**/.secrets/**', '**/.env', '**/.env.*', '**/*.{crt,pem,key}', '**/.git/**'] },
    proxy: {
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: false },
      '/robots.txt': 'http://127.0.0.1:8787',
      '/sitemap.xml': 'http://127.0.0.1:8787',
      '/media/': { target: 'http://127.0.0.1:8787', changeOrigin: false, bypass(req) { if (!/^\/media\/[a-f0-9]{64}\.png$/.test(req.url || '')) return req.url; } },
    },
  },
});
