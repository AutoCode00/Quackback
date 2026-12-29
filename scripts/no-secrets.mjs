// Stops a build or a source folder that contains an AI key or a private key.
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2] || '.', skip = new Set(['node_modules', '.git', 'cache', '.wrangler']), bad = [];
const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (skip.has(f.name)) continue; const p = path.join(d, f.name); if (f.isDirectory()) { walk(p); continue; } const t = fs.readFileSync(p, 'latin1'); if (/sk-ant-[a-z0-9]+-[\w-]{20,}/i.test(t)) bad.push(`${p}: an Anthropic key`); if ((t.match(/PRIVATE_KEY\s*[=:]\s*["']?0x[0-9a-f]{64}/gi) || []).some((k) => !k.endsWith('ba5eba11f00dface') /* the made-up one in the masking demo */)) bad.push(`${p}: a private key`); if (/^\.(dev\.vars|env)/.test(f.name)) bad.push(`${p}: private file`); } };
walk(dir); if (bad.length) { console.error(`Do not publish:\n${bad.join('\n')}`); process.exit(1); } console.log(`${dir}: no keys found`);
