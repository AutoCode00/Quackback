// Everything that changes when Quackback goes live is in this one file (or in the VITE_ variables it reads).
const env = import.meta.env ?? {};
export const PREVIEW = env.VITE_PREVIEW === 'true';
export const CONTRACT = env.VITE_CONTRACT || ''; // BugDiary on BOT Chain mainnet
export const WORKER = (env.VITE_WORKER || '').replace(/\/$/, '');
const NETS = {
  677: { id: 677, name: 'BOT Chain', rpc: 'https://rpc.botchain.ai', scan: 'https://scan.botchain.ai' },
  968: { id: 968, name: 'BOT Chain Testnet', rpc: 'https://rpc.bohr.life', scan: 'https://scan.bohr.life' },
};
export const CHAIN = { coin: { name: 'BOT', symbol: 'BOT', decimals: 18 }, ...(NETS[env.VITE_CHAIN_ID || 677]), ...(env.VITE_RPC ? { rpc: env.VITE_RPC } : {}) };
export const LINKS = { chain: 'https://botchain.ai', docs: 'https://dev-docs.botchain.ai', faucet: 'https://faucet.botchain.ai/basic', telegram: 'https://t.me/BOTChainNetwork', metamask: 'https://metamask.io/download/' };
export const BASE = env.BASE_URL ?? '/';
export const asset = (p) => (PREVIEW ? './' : BASE) + p;
