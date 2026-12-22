// Home-screen app (docs/roadmap.md §2, owner's idea): our own site only. Registers the service worker and offers it in
// two places: a line at the bottom of the start screen once the device has finished a run, and on the result screen after
// a submitted run (docs/start-screen-plan.md). One shared "closed", never both in one visit. Android and desktop Chrome:
// the browser's own window. iPhone and iPad have none, so a short picture guide opens instead.
import { PORTAL } from './portal';
import { loadRuns } from './stats';
import { API, getName } from './net';
import { t } from './i18n';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
const KEY = 'ping.install.v1'; // set once installed or dismissed: never ask again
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
  const startRow = document.getElementById('keep') as HTMLDivElement;
  const resultRow = document.getElementById('inst') as HTMLDivElement;
  const guide = document.getElementById('ih') as HTMLDivElement;
  const ok = guide.querySelector('button') as HTMLButtonElement;
  const close = () => guide.classList.remove('open');
  if (own) {
    if ('serviceWorker' in navigator) addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}));
    addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault(); // offered by our own buttons instead
      asked = e as InstallPrompt;
    });
    addEventListener('appinstalled', () => finish('added'));
  }
  /** "Add" does something here: a waiting browser window, or iPhone. */
  const works = () => own && !installed() && !inApp && (!!asked || ios);
  async function add() {
    if (asked) {
      const p = asked;
      asked = null; // a prompt works once
      await p.prompt();
      await p.userChoice;
      finish();
    } else {
      // The app on an iPhone starts empty: say which name to type again.
      const name = getName();
      guide.querySelector('.know')!.textContent = name
        ? t("In the app, type your name again: {name}. This week's points stay in the browser.", { name })
        : t("The app starts fresh. This week's points stay in the browser.");
      guide.classList.add('open');
      ok.focus({ preventScroll: true });
    }
  }
  for (const row of [startRow, resultRow]) {
    row.querySelector('.add')!.addEventListener('click', () => void add());
    row.querySelector('.nope')!.addEventListener('click', () => finish());
  }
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
  let where: 'start' | 'result' | null = null; // never both in one visit
  let played = false;
  function offer(row: HTMLDivElement, at: 'start' | 'result', on: boolean) {
    const show = on && !done && works() && (where === null || where === at);
    if (show) where = at;
    row.hidden = !show;
  }
  return {
    /** Every frame. */
    start(on: boolean) {
      if (on && !played) played = loadRuns().length > 0;
      offer(startRow, 'start', on && played);
    },
    startShown: () => !startRow.hidden,
    /** Every frame of the result screen: `on` = the run was submitted. */
    result: (on: boolean) => offer(resultRow, 'result', on),
    /** For My stats: stays available after "closed". */
    works,
    add,
  };
}
