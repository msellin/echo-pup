// Players who come from the old address bring their saved name, bests and player id along (server/worker.ts movePage puts
// them after # in the link, which is never sent to a server). Must run before any module reads the storage, so main.ts
// imports it first. Only taken from our own old addresses, and only on a browser that has no player here yet.
import { PORTAL } from './portal';

if (PORTAL === '') {
  const FROM = /^https:\/\/(echopup|ping)\.sellinmargus\.workers\.dev(\/|$)/;
  const m = /(?:^#|&)m=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (m) {
    try {
      if (FROM.test(document.referrer) && localStorage.getItem('ping.player.v1') === null) {
        const bytes = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
        const data = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
        for (const [k, v] of Object.entries(data)) if (/^ping\.[\w.-]{1,80}$/.test(k) && typeof v === 'string') localStorage.setItem(k, v);
      }
    } catch {
      /* unreadable or no storage: start fresh */
    }
    const rest = location.hash.replace(m[0], '').replace(/^&/, '#');
    history.replaceState(null, '', location.pathname + location.search + (rest === '#' ? '' : rest));
  }
}
