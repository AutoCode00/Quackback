// Puts the Worker into one file: cache/worker.js
import { build } from 'esbuild'; import fs from 'node:fs';
export const buildWorker = async (write = false) => (await build({ entryPoints: ['worker/src/index.js'], bundle: true, format: 'esm', platform: 'browser', conditions: ['worker', 'browser'], external: ['cloudflare:workers', 'node:*'], minify: write, write, outfile: 'cache/worker.js', target: 'es2022', logLevel: 'error' })).outputFiles?.[0].text;
if (process.argv[1]?.endsWith('build-worker.mjs')) { await buildWorker(true); console.log(`cache/worker.js, ${Math.round(fs.statSync('cache/worker.js').size / 1024)} KB`); }
