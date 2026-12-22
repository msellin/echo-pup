// Leaderboard overlay (DOM, neon styled in index.html) + score submission after each death.
import { hm, t } from './i18n';
import { Game } from './game';
import { Renderer } from './render';
import { BoardTab, boardId } from './boards';
import type { RunRecord } from './game';
import { API, Rank, SubmitResult, fetchBoard, flushPending, getName, keep, prefetchTicket, setName, setOnTicket, playerId, submit, takeTicket, ticketBusy } from './net';
import { nameHelp } from './names';
import { loadBest, todayUTC } from './stats';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

/** Runs from this score ask for a name on the death panel; shorter ones are posted under the current name. */
export const ASK_FROM = 100;

export function setupLeaderboard(game: Game, renderer: Renderer) {
  const root = $<HTMLDivElement>('#lb');
  const btn = $<HTMLButtonElement>('#lbbtn');
  const body = root.querySelector('.body') as HTMLDivElement;
  const podium = root.querySelector('.podium') as HTMLDivElement;
  const list = root.querySelector('ol') as HTMLOListElement;
  const you = root.querySelector('.you') as HTMLDivElement;
  const hint = root.querySelector('.hint') as HTMLDivElement;
  const tabNote = root.querySelector('.tabnote') as HTMLDivElement;
  const form = root.querySelector('form') as HTMLFormElement;
  const nbText = form.querySelector('.nb-text') as HTMLSpanElement;
  const input = form.querySelector('input') as HTMLInputElement;
  const nbBtn = form.querySelector('button') as HTMLButtonElement;
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('.tabs button'));
  let tab: BoardTab = game.mode === 'daily' ? 'daily' : 'week';
  let open = false;
  let pickTab = false; // endless opening: All time while this week's board is still thin (< 10 entries), else This week
  let seen: IntersectionObserver | null = null; // hides the pinned "You" row while your own row is in view

  const enabled = API !== null;
  for (const el of [root, btn]) el.addEventListener('pointerdown', (e) => e.stopPropagation());
  root.addEventListener('keydown', (e) => e.stopPropagation());

  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const rankText = (ranks: Record<string, Rank | null> | undefined) => {
    if (!ranks) return '';
    const parts: string[] = [];
    for (const [b, r] of Object.entries(ranks)) {
      if (!r) continue;
      const label = b.startsWith('daily') ? 'today' : b.startsWith('week') ? 'this week' : 'all time';
      parts.push(`#${r.rank} ${t(label)}`);
    }
    return parts.join(' · ');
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

  function nameRow(mine: number) {
    const name = getName();
    form.classList.remove('edit');
    form.hidden = !!name; // names change after a run, on the death panel (each name is its own row)
    input.value = '';
    nbBtn.textContent = t('Add name');
    nbText.innerHTML =
      mine > 0
        ? t(tab === 'daily' ? 'Your best today: {n} — add a name to rank' : 'Your best: {n} — add a name to rank', { n: `<b>${mine}</b>` })
        : t('Add a name to put your runs on the board');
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
    // No name yet: the player's own local best (not ranked) goes in the name row, so naming has a visible payoff.
    const mine = name ? 0 : shown === 'daily' ? loadBest('daily', todayUTC()).score : shown === 'all' ? loadBest('endless').score : 0;
    nameRow(mine);
    podium.innerHTML = '';
    list.innerHTML = '<li class="gap">' + t('loading…') + '</li>';
    const data = await fetchBoard(shown);
    if (!open || shown !== tab) return;
    body.scrollTop = 0;
    if (!data) {
      list.innerHTML = `<div class="empty err">${t('Leaderboard unreachable. Your runs are kept and sent later.')}</div>`;
      return;
    }
    if (!data.top.length) {
      const msg =
        shown === 'daily' ? "No one has flown today's cave yet." : shown === 'week' ? 'No Endless runs this week yet.' : 'No Endless runs yet.';
      const first = mine > 0 ? t('Add a name and your {n} takes #1.', { n: mine }) : t('Your first run takes #1.');
      const play = shown === 'daily' ? "Play today's cave" : 'Play Endless';
      list.innerHTML = `<div class="empty">${BAT}<div><p>${t(msg)}<br>${first}</p><button class="play">${t(play)}</button></div></div>`;
      list.querySelector('.play')!.addEventListener('click', () => {
        const m = shown === 'daily' ? 'daily' : 'endless';
        if (game.mode !== m) document.querySelector<HTMLButtonElement>(`#mode button[data-mode="${m}"]`)?.click();
        close();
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
    // Your row: pinned under the list while it is out of view (or below the top list altogether).
    if (data.me) {
      const me = data.me;
      you.innerHTML = `<span>${t('You · {rank} of {total}', { rank: `<b>#${me.rank}</b>`, total: me.total })}</span><span class="s">${me.score}</span>`;
      const el = root.querySelector('.pc.me, li.me');
      if (el) {
        seen = new IntersectionObserver(([e]) => (you.hidden = e.isIntersecting), { root: body, threshold: 0.6 });
        seen.observe(el);
      } else you.hidden = false;
    } else if (name) {
      you.innerHTML = `<span>${t('You · no run on this board yet')}</span><span></span>`;
      you.hidden = false;
    }
  }

  function show(t?: BoardTab) {
    if (!enabled) return;
    pickTab = !t;
    if (t) tab = t;
    open = true;
    hint.textContent = '';
    root.classList.add('open');
    void render();
  }
  function close() {
    open = false;
    seen?.disconnect();
    root.classList.remove('open');
    input.blur();
  }

  btn.addEventListener('click', () => show(game.mode === 'daily' ? 'daily' : undefined));
  root.querySelector('.close')!.addEventListener('click', close);
  root.addEventListener('click', (e) => e.target === root && close());
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.tab as BoardTab)));
  setInterval(() => open && !pickTab && subLine(), 30000);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.classList.contains('edit')) {
      // First tap opens the field in place of the text.
      form.classList.add('edit');
      nbBtn.textContent = t('Save');
      input.focus();
      input.select();
      return;
    }
    if (!setName(input.value)) {
      hint.textContent = t(nameHelp); // checked here with the server's own rules, nothing is lost
      return;
    }
    hint.textContent = t('Saved.');
    input.blur();
    const r = await flushPending();
    if (r && !r.ok && r.error === 'name') {
      hint.textContent = t('That name is not allowed. Try another.');
      return;
    }
    if (r?.ok) renderer.rankLine = rankText(r.ranks);
    void render();
  });

  if (enabled) {
    game.ticketFor = takeTicket;
    setOnTicket(() => game.reseedIfIdle());
    renderer.ticketWait = () => game.phase === 'ready' && !game.ticket && ticketBusy(game.mode);
    void prefetchTicket(game.mode);
    void flushPending();
  }
  let deaths = 0;
  let waiting: RunRecord | null = null; // a finished run whose name is still open on the death panel
  let sending: Promise<SubmitResult> | null = null;
  /** Where this run would land, before it is posted: counted from the public top list. */
  async function preview(rec: RunRecord, id: number) {
    const tabs: BoardTab[] = rec.mode === 'daily' ? ['daily'] : ['week', 'all'];
    const boards = await Promise.all(tabs.map(fetchBoard));
    if (id !== deaths || waiting !== rec) return;
    const ranks: Record<string, Rank> = {};
    boards.forEach((b, i) => {
      if (!b) return;
      const rank = b.top.filter((r) => r.score >= rec.score && !r.me).length + 1;
      if (rank <= b.top.length || b.top.length < 10) ranks[boardId(tabs[i])] = { rank, score: rec.score, total: b.top.length };
    });
    renderer.rankLine = rankText(ranks);
  }
  const messages: Record<string, string> = {
    noname: t('Add a name in 🏆 today to get ranked'),
    unranked: t('Not ranked: no leaderboard connection at start'),
    tuned: t('Tuned with ?debug, not ranked'),
    offline: t('Offline: score will be sent later'),
    'slow down': t('Busy: score will be sent later'),
    expired: t('Ticket expired: run not ranked'),
    'ticket used': t('Already ranked from another tab'),
    'old version': t('New version out: refresh to rank'),
    name: t('Name not allowed: pick another in 🏆'),
  };

  return {
    isOpen: () => open,
    close,
    async onDeath() {
      renderer.rankLine = '';
      const id = ++deaths;
      const rec = game.lastRecord;
      if (!enabled || !rec || rec.score <= 0) return;
      if (game.tuned) {
        renderer.rankLine = messages.tuned;
        return;
      }
      waiting = null;
      if (rec.ticket && rec.score >= ASK_FROM) {
        // Arcade style: the name is asked (last one filled in) before the score is posted. Kept on the device meanwhile,
        // so closing the page loses nothing: it is sent under the current name next time.
        keep(getName() ? { ...rec, who: { id: playerId, name: getName() } } : rec);
        waiting = rec;
        return void preview(rec, id);
      }
      const r = await submit(rec);
      if (id !== deaths || game.phase === 'run') return; // a newer run already started: don't show a stale rank
      if (r.ok) renderer.rankLine = rankText(r.ranks);
      else renderer.rankLine = messages[r.error ?? ''] ?? '';
    },
    /** The name is still open for the run on the death panel. */
    asking: () => waiting !== null,
    /** Post the waiting run under the current name (Save, retry, Share, leaderboard, mode switch). */
    commit(): Promise<unknown> {
      const rec = waiting;
      if (!rec || !getName()) return sending ?? Promise.resolve();
      waiting = null;
      const id = deaths;
      sending = submit(rec);
      return sending.then((r) => {
        if (id !== deaths || game.phase === 'run') return;
        renderer.rankLine = r.ok ? rankText(r.ranks) : messages[r.error ?? ''] ?? '';
      });
    },
    tick() {
      btn.style.display = enabled ? 'inline-flex' : 'none';
      if (game.phase === 'run') renderer.rankLine = '';
    },
  };
}
