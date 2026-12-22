// Leaderboard overlay (DOM, neon styled in index.html) + score submission after each death.
import { Game } from './game';
import { Renderer } from './render';
import { BoardTab } from './boards';
import { API, Rank, fetchBoard, flushPending, getName, prefetchTicket, setName, setOnTicket, submit, takeTicket, ticketBusy } from './net';
import { nameHelp } from './names';
import { loadBest, todayUTC } from './stats';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

export function setupLeaderboard(game: Game, renderer: Renderer) {
  const root = $<HTMLDivElement>('#lb');
  const btn = $<HTMLButtonElement>('#lbbtn');
  const list = root.querySelector('ol') as HTMLOListElement;
  const hint = root.querySelector('.hint') as HTMLDivElement;
  const tabNote = root.querySelector('.tabnote') as HTMLDivElement | null;
  const form = root.querySelector('form') as HTMLFormElement;
  const input = form.querySelector('input') as HTMLInputElement;
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('.tabs button'));
  let tab: BoardTab = game.mode === 'daily' ? 'daily' : 'week';
  let open = false;
  let pickTab = false; // endless opening: All time while this week's board is still thin (< 10 entries), else This week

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
      parts.push(`#${r.rank} ${label}`);
    }
    return parts.join(' · ');
  };

  async function render() {
    if (pickTab) {
      tabs.forEach((t) => t.classList.remove('on'));
      list.innerHTML = '<li class="gap">loading…</li>';
      const week = await fetchBoard('week');
      if (!open || !pickTab) return; // closed, or a tab was chosen meanwhile
      pickTab = false;
      tab = week && week.top.length < 10 ? 'all' : 'week';
    }
    const shown = tab;
    tabs.forEach((t) => t.classList.toggle('on', t.dataset.tab === tab));
    // Week and all time are Endless boards: say so, or a daily score above the all-time #1 looks like a bug.
    if (tabNote) tabNote.textContent = tab === 'daily' ? 'Daily cave: the same cave for everyone today' : `Endless mode · ${tab === 'week' ? 'best run this week' : 'best run ever'}`;
    const name = getName();
    input.value = name;
    form.querySelector('button')!.textContent = name ? 'Rename' : 'Save';
    if (!name) hint.textContent = 'Pick a name to put your best runs on the world board.';
    list.innerHTML = '<li class="gap">loading…</li>';
    const data = await fetchBoard(shown);
    if (!open || shown !== tab) return;
    if (!data) {
      list.innerHTML = '<div class="empty">Leaderboard unreachable. Your runs are kept and sent later.</div>';
      return;
    }
    // No name yet: show the player's own local best (not ranked) as a dim row, so naming has a visible payoff.
    const mine = name ? 0 : shown === 'daily' ? loadBest('daily', todayUTC()).score : shown === 'all' ? loadBest('endless').score : 0;
    const unranked = mine > 0 ? `<li class="gap unranked">You: ${mine} · add a name above to rank</li>` : '';
    if (!data.top.length) {
      list.innerHTML = '<div class="empty">No scores yet. Be the first.</div>' + unranked;
      return;
    }
    const row = (i: number, r: { name: string; tag: string; score: number; me: boolean }) =>
      `<li class="${i < 3 ? `p${i + 1}` : ''} ${r.me ? 'me' : ''}" style="animation-delay:${Math.min(i, 12) * 25}ms"><span class="r">${i + 1}</span><span class="n">${esc(r.name)} <small>#${esc(r.tag)}</small></span><span class="s">${r.score}</span></li>`;
    let html = data.top.map((r, i) => row(i, r)).join('');
    if (data.me && !data.top.some((r) => r.me)) {
      html += `<li class="gap">⋯</li>` + row(data.me.rank - 1, { name: getName() || 'you', tag: data.me.tag, score: data.me.score, me: true }).replace(/class="p\d /, 'class="');
    }
    list.innerHTML = html + unranked;
    if (name) hint.textContent = data.me ? `You: #${data.me.rank} of ${data.me.total}` : 'No run on this board yet.';
  }

  function show(t?: BoardTab) {
    if (!enabled) return;
    pickTab = !t;
    if (t) tab = t;
    open = true;
    root.classList.add('open');
    void render();
  }
  function close() {
    open = false;
    root.classList.remove('open');
    input.blur();
  }

  btn.addEventListener('click', () => show(game.mode === 'daily' ? 'daily' : undefined));
  root.querySelector('.close')!.addEventListener('click', close);
  root.addEventListener('click', (e) => e.target === root && close());
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.tab as BoardTab)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!setName(input.value)) {
      hint.textContent = nameHelp; // checked here with the server's own rules, nothing is lost
      return;
    }
    hint.textContent = 'Saved.';
    input.blur();
    const r = await flushPending();
    if (r && !r.ok && r.error === 'name') {
      hint.textContent = 'That name is not allowed. Try another.';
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
  const messages: Record<string, string> = {
    noname: 'Add a name in 🏆 today to get ranked',
    unranked: 'Not ranked: no leaderboard connection at start',
    tuned: 'Tuned with ?debug, not ranked',
    offline: 'Offline: score will be sent later',
    'slow down': 'Busy: score will be sent later',
    expired: 'Ticket expired: run not ranked',
    'ticket used': 'Already ranked from another tab',
    'old version': 'New version out: refresh to rank',
    name: 'Name not allowed: pick another in 🏆',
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
      const r = await submit(rec);
      if (id !== deaths || game.phase === 'run') return; // a newer run already started: don't show a stale rank
      if (r.ok) renderer.rankLine = rankText(r.ranks);
      else renderer.rankLine = messages[r.error ?? ''] ?? '';
    },
    tick() {
      btn.style.display = enabled ? 'block' : 'none';
      if (game.phase === 'run') renderer.rankLine = '';
    },
  };
}
