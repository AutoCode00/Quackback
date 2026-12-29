#!/usr/bin/env node
// A stand-in for the solc program, using the solc package from npm.
// Only needed where Foundry can't download solc: FOUNDRY_SOLC=scripts/solc-js.cjs npx forge test
const solc = require('solc');
if (process.argv.includes('--version')) {
  console.log('solc, the solidity compiler commandline interface\nVersion: ' + solc.version().replace('Emscripten.clang', 'Linux.g++'));
} else {
  let s = ''; process.stdin.on('data', (d) => (s += d)).on('end', () => process.stdout.write(solc.compile(s)));
}
