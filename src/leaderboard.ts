// Leaderboard window and My stats (DOM, styled in index.html #lb) + score submission after each death.
// docs/leaderboard-plan.md: a switch Daily cave | Endless with two tabs each, a line about submitting, and after
// submitting a big place with one small line.
import { ICON } from './icons';
import { deviceRecords, loadLastRun, markSubmitted, saveLastRun, hasSubmitted, Mode, todayUTC } from './stats';
import { placeAt } from './places';
import { caveTotals, dayLog } from './days';
import { CROWN, crowned, STAR_SCORE, escapeRule } from './escape';
import { hm, nth, t } from './i18n';
import { Game } from './game';
import { Renderer } from './render';
import { BoardTab, boardId } from './boards';
import type { RunRecord } from './game';
import { API, BoardRow, Rank, SubmitResult, fetchBoard, flushPending, getName, prefetchTicket, setOnTicket, submit, takeTicket, ticketBusy } from './net';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

/** From this score the submit screen opens by itself; shorter runs go straight to the result, with a Submit button. */
export const ASK_FROM = 100;
/** Under this height the top three are ordinary rows (a podium would be cut in half). */
const COMPACT = 600;

/** What happened to the run on the death panel. 'off' = no leaderboard in this build. */
export type RunStatus =
  | { kind: 'off' | 'not' | 'badname' }
  | { kind: 'sending' | 'later'; name: string }
  | { kind: 'sent'; name: string; big: string; small: string; daily: boolean }
  | { kind: 'bot' }
  | { kind: 'failed'; reason: string };

interface Hooks {
  /** Start a cave from a "Play" button (src/start.ts). */
  play: (mode: Mode, e: MouseEvent) => void;
  /** "Add to home screen" (src/install.ts). */
  install: { works: () => boolean; add: () => Promise<void> };
}

const TABS: Record<Exclude<Mode, 'home'>, [BoardTab, string][]> = {
  daily: [['daily', 'Today'], ['points', 'This week']],
  endless: [['week', 'This week'], ['all', 'All time']],
};
const modeOfTab = (tab: BoardTab): keyof typeof TABS => (tab === 'daily' || tab === 'points' ? 'daily' : 'endless');

