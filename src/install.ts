// Home-screen app (docs/roadmap.md §2, owner's idea): our own site only. Registers the service worker and offers
// "Add to home screen" on the result screen after a few runs. Android and desktop Chrome: the browser's own prompt.
// iPhone and iPad have no prompt, so a short picture guide opens instead.
import { PORTAL } from './portal';
import { API } from './net';
import { loadRuns } from './stats';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
const KEY = 'ping.install.v1'; // set once installed or dismissed: never ask again
const MIN_RUNS = 4;
const own = !PORTAL && API === ''; // not itch.io or a portal: there the page is not ours to install
const ua = navigator.userAgent;
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const inApp = /FBAN|FBAV|Instagram|Messenger|Line\//.test(ua); // browsers inside other apps cannot install
const installed = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as { standalone?: boolean }).standalone === true;
let asked: InstallPrompt | null = null;
let done = false;
try {
  done = !!localStorage.getItem(KEY);
} catch {
  /* storage unavailable */
}
const finish = (how: 'added' | 'no' = 'no') => {
  done = true;
  try {
    if (localStorage.getItem(KEY) !== 'added') localStorage.setItem(KEY, how);
  } catch {
    /* storage unavailable */
  }
};

/** For the anonymous play stats. iPhones never report the install itself, only that the game was opened from the icon. */
export function homeState(): 'open' | 'added' | undefined {
  if (!own) return undefined;
  if (installed()) return 'open';
  try {
    return localStorage.getItem(KEY) === 'added' ? 'added' : undefined;
  } catch {
    return undefined;
  }
}

export function setupInstall() {
  const row = document.getElementById('inst') as HTMLDivElement;
  const guide = document.getElementById('ih') as HTMLDivElement;
  const ok = guide.querySelector('button') as HTMLButtonElement;
  const close = () => guide.classList.remove('open');
  if (own) {
    if ('serviceWorker' in navigator) addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}));
    addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault(); // offered on the result screen instead
      asked = e as InstallPrompt;
    });
    addEventListener('appinstalled', () => finish('added'));
  }
  row.querySelector('.add')!.addEventListener('click', async () => {
    if (asked) {
      const p = asked;
      asked = null; // a prompt works once
      await p.prompt();
      await p.userChoice;
      finish();
    } else {
      guide.classList.add('open');
      ok.focus({ preventScroll: true });
    }
  });
  row.querySelector('.nope')!.addEventListener('click', () => finish());
  guide.addEventListener('pointerdown', (e) => e.stopPropagation());
  guide.addEventListener('click', (e) => {
    if (e.target !== guide && e.target !== ok) return;
    finish();
    close();
  });
  addEventListener(
    'keydown',
    (e) => {
      if (!guide.classList.contains('open')) return;
      e.stopPropagation(); // the game never sees keys while this is open
      if (e.key === 'Escape') close();
    },
    true,
  );
  return {
    /** Called when a result screen appears. */
    offer: () => {
      row.hidden = !(own && !done && !installed() && !inApp && (asked || ios) && loadRuns().length >= MIN_RUNS);
    },
    /** Hidden once answered. */
    tick: () => {
      if (done) row.hidden = true;
    },
  };
}
