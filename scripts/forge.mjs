// Runs forge from npm, with the npm Solidity compiler, so nothing else has to be installed.
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), bin = path.join(root, 'node_modules/@foundry-rs', `forge-${process.platform}-${process.arch === 'x64' ? 'amd64' : process.arch}`, 'bin', process.platform === 'win32' ? 'forge.exe' : 'forge');
// Unzipping drops the "may run" mark on files, so put it back. Windows lets forge fetch its own compiler.
const shim = path.join(root, 'scripts/solc-js.cjs'), win = process.platform === 'win32'; if (!win) for (const f of [shim, bin]) try { fs.chmodSync(f, 0o755); } catch {}
export const FORGE = fs.existsSync(bin) ? bin : 'forge', ENV = { ...process.env, ...(win ? {} : { FOUNDRY_SOLC: process.env.FOUNDRY_SOLC || shim }) };
if (process.argv[1]?.endsWith('forge.mjs')) process.exit(spawnSync(FORGE, process.argv.slice(2), { cwd: root, stdio: 'inherit', env: ENV }).status ?? 1);