export function setupLeaderboard(game: Game, renderer: Renderer, hooks: Hooks) {
  const root = $<HTMLDivElement>('#lb');
  const btn = $<HTMLButtonElement>('#lbbtn');
  const q = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const body = q<HTMLDivElement>('.body');
  const podium = q<HTMLDivElement>('.podium');
  const list = q<HTMLOListElement>('ol');
  const lastWeek = q<HTMLParagraphElement>('.lastweek');
  const you = q<HTMLDivElement>('.you');
  const title = q<HTMLHeadingElement>('h2');
  const line = q<HTMLSpanElement>('.tabnote span');
  const howBtn = q<HTMLButtonElement>('.tabnote button');
  const how = q<HTMLDivElement>('.how');
  const mine = q<HTMLButtonElement>('.mine');
  const sw = Array.from(root.querySelectorAll<HTMLButtonElement>('.sw button'));
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('.tabs button'));
  let tab: BoardTab = 'daily';
  let open = false;
  let stats = false;
  let seen: IntersectionObserver | null = null; // hides the pinned "You" row while your own row is in view

  const enabled = API !== null;
  for (const el of [root, btn]) el.addEventListener('pointerdown', (e) => e.stopPropagation());
  root.addEventListener('keydown', (e) => e.stopPropagation());

  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  // Time to the next UTC midnight, when the daily cave changes.
  const untilNewCave = () => {
    const now = new Date();
    const m = Math.max(1, Math.ceil((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime()) / 60000));
    return hm(m, true);
  };
  const subLine = () => {
    line.textContent =
      tab === 'daily' ? t('New cave in {t}', { t: untilNewCave() }) : tab === 'points' ? t('10 a day + top-place bonus') : t(tab === 'week' ? 'Best run this week' : 'Best run ever');
    howBtn.hidden = tab !== 'points';
    if (tab !== 'points') how.hidden = true;
  };
  const BAT = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="ring" cx="60" cy="60" r="56"/><circle class="ring" cx="60" cy="60" r="56"/><circle class="ring" cx="60" cy="60" r="56"/><use href="#hbat" transform="translate(57 64) scale(3)"/></svg>`;

  // --- My stats ----------------------------------------------------------------------------------------------------
  const dl = q<HTMLDListElement>('.statsbox dl');
  const addHome = q<HTMLButtonElement>('.statsbox .home');
  addHome.addEventListener('click', () => void hooks.install.add().then(() => (addHome.hidden = !hooks.install.works())));
  function fillStats() {
    const r = deviceRecords();
    const place = placeAt(r.m);
    const rows: [string, string][] = [
      [t('Best Daily'), r.daily ? String(r.daily) : '–'],
      [t('Best Endless'), r.endless ? String(r.endless) : '–'],
      [t('Farthest'), `${t('{n} m', { n: r.m })}${place ? ` (${place})` : ''}`],
      [t('Days this week'), String(r.days.length)],
    ];
    const caves = caveTotals();
    if (caves.out || escapeRule('daily', todayUTC())) rows.push([t('Caves finished'), String(caves.out)], [t('Crowns'), String(caves.quiet)]);
    dl.innerHTML = rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    addHome.hidden = !hooks.install.works();
  }
  function setView(on: boolean) {
    stats = on;
    root.classList.toggle('stats', on);
    mine.innerHTML = on ? ICON.back : ICON.stats;
    mine.setAttribute('aria-label', t(on ? 'Back to the leaderboard' : 'My stats'));
    if (on) {
      title.textContent = t('My stats');
      fillStats();
    } else void render();
  }
  mine.addEventListener('click', () => setView(!stats));

  // --- Lists -------------------------------------------------------------------------------------------------------
  async function render() {
    seen?.disconnect();
    you.hidden = true;
    const shown = tab;
    const mode = modeOfTab(shown);
    title.textContent = t('Leaderboard');
    sw.forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
    tabs.forEach((b, i) => {
      b.dataset.tab = TABS[mode][i][0];
      b.textContent = t(TABS[mode][i][1]);
      b.classList.toggle('on', b.dataset.tab === shown);
    });
    subLine();
    lastWeek.hidden = true;
    podium.innerHTML = '';
    list.innerHTML = '<li class="gap">' + t('loading…') + '</li>';
    const data = await fetchBoard(shown);
    if (!open || shown !== tab || stats) return;
    body.scrollTop = 0;
    if (!data) {
      list.innerHTML = `<div class="empty err">${t('Leaderboard unreachable. Your runs are kept and sent later.')}</div>`;
      return;
    }
    if (data.last) {
      lastWeek.textContent = t('Last week: {name}, {n} points', { name: data.last.name, n: data.last.score });
      lastWeek.hidden = false;
    }
    const bots = data.bots ?? [];
    const meText = data.me
      ? t('You · {rank} of {total}', { rank: `<b>${nth(data.me.rank)}</b>`, total: data.me.total })
      : mode === 'daily'
        ? t(hasSubmitted() ? 'You: play today for 10 points' : 'You: play today for your first 10 points')
        : ''; // Endless: silent. This browser's player may have runs under another name or on another device.
    const pin = () => {
      you.innerHTML = `<span>${meText}</span><span class="s">${data.me ? data.me.score : ''}</span>`;
      you.hidden = !meText;
    };
    if (!data.top.length && !bots.length) {
      if (shown === 'week' || shown === 'all') line.textContent = '';
      const msg = shown === 'daily' ? "No one has flown today's cave yet." : shown === 'points' ? 'No points yet this week.' : shown === 'week' ? 'No Endless runs this week yet.' : 'No Endless runs yet.';
      const play = mode === 'daily' ? "Play today's cave" : 'Play Endless';
      list.innerHTML = `<div class="empty">${BAT}<div><p>${t(msg)}<br>${t('Your first run takes #1.')}</p><button class="play">${t(play)}</button></div></div>`;
      list.querySelector('.play')!.addEventListener('click', (e) => {
        close();
        hooks.play(mode, e as MouseEvent);
      });
      return;
    }
    // Tags only where two shown names clash (case-insensitive): otherwise they are noise.
    const meName = getName() || 'you';
    const names = data.top.map((r) => r.name.trim().toLowerCase());
    if (data.me && !data.top.some((r) => r.me)) names.push(meName.trim().toLowerCase());
    const clash = new Set(names.filter((n, i) => names.indexOf(n) !== i));
    const who = (r: BoardRow) => `${esc(r.name)}${clash.has(r.name.trim().toLowerCase()) ? ` <small class="tag">#${esc(r.tag)}</small>` : ''}`;
    const rankOf = (r: BoardRow, i: number) => r.rank ?? i + 1;
    // Your own row also says what the next place needs.
    const extra = (r: BoardRow, i: number) =>
      r.me && i > 0 ? `<small class="d">${t('{n} more for {place}', { n: data.top[i - 1].score - r.score + 1, place: nth(rankOf(data.top[i - 1], i - 1)) })}</small>` : '';
    const top3 = innerHeight < COMPACT ? [] : data.top.slice(0, 3);
    podium.innerHTML = top3
      .map((r, i) => `<div class="pc p${i + 1}${r.me ? ' me' : ''}" style="animation-delay:${[60, 0, 120][i]}ms"><span class="r">${rankOf(r, i)}</span><span class="n">${who(r)}</span><span class="s">${r.score}</span></div>`)
      .join('');
    list.innerHTML = data.top
      .slice(top3.length)
      .map((r, j) => `<li class="${r.me ? 'me' : ''}" style="animation-delay:${Math.min(j + top3.length, 12) * 25}ms"><span class="r">${rankOf(r, j + top3.length)}</span><span class="n">${who(r)}</span>${extra(r, j + top3.length)}<span class="s">${r.score}</span></li>`)
      .join('');
    // Runs played by a script: after everyone else, with a robot instead of a place.
    if (bots.length)
      list.innerHTML +=
        `<li class="gap bots">${t('Robots (not ranked)')}</li>` +
        bots.map((r) => `<li class="bot${r.me ? ' me' : ''}"><span class="r">${ICON.robot}</span><span class="n">${esc(r.name)}</span><span class="s">${r.score}</span></li>`).join('');
    // Your row is scrolled into view; while it isn't (scrolled away, or below the top list) it is pinned at the bottom.
    pin();
    const el = root.querySelector<HTMLElement>('.pc.me, li.me');
    if (el) {
      const b = body.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      if (r.bottom > b.bottom) body.scrollTop += r.top - b.top - b.height / 2;
      you.hidden = true;
      seen = new IntersectionObserver(([e]) => (you.hidden = e.isIntersecting), { root: body, threshold: 0.6 });
      seen.observe(el);
    }
  }

  const lastTab = (): BoardTab => (loadLastRun() === 'endless' ? 'week' : 'daily');
  function show(to: BoardTab) {
    if (!enabled) return;
    tab = to;
    open = true;
    how.hidden = true;
    root.classList.add('open');
    setView(false);
  }
  function close() {
    open = false;
    seen?.disconnect();
    root.classList.remove('open');
  }

  btn.addEventListener('click', () => show(lastTab()));
  q('.close').addEventListener('click', close);
  root.addEventListener('click', (e) => e.target === root && close());
  tabs.forEach((b) => b.addEventListener('click', () => show(b.dataset.tab as BoardTab)));
  sw.forEach((b) => b.addEventListener('click', () => show(TABS[b.dataset.mode as keyof typeof TABS][0][0])));
  howBtn.addEventListener('click', () => {
    how.hidden = !how.hidden;
    if (!how.hidden) body.scrollTop = 0; // the list may be scrolled down to your row
  });
  addEventListener('resize', () => open && !stats && void render());
  setInterval(() => open && !stats && subLine(), 30000);
  if (enabled) {
    game.ticketFor = takeTicket;
    setOnTicket(() => game.reseedIfIdle());
    renderer.ticketWait = () => game.phase === 'ready' && !game.ticket && ticketBusy(game.mode);
    // Both caves at once: each start button needs its ticket (src/start.ts).
    void prefetchTicket('daily');
    void prefetchTicket('endless');
    void flushPending();
  }

  // --- The run on the death panel ----------------------------------------------------------------------------------
  let deaths = 0;
  let waiting: RunRecord | null = null; // the run on the death panel, while it is not submitted
  let skipped: RunRecord | null = null; // today's best run in a cave with a way out that was not submitted: Submit sends it if it beats the one on the card
  let sending: Promise<SubmitResult> | null = null;
  let screen: 'submit' | 'result' = 'result';
  let status: RunStatus = { kind: 'off' };
  let pitch = ''; // the line over the name field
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

  /** "This would be 7th today", or a reason to add the name. */
  async function fillPitch(rec: RunRecord, id: number) {
    const daily = rec.mode === 'daily';
    const n = rec.score;
    const data = await fetchBoard(daily ? 'daily' : 'week', n);
    if (id !== deaths) return;
    const p = data?.preview;
    const best = data?.me?.score ?? 0;
    const reason = daily ? t('Add your name for 10 points') : t('Save your score and try to beat it');
    if (best >= n) pitch = t(daily ? 'Your best today is {n}' : 'Your best this week is {n}', { n: best });
    // A place worth hearing: the better half, or hardly anyone yet (or the 10 points are already in).
    else if (p && (p.total - 1 < 4 || p.rank * 2 <= p.total || (daily && data?.me))) pitch = t(daily ? 'This would be {place} today' : 'This would be {place} this week', { place: nth(p.rank) });
    else pitch = reason;
  }

  /** The two lines after submitting: the place, then the one thing worth knowing. */
  function sentLines(rec: RunRecord, r: SubmitResult): { big: string; small: string } {
    const daily = rec.mode === 'daily';
    const row: Rank | null | undefined = Object.entries(r.ranks ?? {}).find(([b]) => b.startsWith(daily ? 'daily' : 'week'))?.[1];
    if (!row) return { big: '', small: '' };
    const place = t(daily ? '{place} today' : '{place} this week', { place: nth(row.rank) });
    if (daily && r.points?.added) return { big: place, small: t('+10 points in the week race') };
    if (row.rank === 1) return { big: place, small: t(daily ? 'You lead today' : 'You lead this week') };
    if (row.score > rec.score) return { big: place, small: t(daily ? 'Your best today: {n}' : 'Your best this week: {n}', { n: row.score }) };
    const next = r.next;
    return { big: place, small: next && next.gap <= row.score * 0.25 ? t('Next: {name}, {n}', { name: next.name, n: row.score + next.gap - 1 }) : '' };
  }

  // Today's place in the Daily cave, for its start button.
  let today: { day: string; rank: number } | null = null;
  let asked = 0;
  async function askToday() {
    if (!enabled || !getName()) return;
    const id = ++asked;
    const day = todayUTC();
    const data = await fetchBoard('daily');
    if (id !== asked || !data) return;
    today = data.me ? { day, rank: data.me.rank } : null;
    if (data.me) markSubmitted();
  }

  return {
    isOpen: () => open,
    close,
    onDeath() {
      deaths++;
      sending = null;
      waiting = null;
      screen = 'result';
      status = { kind: 'off' };
      pitch = '';
      movedAt = -1e9;
      const rec = game.lastRecord;
      if (rec) saveLastRun(rec.mode);
      if (!enabled || !rec) return;
      if (game.tuned || !rec.ticket) return void (status = failed(game.tuned ? 'tuned' : 'unranked'));
      status = { kind: 'not' };
      if (rec.score <= 0) return;
      waiting = rec; // nothing is stored or posted until Submit, so a run can never land under someone else's name
      // A cave with a way out goes straight to its stars; saving the score is a button there (docs/three-modes-plan.md).
      if (rec.score >= ASK_FROM && !escapeRule(rec.mode, rec.day)) screen = 'submit';
      void fillPitch(rec, deaths);
    },
    screen: () => screen,
    status: () => status,
    pitch: () => pitch,
    canSubmit: () => waiting !== null,
    /** Milliseconds since the submit screen was left. */
    sinceResult: () => performance.now() - movedAt,
    decline: () => toResult({ kind: 'not' }),
    /** "Submit score" on the result screen: a short run, or a change of mind. */
    reopen() {
      if (waiting) screen = 'submit';
    },
    /** A new run or another mode: a run that was not submitted is gone (but see `skipped`). */
    discard() {
      if (waiting && escapeRule(waiting.mode, waiting.day) && (skipped?.day !== waiting.day || waiting.score > skipped!.score)) skipped = waiting;
      waiting = null;
    },
    /** The start screen appeared: refresh today's place. */
    askToday: () => void askToday(),
    /** The short status on "Play Daily cave": today's place, or the 10 points waiting. Nothing before the first submit. */
    dailyLine(): string {
      if (escapeRule('daily', todayUTC())) {
        const d = dayLog(todayUTC());
        if (!d.out) return t("Get out of today's cave");
        const stars = '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars);
        return crowned(d) ? t('Crown! New cave in {t}', { t: untilNewCave() }) : t(d.stars < 3 ? '{stars} Next star: {n}' : '{stars} Crown: {n}', { stars, n: [...STAR_SCORE, CROWN][d.stars] });
      }
      if (today?.day === todayUTC()) return t("You're {place} today", { place: nth(today.rank) });
      return hasSubmitted() ? t('Play today: +10 points') : '';
    },
    /** A run of today's cave is on the board already: no more points for today. */
    scoredToday: () => today?.day === todayUTC(),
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
      const better = skipped && skipped.day === rec.day && skipped.mode === rec.mode && skipped.score > rec.score ? skipped : null;
      // The better run's ticket may be too old by now: then the run on the card counts.
      sending = better ? submit(better).then((r) => (r.error === 'expired' || r.error === 'ticket used' ? submit(rec) : r)) : submit(rec);
      return sending.then((r) => {
        if (r.ok && skipped?.mode === rec.mode) skipped = null; // an Endless score says nothing about today's cave
        if (r.ok && !r.bot) {
          markSubmitted();
          void askToday();
        }
        if (id !== deaths || game.phase === 'run') return;
        if (r.error === 'name') {
          waiting = rec; // refused by the server: ask again
          screen = 'submit';
          status = { kind: 'badname' };
        } else if (r.ok && r.bot) status = { kind: 'bot' };
        else if (r.ok) status = { kind: 'sent', name, daily: rec.mode === 'daily', ...sentLines(rec, r) };
        else if (r.error === 'offline' || r.error === 'slow down' || /^5/.test(r.error ?? '')) status = { kind: 'later', name };
        else status = failed(r.error ?? '');
      });
    },
    tick() {
      btn.style.display = enabled ? 'inline-flex' : 'none';
    },
  };
}
