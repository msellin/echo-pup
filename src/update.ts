// A home-screen app stays in the phone's memory for days and keeps showing the old page. Back on screen, it asks for the
// version number (dist/version.txt, build.mjs) and loads the new page, on the start screen only. Our own site only.
import { PORTAL } from './portal';
import { API } from './net';

const EVERY_MS = 60_000;
const mine = document.querySelector<HTMLScriptElement>('script[data-v]')?.dataset.v;

/** `free`: the start screen is showing and nothing would be lost. Returns the check, for each way back to that screen. */
export function setupUpdate(free: () => boolean) {
  let asked = performance.now();
  let old = false;
  const load = () => {
    if (old && free()) location.reload();
  };
  const check = async () => {
    if (PORTAL || API !== '' || !mine || document.hidden) return;
    if (old || performance.now() - asked < EVERY_MS) return load();
    asked = performance.now();
    try {
      const r = await fetch('/version.txt', { cache: 'no-store' });
      const now = r.ok ? (await r.text()).trim() : '';
      old = /^[0-9a-f]{12}$/.test(now) && now !== mine;
    } catch {
      return; // offline: the page we have is fine
    }
    load();
  };
  document.addEventListener('visibilitychange', () => void check());
  return () => void check();
}
