// Death panel 2.0 (docs/polish-review-2.md item 1, docs/design.md §3): one HTML panel with the score, a cause chip,
// a rank chip and real buttons. The canvas only decides where it goes (Renderer.drawDeathPanel keeps it off the fatal
// rock and the bat). Display only: retry goes through the same Game.input() path as a tap.
import { hm, t as tr } from './i18n';
import { CFG, clamp } from './config';
import { Game } from './game';
import { Mode } from './stats';
import { Renderer } from './render';
import { ICON } from './icons';

const $ = <T extends HTMLElement>(root: HTMLElement, sel: string) => root.querySelector(sel) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Time left until the next daily cave (UTC midnight). */
function nextCave() {
  const min = Math.ceil((864e5 - (Date.now() % 864e5)) / 60000);
  return hm(min);
}

export interface DeathPanelHooks {
  retry: (inputType: string) => void;
  share: (btn: HTMLButtonElement) => void;
  board: () => void;
  boardOn: () => boolean;
  setMode: (m: Mode) => void;
  /** Another overlay (leaderboard, group panel) is open on top: the panel stays, but keys belong to that overlay. */
  covered: () => boolean;
}

export function setupDeathPanel(game: Game, renderer: Renderer, hooks: DeathPanelHooks) {
  const root = document.getElementById('dp') as HTMLDivElement;
  const card = $<HTMLDivElement>(root, '.card');
  const cause = $<HTMLSpanElement>(root, '.cause');
  const bestChip = $<HTMLSpanElement>(root, '.newbest');
  const scoreEl = $<HTMLDivElement>(root, '.score');
  const silEl = $<HTMLElement>(root, '.sil');
  const caveBox = $<HTMLDivElement>(root, '.cave');
  const cdEl = $<HTMLElement>(root, '.cd');
  const ctxEl = $<HTMLParagraphElement>(root, '.ctx');
  const rankEl = $<HTMLDivElement>(root, '.rank');
  const again = $<HTMLButtonElement>(root, '.again');
  const shareBtn = $<HTMLButtonElement>(root, '.share');
  const boardBtn = $<HTMLButtonElement>(root, '.board');
  const modeBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('.seg button'));

  // Icons (SVG, not emoji) in front of the labels.
  again.insertAdjacentHTML('afterbegin', ICON.replay);
  shareBtn.insertAdjacentHTML('afterbegin', ICON.share);
  boardBtn.insertAdjacentHTML('afterbegin', ICON.trophy);
  for (const b of modeBtns) b.insertAdjacentHTML('afterbegin', b.dataset.mode === 'daily' ? ICON.calendar : ICON.infinity);

  // The layer itself lets taps through (pointer-events: none), so a tap outside the card hits the canvas and retries.
  card.addEventListener('pointerdown', (e) => e.stopPropagation());
  // Play again: on pointerdown, like a canvas tap (no click delay); keyboard activation comes as a click with detail 0.
  again.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    hooks.retry(e.pointerType || 'pointer');
  });
  again.addEventListener('click', (e) => {
    if (e.detail === 0) {
      hooks.retry('keyboard');
    }
  });
  shareBtn.addEventListener('click', () => {
    hooks.share(shareBtn);
  });
  boardBtn.addEventListener('click', () => {
    hooks.board();
  });
  for (const b of modeBtns)
    b.addEventListener('click', () => {
      hooks.setMode(b.dataset.mode === 'daily' ? 'daily' : 'endless');
    });

  let up = false;
  let shownFor = -1; // g.deadAt of the death the panel was filled for
  let lastRank = '\0';
  let lastScore = -1;
  let popped = false;
  let hideTimer = 0;

  function fill(score: number, isBest: boolean, prevBest: number) {
    const hit = game.hitSeg;
    cause.textContent = tr(hit ? (hit.kind === 'spike' ? 'HIT A ROCK' : hit.kind === 'ceiling' ? 'TOO HIGH' : 'TOO LOW') : game.py < CFG.worldH / 2 ? 'TOO HIGH' : 'TOO LOW');
    bestChip.textContent = isBest ? tr('NEW BEST +{n}', { n: score - prevBest }) : '';
    bestChip.hidden = !isBest;
    card.classList.toggle('best', isBest);
    // One context line: a friend's challenge, else how close to the best, else the best.
    const target = game.mode === 'daily' ? renderer.challenge() : null;
    const short = prevBest - score;
    let line = '';
    let good = false;
    if (target) {
      if (score > target.score) [line, good] = [tr("You beat {name}'s {n}", { name: target.name, n: target.score }), true];
      else if (score === target.score) line = tr("Tied with {name}'s {n}", { name: target.name, n: target.score });
      else line = tr("{d} short of {name}'s {n}", { d: target.score - score, name: target.name, n: target.score });
    } else if (isBest) line = tr('Old best {n}', { n: prevBest });
    else if (short > 0 && short <= prevBest * 0.25) line = tr('{n} short of your best', { n: short });
    else if (prevBest > 0) line = tr('Best {n}', { n: game.best.score });
    ctxEl.textContent = line;
    ctxEl.hidden = !line;
    ctxEl.classList.toggle('good', good);
    silEl.textContent = `${game.longestSilence.toFixed(1)}s`;
    caveBox.hidden = game.mode !== 'daily';
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === game.mode)));
    lastRank = '\0';
    lastScore = -1;
    popped = false;
  }

  function setScore(n: number) {
    if (n === lastScore) return;
    lastScore = n;
    // One fixed-width box per digit: the display font has no tabular figures, and the count-up must not jitter.
    scoreEl.innerHTML = String(n)
      .split('')
      .map((d) => `<i>${d}</i>`)
      .join('');
    scoreEl.setAttribute('aria-label', `Score ${n}`);
  }

  function setRank(s: string) {
    if (s === lastRank) return;
    lastRank = s;
    // A real rank ("#19 this week · #22 all time") is the cyan chip; any other note (offline, no name) is plain text.
    const ranked = s.startsWith('#');
    rankEl.className = `rank${ranked ? ' chip' : ''}`;
    rankEl.hidden = !s;
    rankEl.innerHTML = esc(s).replace(/🏆/g, `<span class="inl">${ICON.trophy}</span>`);
  }

  function show() {
    clearTimeout(hideTimer);
    root.classList.remove('closing');
    root.classList.add('open');
    up = true;
  }
  function hide() {
    if (!up) return;
    up = false;
    root.classList.remove('open');
    root.classList.add('closing'); // 120 ms fade, then gone (index.html)
    hideTimer = window.setTimeout(() => root.classList.remove('closing'), 120);
  }

  return {
    isUp: () => up,
    /** Every frame, after the renderer drew (it has placed the panel). */
    tick() {
      const dead = game.phase === 'dead' && game.canRestart();
      if (!dead) {
        renderer.deathBox = null;
        renderer.deathAt = null;
        return hide();
      }
      const score = Math.floor(game.score);
      const prevBest = renderer.bestBefore;
      const isBest = game.lastRunNewBest && prevBest > 0 && score >= 100;
      if (shownFor !== game.deadAt) {
        shownFor = game.deadAt;
        fill(score, isBest, prevBest);
        setScore(0);
        setRank(renderer.rankLine);
        show();
      }
      // Score counts up over 350 ms (ease-out), then a new best pops once (CSS, off with reduced motion).
      const u = clamp((game.time - game.deadAt - CFG.deathLockS) / 0.35, 0, 1);
      setScore(Math.round(score * (1 - Math.pow(1 - u, 3))));
      if (isBest && u >= 1 && !popped) {
        popped = true;
        scoreEl.classList.remove('pop');
        void scoreEl.offsetWidth;
        scoreEl.classList.add('pop');
      }
      if (!isBest) scoreEl.classList.remove('pop');
      setRank(renderer.rankLine);
      if (!caveBox.hidden) cdEl.textContent = nextCave();
      boardBtn.hidden = !hooks.boardOn();
      // Where to put it: the renderer keeps it off the fatal rock and the bat (one frame behind, the scene is frozen).
      renderer.deathBox = { w: card.offsetWidth, h: card.offsetHeight };
      const at = renderer.deathAt;
      card.style.visibility = at ? '' : 'hidden'; // the first frame, before it is placed
      if (at) {
        card.style.left = `${Math.round(at.x)}px`;
        card.style.top = `${Math.round(at.y)}px`;
      }
    },
    /** Space / Enter while the panel is up: retry, unless a panel button has focus (it handles its own key). */
    ownsKey: (e: KeyboardEvent) => up && !hooks.covered() && e.target instanceof HTMLElement && root.contains(e.target) && e.target.tagName === 'BUTTON',
  };
}
