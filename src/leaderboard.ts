// Leaderboard overlay (DOM, neon styled in index.html) + score submission after each death.
import { ICON } from './icons';
import { loadRecords } from './stats';
import { placeAt } from './places';
import { LANG, nth, hm, t } from './i18n';
import { Game } from './game';
import { Mode } from './stats';
import { Renderer } from './render';
import { BoardTab } from './boards';
import type { RunRecord } from './game';
import { API, Rank, SubmitResult, fetchBoard, flushPending, getName, prefetchTicket, setOnTicket, submit, takeTicket, ticketBusy } from './net';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

/** From this score the submit screen opens by itself; shorter runs go straight to the result, with a Submit button. */
export const ASK_FROM = 100;

/** What happened to the run on the death panel. 'off' = no leaderboard in this build. */
export type RunStatus =
  | { kind: 'off' | 'not' | 'badname' }
  | { kind: 'sending' | 'later'; name: string }
  | { kind: 'sent'; name: string; ranks: string; best: number }
  | { kind: 'bot' }
  | { kind: 'failed'; reason: string };

export function setupLeaderboard(game: Game, renderer: Renderer, startCave: (mode: Mode, e: MouseEvent) => void) {
  const root = $<HTMLDivElement>('#lb');
  const btn = $<HTMLButtonElement>('#lbbtn');
  const body = root.querySelector('.body') as HTMLDivElement;
  const podium = root.querySelector('.podium') as HTMLDivElement;
  const list = root.querySelector('ol') as HTMLOListElement;
  const you = root.querySelector('.you') as HTMLDivElement;
  const tabNote = root.querySelector('.tabnote') as HTMLDivElement;
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('.tabs button'));
  let tab: BoardTab = game.mode === 'daily' ? 'daily' : 'week';
  let open = false;
  let pickTab = false; // endless opening: All time while this week's board is still thin (< 10 entries), else This week
  let seen: IntersectionObserver | null = null; // hides the pinned "You" row while your own row is in view

  const enabled = API !== null;
  for (const el of [root, btn]) el.addEventListener('pointerdown', (e) => e.stopPropagation());
  root.addEventListener('keydown', (e) => e.stopPropagation());

  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const rankText = (ranks: Record<string, Rank | null> | undefined, place: boolean) => {
    if (!ranks) return '';
    // The first board only (today, or this week for Endless): all time is on the leaderboard itself.
    for (const [b, r] of Object.entries(ranks)) if (r) return `${nth(r.rank)}${place ? ` ${t('place')}` : ''} ${t(b.startsWith('daily') ? 'today' : b.startsWith('week') ? 'this week' : 'all time')}`;
    return '';
  };
  // Time to the next UTC midnight, when the daily cave changes.
  const untilNewCave = () => {
    const now = new Date();
    const m = Math.max(1, Math.ceil((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime()) / 60000));
    return hm(m, true);
  };
  // Week and all time are Endless boards: say so, or a daily score above the all-time #1 looks like a bug.
  const subLine = () => {
    tabNote.textContent = tab === 'daily' ? t("Today's cave · new cave in {t}", { t: untilNewCave() }) : t(tab === 'week' ? 'Endless · best run this week' : 'Endless · best run ever');
  };
  const BAT = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="ring" cx="60" cy="60" r="56"/><circle class="ring" cx="60" cy="60" r="56"/><circle class="ring" cx="60" cy="60" r="56"/><path fill="#FFF04D" transform="translate(60 60) scale(1.5) translate(-60 -60)" d="M56 55l-2-7 5 5h2l5-5-2 7c2 1 2 3 2 5 6-6 14-8 22-4-6 2-8 6-8 10-4-3-9-3-12 0-2-3-5-4-8-4s-6 1-8 4c-3-3-8-3-12 0 0-4-2-8-8-10 8-4 16-2 22 4 0-2 0-4 2-5z"/></svg>`;

  const recs = root.querySelector('.recs') as HTMLElement;
  function fillRecords() {
    const r = loadRecords();
    recs.hidden = !r.m;
    const place = placeAt(r.m);
    recs.textContent = `${t('Your records')}: ${[t('deepest {n} m', { n: r.m }) + (place ? ` (${place})` : ''), t('silence {n} s', { n: r.silence.toFixed(1) }), `x${r.mult}`, r.days.length === 1 ? t('1 day this week') : t('{n} days this week', { n: r.days.length })].join(' · ')}`;
  }
  async function render() {
    seen?.disconnect();
    you.hidden = true;
    if (pickTab) {
      tabs.forEach((t) => t.classList.remove('on'));
      podium.innerHTML = '';
      list.innerHTML = '<li class="gap">' + t('loading…') + '</li>';
      const week = await fetchBoard('week');
      if (!open || !pickTab) return; // closed, or a tab was chosen meanwhile
      pickTab = false;
      tab = week && week.top.length < 10 ? 'all' : 'week';
    }
    const shown = tab;
    tabs.forEach((t) => t.classList.toggle('on', t.dataset.tab === tab));
    subLine();
    const name = getName();
    podium.innerHTML = '';
    list.innerHTML = '<li class="gap">' + t('loading…') + '</li>';
    const data = await fetchBoard(shown);
    if (!open || shown !== tab) return;
    body.scrollTop = 0;
    if (!data) {
      list.innerHTML = `<div class="empty err">${t('Leaderboard unreachable. Your runs are kept and sent later.')}</div>`;
      return;
    }
    const bots = data.bots ?? [];
    if (!data.top.length && !bots.length) {
      const msg =
        shown === 'daily' ? "No one has flown today's cave yet." : shown === 'week' ? 'No Endless runs this week yet.' : 'No Endless runs yet.';
      const first = t('Your first run takes #1.');
      const play = shown === 'daily' ? "Play today's cave" : 'Play Endless';
      list.innerHTML = `<div class="empty">${BAT}<div><p>${t(msg)}<br>${first}</p><button class="play">${t(play)}</button></div></div>`;
      list.querySelector('.play')!.addEventListener('click', (e) => {
        close();
        startCave(shown === 'daily' ? 'daily' : 'endless', e as MouseEvent);
      });
      return;
    }
    // Tags only where two shown names clash (case-insensitive): otherwise they are noise.
    const meName = getName() || 'you';
    const names = data.top.map((r) => r.name.trim().toLowerCase());
    if (data.me && !data.top.some((r) => r.me)) names.push(meName.trim().toLowerCase());
    const clash = new Set(names.filter((n, i) => names.indexOf(n) !== i));
    const who = (r: { name: string; tag: string }) =>
      `${esc(r.name)}${clash.has(r.name.trim().toLowerCase()) ? ` <small class="tag">#${esc(r.tag)}</small>` : ''}`;
    podium.innerHTML = data.top
      .slice(0, 3)
      .map((r, i) => `<div class="pc p${i + 1}${r.me ? ' me' : ''}" style="animation-delay:${[60, 0, 120][i]}ms"><span class="r">${i + 1}</span><span class="n">${who(r)}</span><span class="s">${r.score}</span></div>`)
      .join('');
    list.innerHTML = data.top
      .slice(3)
      .map((r, j) => `<li class="${r.me ? 'me' : ''}" style="animation-delay:${Math.min(j + 3, 12) * 25}ms"><span class="r">${j + 4}</span><span class="n">${who(r)}</span><span class="s">${r.score}</span></li>`)
      .join('');
    // Runs played by a script: after everyone else, with a robot instead of a place.
    if (bots.length)
      list.innerHTML +=
        `<li class="gap bots">${t('Robots (not ranked)')}</li>` +
        bots.map((r) => `<li class="bot${r.me ? ' me' : ''}"><span class="r">${ICON.robot}</span><span class="n">${esc(r.name)}</span><span class="s">${r.score}</span></li>`).join('');
    // Your row: pinned under the list while it is out of view (or below the top list altogether).
    if (data.me) {
      const me = data.me;
      you.innerHTML = `<span>${t('You · {rank} of {total}', { rank: `<b>#${me.rank}</b>`, total: me.total })}</span><span class="s">${me.score}</span>`;
      const el = root.querySelector('.pc.me, li.me');
      if (el) {
        seen = new IntersectionObserver(([e]) => (you.hidden = e.isIntersecting), { root: body, threshold: 0.6 });
        seen.observe(el);
      } else you.hidden = false;
    } else if (name && !bots.some((r) => r.me)) {
      you.innerHTML = `<span>${t('You · no run on this board yet')}</span><span></span>`;
      you.hidden = false;
    }
  }

  function show(t?: BoardTab) {
    if (!enabled) return;
    pickTab = !t;
    if (t) tab = t;
    open = true;
    root.classList.add('open');
    fillRecords();
    void render();
  }
  function close() {
    open = false;
    seen?.disconnect();
    root.classList.remove('open');
  }

  btn.addEventListener('click', () => show(game.mode === 'daily' ? 'daily' : undefined));
  root.querySelector('.close')!.addEventListener('click', close);
  root.addEventListener('click', (e) => e.target === root && close());
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.tab as BoardTab)));
  setInterval(() => open && !pickTab && subLine(), 30000);
  if (enabled) {
    game.ticketFor = takeTicket;
    setOnTicket(() => game.reseedIfIdle());
    renderer.ticketWait = () => game.phase === 'ready' && !game.ticket && ticketBusy(game.mode);
    // Both caves at once: each start button needs its ticket (src/start.ts).
    void prefetchTicket('daily');
    void prefetchTicket('endless');
    void flushPending();
  }
  let deaths = 0;
  let waiting: RunRecord | null = null; // the run on the death panel, while it is not submitted
  let sending: Promise<SubmitResult> | null = null;
  let screen: 'submit' | 'result' = 'result';
  let status: RunStatus = { kind: 'off' };
  let movedAt = -1e9; // when the submit screen gave way to the result (a double tap must not start a run)
  const toResult = (st: RunStatus) => {
    screen = 'result';
    status = st;
    movedAt = performance.now();
  };
  const reasons: Record<string, string> = {
    unranked: t('no connection when the run started'),
    tuned: t('?debug was on'),
    expired: t('it waited too long'),
    'ticket used': t('already sent from another tab'),
    'old version': t('a new version is out, refresh the page'),
  };
  const failed = (e: string): RunStatus => ({ kind: 'failed', reason: reasons[e] ?? t('the server refused it') });

  return {
    isOpen: () => open,
    close,
    onDeath() {
      deaths++;
      sending = null;
      waiting = null;
      screen = 'result';
      status = { kind: 'off' };
      movedAt = -1e9;
      const rec = game.lastRecord;
      if (!enabled || !rec) return;
      if (game.tuned || !rec.ticket) return void (status = failed(game.tuned ? 'tuned' : 'unranked'));
      status = { kind: 'not' };
      if (rec.score <= 0) return;
      waiting = rec; // nothing is stored or posted until Submit, so a run can never land under someone else's name
      if (rec.score >= ASK_FROM) screen = 'submit';
    },
    screen: () => screen,
    status: () => status,
    canSubmit: () => waiting !== null,
    /** Milliseconds since the submit screen was left. */
    sinceResult: () => performance.now() - movedAt,
    decline: () => toResult({ kind: 'not' }),
    /** "Submit score" on the result screen: a short run, or a change of mind. */
    reopen() {
      if (waiting) screen = 'submit';
    },
    /** A new run or another mode: a run that was not submitted is gone. */
    discard() {
      waiting = null;
    },
    /** Resolves when a submitted run has reached the server (Share and the leaderboard need it there). */
    settled: (): Promise<unknown> => sending ?? Promise.resolve(),
    /** Post the run under the current name (only the Submit button gets here). */
    commit(): Promise<unknown> {
      const rec = waiting;
      const name = getName();
      if (!rec || !name) return sending ?? Promise.resolve();
      waiting = null;
      const id = deaths;
      toResult({ kind: 'sending', name });
      sending = submit(rec);
      return sending.then((r) => {
        if (id !== deaths || game.phase === 'run') return;
        if (r.error === 'name') {
          waiting = rec; // refused by the server: ask again
          screen = 'submit';
          status = { kind: 'badname' };
        } else if (r.ok && r.bot) status = { kind: 'bot' };
        else if (r.ok) {
          const rows = Object.values(r.ranks ?? {}).filter((x): x is Rank => !!x);
          const best = Math.min(...rows.map((x) => x.score)); // the lowest board best: above this run = nothing changed
          status = { kind: 'sent', name, ranks: rankText(r.ranks, LANG === 'et' || !(rows.length && best > rec.score)), best: rows.length && best > rec.score ? best : 0 };
        } else if (r.error === 'offline' || r.error === 'slow down' || /^5/.test(r.error ?? '')) status = { kind: 'later', name };
        else status = failed(r.error ?? '');
      });
    },
    tick() {
      btn.style.display = enabled ? 'inline-flex' : 'none';
    },
  };
}
