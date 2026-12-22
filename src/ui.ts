// Shared UI motion for HTML overlays (docs/polish-review-2.md item 4). The timings live in the CSS (index.html,
// "Transitions"); this only keeps an overlay in the layout while its exit plays.
import { sfx } from './audio';

const EXIT_MS = 120;
const timers = new WeakMap<HTMLElement, number>();

/** Give an overlay that toggles `.open` (leaderboard #lb, group/share panel #gp) a 120 ms exit: when `.open` goes, the
 *  overlay keeps `.closing` (shown, fading, no input) for the length of the fade. The enter is CSS only. Checking the
 *  class once per frame (from the game loop, before paint) keeps leaderboard.ts and groups.ts unchanged. */
export function layerExit(el: HTMLElement | null) {
  let was = false;
  return () => {
    if (!el) return;
    const open = el.classList.contains('open');
    if (was && !open) {
      el.classList.add('closing');
      clearTimeout(timers.get(el));
      timers.set(el, window.setTimeout(() => el.classList.remove('closing'), EXIT_MS));
    } else if (open && !was) {
      clearTimeout(timers.get(el));
      el.classList.remove('closing');
    }
    was = open;
  };
}

/** Show or hide an element by fading it (`.fade-out`, 150 ms) before `display: none`. Safe to call every frame. */
export function fadeShow(el: HTMLElement, show: boolean, display = 'block', ms = 150) {
  if (show) {
    clearTimeout(timers.get(el));
    timers.delete(el);
    if (el.style.display !== display) {
      el.style.display = display;
      void el.offsetWidth; // start the fade-in from 0
    }
    el.classList.remove('fade-out');
  } else if (el.style.display !== 'none' && !timers.has(el)) {
    el.classList.add('fade-out');
    timers.set(el, window.setTimeout(() => {
      timers.delete(el);
      el.style.display = 'none';
    }, ms));
  }
}

/** UI click sound hook: every HTML button calls this. The sound session adds `sfx.click` in src/audio.ts. */
export function uiClick() {
  (sfx as { click?: () => void }).click?.();
}
