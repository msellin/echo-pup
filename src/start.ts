// The start screen (docs/start-screen-plan.md): two buttons that start the game, Daily first. A tap on the background
// starts nothing. A ranked run needs its server ticket before it starts, so a button whose ticket is still on its way
// says "Loading" and starts when it arrives. Markup and looks are in index.html (#mode).
import { unlockAudio } from './audio';
import { Game } from './game';
import { t } from './i18n';
import { ticketInflight, ticketReady } from './net';
import { Mode, loadBest, todayUTC, read, write } from './stats';
import { currentCave } from './wayhome';
import { CAVES } from './wayhome-caves';

const WAIT_MS = 5000; // a ticket that hangs never blocks playing: the run then starts unranked, as offline
const NUDGE_MS = 2000;

interface Hooks {
  /** The same path as a tap during the game (src/main.ts), with the real event's type and trust. */
  act: (type: string, trusted: boolean) => void;
  /** Put the game on this cave, ready to start. */
  reset: (m: Mode) => void;
  /** A portal ad is on screen. */
  blocked: () => boolean;
  /** The start screen appeared. */
  shown: () => void;
  /** A short status under "Play Daily cave" (today's place), or ''. The modes are explained under "?". */
  daily: () => string;
  /** The line under "Way home", and the list of its caves. */
  home: () => string;
  list: () => void;
}

export function setupStart(game: Game, hooks: Hooks) {
  const group = document.getElementById('mode') as HTMLDivElement;
  const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>('button[data-mode]'));
  // Way home is still being tried out: only a browser that has opened the site with ?wayhome=1 sees it.
  if (new URLSearchParams(location.search).get('wayhome') === '1') write('ping.wayhome.on', true);
  group.querySelector<HTMLDivElement>('.way')!.hidden = !CAVES.length || !read('ping.wayhome.on', false);
  group.querySelector('.caves')!.addEventListener('click', hooks.list);
  const linked = new URLSearchParams(location.search).get('mode');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const modeOf = (b: HTMLButtonElement) => b.dataset.mode as Mode;
  /** Space / Enter with nothing focused, and the button that has the focus: Daily until it is played today. */
  const defaultMode = (): Mode => (linked === 'endless' || loadBest('daily', todayUTC()).score > 0 ? 'endless' : 'daily');
  /** The game is already sitting on this cave with its ticket. */
  const onBoard = (m: Mode) => game.mode === m && game.phase === 'ready' && !!game.ticket && game.day === todayUTC();
  const loading = (m: Mode) => !onBoard(m) && !ticketReady(m) && ticketInflight(m);

  let pending: { mode: Mode; type: string; trusted: boolean; until: number } | null = null;
  /** Fly this Way home cave. */
  function playCave(n: number, type: string, trusted: boolean) {
    if (game.phase !== 'run') play('home', type, trusted, false, n);
  }

  function play(m: Mode, type: string, trusted: boolean, wait = true, cave?: number) {
    if (hooks.blocked() || game.phase === 'run') return;
    unlockAudio(); // inside the gesture, even when the run starts a moment later
    if (wait && loading(m)) {
      pending = { mode: m, type, trusted, until: performance.now() + WAIT_MS };
      return;
    }
    pending = null;
    if (m === 'home') game.queued = cave ?? currentCave();
    if (m === 'home' || game.mode !== m || game.phase !== 'ready' || game.day !== todayUTC() || (!game.ticket && ticketReady(m))) hooks.reset(m);
    hooks.act(type, trusted);
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  for (const b of buttons) {
    // On pointerdown, like a tap on the game (no click delay); keyboard activation comes as a click with detail 0.
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!e.button) play(modeOf(b), e.pointerType || 'pointer', e.isTrusted);
    });
    b.addEventListener('click', (e) => e.detail === 0 && play(modeOf(b), 'keyboard', e.isTrusted));
    // iOS treats only the end of a touch as a user activation.
    b.addEventListener('pointerup', () => unlockAudio());
    b.addEventListener('touchend', () => unlockAudio());
  }

  let nudgeTimer = 0;
  let shown = false;
  const texts = new Map<Element, string>();
  const setText = (el: Element, s: string) => {
    if (texts.get(el) === s) return;
    texts.set(el, s);
    el.textContent = s;
  };

  return {
    play,
    playCave,
    defaultMode,
    /** A tap on the background: nothing starts, the two buttons show themselves. */
    nudge() {
      group.classList.remove('nudged');
      void group.offsetWidth; // restart the pulse
      group.classList.add('nudged');
      clearTimeout(nudgeTimer);
      nudgeTimer = window.setTimeout(() => group.classList.remove('nudged'), NUDGE_MS);
    },
    /** Every frame. `visible`: the start screen is what the player sees. */
    tick(visible: boolean) {
      if (!visible) {
        shown = false;
        pending = null; // another screen: a waiting start is forgotten
        group.classList.remove('nudged');
        return;
      }
      if (!shown) hooks.shown();
      if (!shown && fine) buttons.find((b) => modeOf(b) === defaultMode())?.focus({ preventScroll: true });
      shown = true;
      for (const b of buttons) {
        const m = modeOf(b);
        const busy = pending?.mode === m || loading(m);
        setText(b.querySelector('small')!, busy ? t('Loading') : m === 'daily' ? hooks.daily() : m === 'home' ? hooks.home() : '');
        b.classList.toggle('busy', busy);
      }
      if (pending && (!loading(pending.mode) || performance.now() > pending.until)) play(pending.mode, pending.type, pending.trusted, false);
    },
  };
}
