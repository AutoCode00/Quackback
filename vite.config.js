import { defineConfig } from 'vite'; import fs from 'node:fs';
export default defineConfig(({ mode }) => { const pv = mode === 'preview'; return {
  base: pv ? './' : process.env.VITE_BASE || '/', define: pv ? { 'import.meta.env.VITE_PREVIEW': '"true"' } : {},
  build: { outDir: process.env.OUT || (pv ? 'dist-preview' : 'dist'), target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  // The private preview's host serves .riv files as downloads, so there the file travels inside the page.
  plugins: [{ name: 'morris-inline', resolveId: (i) => (i === 'virtual:morris' ? '\0virtual/morris-file' : null), load: (i) => (i === '\0virtual/morris-file' ? `export default ${pv ? JSON.stringify(fs.readFileSync('public/morris.riv').toString('base64')) : 'null'}` : null) },
    { name: 'spa-404', closeBundle() { const d = process.env.OUT || 'dist'; if (!pv && fs.existsSync(`${d}/index.html`)) fs.copyFileSync(`${d}/index.html`, `${d}/404.html`); } }],
}; });
