// Everything that talks to BOT Chain. ethers is loaded only when it is needed.
import { CHAIN, CONTRACT } from '../config.js';
export const ABI = ['function keep(uint8 kind, uint32 minutesSpent, bool isPublic, string text, bytes32 textHash) returns (uint256)', 'function sameHere(uint256 id)', 'function hide(uint256 id)', 'function entriesOf(address who) view returns (uint256[])', 'function total() view returns (uint256)', 'function totalSameHere() view returns (uint256)', 'function said(uint256 id, address who) view returns (bool)',
  'function read(uint256[] ids) view returns (tuple(address by, uint8 kind, uint32 minutesSpent, bool isPublic, string text, bytes32 textHash, uint64 at, uint32 sameHere)[] list, bool[] gone)', 'event Kept(uint256 indexed id, address indexed by, uint8 kind, bool isPublic)',
  ...['UnknownKind', 'EmptyText', 'TextTooLong', 'PrivateTextMustStayHome', 'WrongHash', 'NoSuchEntry', 'NotPublic', 'YourOwn', 'AlreadySaid', 'NotYours', 'AlreadyHidden'].map((e) => `error ${e}()`)];
let E; export const ethers = async () => (E ??= await import('./ethers.js'));
let ro; const reader = async () => { const { JsonRpcProvider } = await ethers(); return (ro ??= new JsonRpcProvider(CHAIN.rpc, CHAIN.id, { staticNetwork: true, batchMaxCount: 1 })); };
const book = async (runner) => { const { Contract } = await ethers(); return new Contract(CONTRACT, ABI, runner ?? (await reader())); };
export class Told extends Error { constructor(code, text) { super(text); this.code = code; } }
const wallet = () => { const w = window.ethereum; return w?.providers?.find((p) => p.isMetaMask) ?? w; };
export const SAY = { rejected: 'you closed the wallet window. nothing was sent, and nothing is lost.', failed: 'that didn’t go through. your entry is still here, so you can try again.', slow: 'it was sent, but the chain is taking its time. i’ll look again when you come back.' };
export function told(e) {
  if (e instanceof Told) return e;
  const code = e?.info?.error?.code ?? e?.error?.code ?? e?.code, text = `${e?.shortMessage ?? ''} ${e?.info?.error?.message ?? ''} ${e?.message ?? ''}`, name = e?.revert?.name ?? /(AlreadySaid|YourOwn|NotPublic|AlreadyHidden|TextTooLong)/.exec(text)?.[1];
  if (code === 4001 || code === 'ACTION_REJECTED') return new Told('rejected', SAY.rejected);
  if (code === -32002) return new Told('busy', 'metamask already has a window open. look there first.');
  if (code === 'INSUFFICIENT_FUNDS' || /insufficient funds/i.test(text)) return new Told('gas', 'your wallet needs a little BOT to pay for gas.');
  if (name) return new Told(name, { AlreadySaid: 'you already said “same here” to this one.', YourOwn: 'this one is yours. somebody else has to say it.', NotPublic: 'this lesson isn’t shown any more.', AlreadyHidden: 'this entry is hidden already.', TextTooLong: 'that’s a little too long for the chain.' }[name]);
  if (code === 'TIMEOUT') return new Told('slow', SAY.slow);
  if (/failed to fetch|network|timeout|could not detect|ECONN|SERVER_ERROR/i.test(`${text} ${code}`)) return new Told('offline', 'BOT Chain didn’t answer. try again in a moment.');
  return new Told('failed', SAY.failed);
}
// e[6] is the time: `e.at` would be the array's own method.
const row = (id, e, gone) => ({ id, by: e.by, kind: Number(e.kind), minutes: Number(e.minutesSpent), open: e.isPublic, text: e.text, hash: e.textHash, at: Number(e[6]), same: Number(e.sameHere), gone });
const several = async (ids) => { const c = await book(), out = []; for (let i = 0; i < ids.length; i += 50) { const part = ids.slice(i, i + 50), r = await c.read(part); part.forEach((id, k) => out.push(row(Number(id), r.list[k], r.gone[k]))); } return out; };
export const chain = {
  live: Boolean(CONTRACT), hasWallet: () => Boolean(wallet()),
  async current() { try { const [a] = await wallet().request({ method: 'eth_accounts' }); return a ? (await ethers()).getAddress(a) : null; } catch { return null; } },
  async connect() { if (!wallet()) throw new Told('no-wallet', 'the diary needs metamask. talking to morris doesn’t.'); try { const [a] = await wallet().request({ method: 'eth_requestAccounts' }); return (await ethers()).getAddress(a); } catch (e) { throw told(e); } },
  async onRightChain() { return Number(await wallet().request({ method: 'eth_chainId' })) === CHAIN.id; },
  async switchChain() {
    const chainId = `0x${CHAIN.id.toString(16)}`;
    try { await wallet().request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] }); } catch (e) {
      if ((e?.data?.originalError?.code ?? e?.code) === 4001) throw told(e);
      try { await wallet().request({ method: 'wallet_addEthereumChain', params: [{ chainId, chainName: CHAIN.name, nativeCurrency: CHAIN.coin, rpcUrls: [CHAIN.rpc], blockExplorerUrls: [CHAIN.scan] }] }); } catch (e2) { throw told(e2); }
    }
    if (!(await this.onRightChain())) throw new Told('wrong-chain', `switch to ${CHAIN.name} first.`);
  },
  async send(me, name, args, onSent) {
    try { const c = await book(await new (await ethers()).BrowserProvider(wallet(), CHAIN.id).getSigner(me)); await c[name].staticCall(...args); const tx = await c[name](...args); onSent?.(tx.hash); const r = await tx.wait(1, 90e3); if (r?.status !== 1) throw new Told('failed', SAY.failed); return tx.hash; } catch (e) { throw told(e); }
  },
  keep(me, e, onSent) { return this.send(me, 'keep', [e.kind, e.minutes, e.open, e.open ? e.text : '', e.hash], onSent); },
  sameHere(me, id) { return this.send(me, 'sameHere', [id]); }, hide(me, id) { return this.send(me, 'hide', [id]); },
  /** 'done', 'failed' or 'open' for something sent earlier. */
  async fate(hash) { const r = await (await reader()).getTransactionReceipt(hash); return r ? (r.status === 1 ? 'done' : 'failed') : 'open'; },
  async of(who) { try { return (await several([...(await (await book()).entriesOf(who))])).reverse(); } catch (e) { throw told(e); } },
  /** Public lessons, newest first, from `before` downwards. */
  async pond(before, want = 12) { try { let top = before ?? Number(await (await book()).total()), list = []; while (top > 0 && list.length < want) { const from = Math.max(0, top - 50), ids = Array.from({ length: top - from }, (_, i) => top - 1 - i), got = await several(ids); for (const e of got) { top = e.id; if (e.open && !e.gone) list.push(e); if (list.length >= want) break; } } return { list, next: top > 0 ? top : null }; } catch (e) { throw told(e); } },
  async said(id, me) { return (await book()).said(id, me); },
  async stats() { const c = await book(); return { kept: Number(await c.total()), same: Number(await c.totalSameHere()) }; },
  watch(f) { const w = wallet(); w?.on?.('accountsChanged', f); w?.on?.('chainChanged', f); },
};
