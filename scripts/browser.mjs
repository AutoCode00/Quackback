// A browser for the scripts and tests. On a computer that already has Chrome, set CHROME=/path/to/chrome.
import { chromium } from 'playwright';
export async function browser(opts = {}) {
  if (process.env.CHROME) return chromium.launch({ executablePath: process.env.CHROME, ...opts });
  if (process.platform === 'linux') { const s = (await import('@sparticuz/chromium')).default; return chromium.launch({ executablePath: await s.executablePath(), args: [...s.args.filter((a) => !/single-process|headless|disable-web-security/.test(a)), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...opts }); }
  return chromium.launch({ channel: 'chrome', ...opts });
}
