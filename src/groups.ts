// Group boards ("whiteboard"), challenge links and Share. Everything is built here in the DOM (own styles), so the
// shared page markup only needs the existing #share button. Generic wording: a group can be a gym, an office, friends.
//
// Links and groups only on our own site and itch (PORTAL === ''): portals forbid links off their site and Poki blocks
// external requests, so there Share copies text without our URL and no group UI is shown.
import { dayLog } from './days';
import { crowned, escapeRule } from './escape';
import { type Dare, befriend, dare, flushFlights, loadWay, setDare, wayOn, wayPost } from './way';
import { caveLog } from './wayhome';
import { CAVES } from './wayhome-caves';
import { LOCALE, t, withLang } from './i18n';
import { ICON } from './icons';
import { Game } from './game';
import { drawShareCard } from './sharecard';
import { lamps, season, setFriend } from './season';
import { PORTAL } from './portal';
import { API, flushPending, getName, playerId, setName } from './net';
import { GROUP_NAME_MAX, cleanGroupName, cleanName, groupNameHelp, nameHelp } from './names';
import { Mode, loadBest, saveMode, todayUTC } from './stats';

/** Groups, challenge links and our URL in Share text. */
export const linksOn = PORTAL === '' && API !== null;
/** Base of links we hand out: the API host for builds hosted elsewhere (itch), else this site. */
const base = () => (API || location.origin).replace(/\/+$/, '');

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* storage unavailable */
  }
};
const readJson = <T>(k: string): T | null => {
  try {
    return JSON.parse(read(k) ?? 'null') as T;
  } catch {
    return null;
  }
};

// --- Links in the address bar. Read before the Game is created (imports run first), so a group or challenge
//     link opens straight into today's daily cave. -------------------------------------------------------------
const GROUP_RE = /^\/g\/([a-hjkmnp-z2-9]{14})\/?$/;
const CHALLENGE_RE = /^\/c\/([A-Za-z0-9_.-]{10,140})\/?$/;
const linkGroup = linksOn ? GROUP_RE.exec(location.pathname)?.[1] ?? null : null;
const linkChallenge = linksOn ? CHALLENGE_RE.exec(location.pathname)?.[1] ?? null : null;
const linkAdmin = linkGroup ? /(?:^#|&)admin=([A-Za-z0-9_-]{22})(?:&|$)/.exec(location.hash)?.[1] ?? null : null;
const linkLamps = Number(/[?&]tree=(\d{1,2})(?:&|$)/.exec(location.search)?.[1] ?? 0);
/** A Way home challenge ("w|…" in the readable part, server/way.ts), not one for the Daily cave. */
const linkCave = !!linkChallenge?.startsWith('d3');
if (linkGroup || (linkChallenge && !linkCave)) saveMode('daily');

// --- Local state ------------------------------------------------------------------------------------------------
interface MyGroup {
  code: string;
  name: string;
}
const GROUP_KEY = 'ping.group.v1';
const adminKey = (code: string) => `ping.groupadmin.${code}`;
const myGroup = () => {
  const g = readJson<MyGroup>(GROUP_KEY);
  return g && typeof g.code === 'string' && typeof g.name === 'string' ? g : null;
};
const setMyGroup = (g: MyGroup | null) => write(GROUP_KEY, g ? JSON.stringify(g) : null);

interface Target {
  lamps?: number; // the sender's holiday tree (src/season.ts)
  name: string;
  score: number;
  day: string;
}
const TARGET_KEY = 'ping.challenge.v1';

/** Endless best of today (the stored endless best is all-time); daily bests are per day already. */
const endlessKey = (day: string) => `ping.daybest.endless.${day}`;
function bestToday(mode: Mode) {
  const day = todayUTC();
  if (mode === 'daily') return loadBest('daily', day).score;
  return Number(read(endlessKey(day)) ?? 0) || 0;
}

// --- API --------------------------------------------------------------------------------------------------------
export interface GroupBoard {
  code: string;
  name: string;
  day: string;
  members: number;
  played: number;
  member: boolean;
  admin: boolean;
  today: { name: string; tag: string; score: number; tries: number; me: boolean }[];
  points: { name: string; tag: string; points: number; days: number; me: boolean }[];
  hidden?: { name: string; tag: string }[];
}
async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown, extra: Record<string, string> = {}): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: { 'x-player': playerId, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...extra },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    let data = {} as T & { error?: string };
    try {
      data = await res.json();
    } catch {
      /* not JSON */
    }
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: 'offline' } as T & { error?: string } };
  }
}
const fetchGroup = (code: string) => {
  const secret = read(adminKey(code));
  return call<GroupBoard>('GET', `/api/group/${code}`, undefined, secret ? { 'x-admin': secret } : {});
};
const errText = (e: string | undefined) =>
  t(e === 'offline' ? 'No connection. Try again in a moment.' : e === 'slow down' ? 'Too many tries. Wait a bit and try again.' : e === 'full' ? 'This group is full.' : 'Something went wrong. Try again.');

// --- DOM --------------------------------------------------------------------------------------------------------
const CSS = `
#gp { position: fixed; inset: 0; z-index: 7; display: none; align-items: center; justify-content: center; background: rgba(0,0,0,.6); backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px); }
#gp.open { display: flex; }
#gp .wb { position: relative; box-sizing: border-box; width: min(440px, calc(100vw - 24px)); max-height: calc(100vh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); overflow-y: auto;
  padding: 18px 18px 16px; color: #fff; background: linear-gradient(180deg, rgba(0,40,50,.95), rgba(0,6,10,.97)); border: 1px solid rgba(0,245,255,.55); border-radius: 16px;
  box-shadow: 0 0 24px rgba(0,245,255,.25), inset 0 0 30px rgba(0,245,255,.08); font: 600 16px var(--font-display); -webkit-user-select: text; user-select: text; }
#gp h2 { margin: 0 40px 4px 0; font: 800 clamp(21px, 6.5vw, 28px)/1.15 var(--font-display); color: #00F5FF; text-shadow: 0 0 12px rgba(0,245,255,.6); overflow-wrap: anywhere; }
#gp h3 { margin: 16px 0 6px; font: 800 13px var(--font-display); letter-spacing: .14em; color: #9AA4AD; }
#gp p { margin: 6px 0; line-height: 1.35; }
#gp .sub { color: #9AA4AD; font-size: 14px; }
#gp .big { font-size: 18px; }
#gp ol { list-style: none; margin: 0; padding: 0; }
#gp li { display: grid; grid-template-columns: 34px 1fr auto auto; gap: 10px; align-items: baseline; padding: 7px 6px; margin: 3px 0; border-radius: 8px; background: rgba(255,255,255,.03); font-variant-numeric: tabular-nums; }
#gp li .r { font-weight: 800; color: #9AA4AD; }
#gp li .n { font-size: 19px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#gp li .s { font-size: 21px; font-weight: 800; }
#gp li .t { font-size: 13px; color: #9AA4AD; min-width: 40px; text-align: right; }
#gp li.me { outline: 1px solid #39FF14; background: rgba(57,255,20,.10); }
#gp li.h { opacity: .5; }
#gp li button { padding: 2px 8px; font-size: 13px; }
#gp .poster { display: block; width: auto; max-width: 100%; max-height: min(56vh, 520px); margin: 8px auto 12px; border-radius: 12px; -webkit-touch-callout: default; }
#gp button:disabled { opacity: .5; }
#gp .poster + .row { display: flex; flex-wrap: wrap; gap: 8px; } #gp .poster + .row button { flex: 1 0 auto; min-height: 44px; } #gp .poster + .row .go { flex: 1 0 100%; min-height: 50px; font-size: 18px; }
@media (max-height: 520px) and (orientation: landscape) { #gp .wb:has(.poster) { display: grid; grid-template-columns: auto 1fr; column-gap: 18px; align-items: start; } #gp .wb:has(.poster) .poster { grid-column: 1; grid-row: 1 / 4; margin: 0; max-height: calc(100vh - 62px); } #gp .wb:has(.poster) > :not(.poster):not(.x) { grid-column: 2; } }
#gp .empty { padding: 10px 4px; color: #9AA4AD; }
#gp button { font: 700 15px var(--font-display); color: #fff; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.25); border-radius: 8px; padding: 9px 14px; cursor: pointer; }
#gp button.go { color: #000; background: #00F5FF; border-color: #00F5FF; box-shadow: 0 0 12px rgba(0,245,255,.45); }
#gp button.x { position: absolute; top: 10px; right: 10px; width: 38px; height: 38px; padding: 0; font-size: 18px; }
#gp button.leave { margin-left: auto; padding: 9px 4px; color: #9AA4AD; background: none; border: none; text-decoration: underline; font-weight: 600; }
#gp .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }
#gp input, #gp textarea { box-sizing: border-box; width: 100%; font: 600 16px var(--font-display); color: #fff; background: rgba(0,0,0,.5); border: 1px solid rgba(0,245,255,.45); border-radius: 8px; padding: 9px 10px; margin: 4px 0; outline: none; }
#gp input:focus, #gp textarea:focus { border-color: #00F5FF; box-shadow: 0 0 10px rgba(0,245,255,.35); }
#gp textarea { font: 14px/1.4 ui-monospace, Menlo, monospace; resize: none; overflow-wrap: anywhere; word-break: break-all; }
#gp label { display: block; margin-top: 10px; font-size: 14px; color: #9AA4AD; }
#gp .err { color: #FF6B81; min-height: 1.2em; font-size: 14px; }
#gp .link { display: flex; gap: 6px; } #gp .link input { flex: 1; min-width: 0; } #gp .link input[readonly] { font: 13px ui-monospace, Menlo, monospace; }
/* The name question: on touch at the top, so the on-screen keyboard leaves its buttons free. */
#gp h2 + .sub:has(+ .ask) { margin-right: 44px; } #gp .ask { margin-top: 10px; min-height: 48px; } #gp .ask + .err:empty { display: none; } #gp .ask ~ .row .go { flex: 1 0 100%; min-height: 50px; font-size: 18px; } #gp .ask ~ .row .no { flex: 1 0 100%; min-height: 44px; background: none; border-color: transparent; color: #C9D2D9; }
@media (pointer: coarse) { #gp:has(.ask) { align-items: flex-start; padding-top: calc(12px + env(safe-area-inset-top)); } }
@media (max-height: 380px) { #gp .ask ~ .row .go { flex: 2 0 0; min-height: 44px; } #gp .ask ~ .row .no { flex: 1 0 0; } }
#gp .note { font-size: 13px; color: #9AA4AD; }
#gt { position: fixed; left: 50%; top: calc(64px + env(safe-area-inset-top)); transform: translateX(-50%); z-index: 4; display: none; width: max-content; max-width: calc(100vw - 32px); box-sizing: border-box;
  padding: 7px 14px; border-radius: 999px; font: 700 14px var(--font-display); color: #000; background: #FFF04D; box-shadow: 0 0 14px rgba(255,240,77,.55); text-align: center; pointer-events: none; }
/* Short landscape: the pill sits in the top row (between mute and the HUD labels), clear of the title. */
@media (orientation: landscape) and (max-height: 520px) { #gt { top: calc(18px + env(safe-area-inset-top)); max-width: calc(100vw - 300px); } }
#gt.done { background: #39FF14; box-shadow: 0 0 14px rgba(57,255,20,.55); }
#gt.info { color: #fff; background: rgba(20,30,36,.92); box-shadow: none; border: 1px solid rgba(255,255,255,.3); }
#glb { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 44px; padding: 9px 10px; font-size: 14px; color: #00F5FF; background: transparent; border: 1px solid rgba(0,245,255,.55); }
`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (n: number) => Math.floor(n).toLocaleString('en-US');
const dayText = (day: string) => new Date(day + 'T00:00:00Z').toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

let panel: HTMLDivElement;
let box: HTMLDivElement;
let banner: HTMLDivElement;
let onClose: (() => void) | null = null;
const isOpen = () => panel?.classList.contains('open');
/** A group / share panel is open (main hides the start-screen name field behind it). */
export const groupsOpen = () => !!isOpen();

function openPanel(html: string) {
  box.innerHTML = `<button class="x ib" aria-label="${t('Close')}">${ICON.close}</button>${html}`;
  box.querySelector('.x')!.addEventListener('click', closePanel);
  panel.classList.add('open');
}
function closePanel() {
  panel.classList.remove('open');
  const f = onClose;
  onClose = null;
  f?.();
}
const $in = <T extends HTMLElement>(sel: string) => box.querySelector(sel) as T;

let bannerUntil = 0;
function info(text: string, ms = 5000) {
  banner.className = 'info';
  banner.textContent = text;
  bannerUntil = Date.now() + ms;
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
function linkRow(label: string, url: string, note = '') {
  return `<label>${esc(label)}</label><div class="link"><input readonly value="${esc(url)}"><button data-copy="${esc(url)}">${t('Copy')}</button></div>${note ? `<div class="note">${esc(note)}</div>` : ''}`;
}
function wireCopy() {
  box.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) =>
    b.addEventListener('click', async () => {
      const ok = await copy(b.dataset.copy!);
      if (!ok) (b.previousElementSibling as HTMLInputElement).select();
      b.textContent = t(ok ? 'Copied ✓' : 'Select + copy');
      setTimeout(() => (b.textContent = t('Copy')), 1500);
    }),
  );
}
/** A name field only when no name is saved; returns the saved name or null (with the reason shown). */
function nameField() {
  return getName() ? '' : `<label>${t('Your name on the board')}</label><input class="pname" maxlength="14" autocomplete="nickname" placeholder="${t('Your name')}">`;
}
function takeName(): string | null {
  const saved = getName();
  if (saved) return saved;
  const v = cleanName($in<HTMLInputElement>('.pname')?.value ?? '');
  if (!v) $in<HTMLElement>('.err').textContent = t(nameHelp);
  return v;
}
/** Save a name typed in a group form, only once the server accepted the action. */
function keepName(name: string) {
  if (getName()) return;
  setName(name);
}

// --- Views ------------------------------------------------------------------------------------------------------
let game: Game;

const PENDING_KEY = 'ping.groupinvite.v1'; // an invite declined with "Not now": offered again in the 🏆 panel for 7 days
interface Pending extends MyGroup {
  until: number;
}
const pendingInvite = () => {
  const p = readJson<Pending>(PENDING_KEY);
  return p && typeof p.code === 'string' && p.until > Date.now() && !myGroup() ? p : null;
};

/** Start today's cave, with the real click (src/start.ts). */
let playDaily: (e: MouseEvent) => void = () => {};
let playCaveNo: (n: number, e: MouseEvent) => void = () => {};
function playToday(e: Event) {
  closePanel();
  playDaily(e as MouseEvent);
}

async function join(code: string, groupName: string) {
  const name = takeName();
  if (!name) return;
  const r = await call<{ name: string }>('POST', `/api/group/${code}/join`, { name });
  if (!r.ok) {
    $in<HTMLElement>('.err').textContent = r.data.error === 'name' ? t(nameHelp) : r.data.error === 'not found' ? t('This group no longer exists.') : errText(r.data.error);
    return;
  }
  keepName(name);
  write(PENDING_KEY, null);
  setMyGroup({ code, name: r.data.name ?? groupName });
  await showBoard(code);
}

function showJoin(b: GroupBoard) {
  const cur = myGroup();
  openPanel(`<h2>${t('Join {name}?', { name: esc(b.name) })}</h2>
    <p class="sub">${t("A private board for today's cave. Players: {n} · played today: {p}.", { n: b.members, p: b.played })}</p>
    ${cur && cur.code !== b.code ? `<p class="sub">${t("You'll leave {name}.", { name: esc(cur.name) })}</p>` : ''}
    ${nameField()}<div class="err"></div>
    <div class="row"><button class="go">${t('Join')}</button><button class="no">${t('Not now')}</button></div>`);
  $in('.go').addEventListener('click', () => void join(b.code, b.name));
  $in('.no').addEventListener('click', () => {
    write(PENDING_KEY, JSON.stringify({ code: b.code, name: b.name, until: Date.now() + 7 * 864e5 }));
    closePanel();
  });
  $in<HTMLInputElement>('.pname')?.addEventListener('keydown', (e) => e.key === 'Enter' && void join(b.code, b.name));
}

function boardHtml(b: GroupBoard) {
  const hideBtn = (tag: string, hidden: boolean) => (b.admin ? `<button data-hide="${esc(tag)}" data-h="${hidden ? 0 : 1}">${t(hidden ? 'Show' : 'Hide')}</button>` : '');
  const today = b.today.length
    ? `<ol>${b.today
        .map((r, i) => `<li class="${r.me ? 'me' : ''}"><span class="r">${i + 1}</span><span class="n">${esc(r.name)}</span><span class="s">${fmt(r.score)}</span><span class="t">${r.tries > 1 ? t('try {n}', { n: r.tries }) : ''}${hideBtn(r.tag, false)}</span></li>`)
        .join('')}</ol>`
    : `<div class="empty">${t("Nobody has flown today's cave yet. Be first.")}</div>`;
  const week = b.points.length
    ? `<ol>${b.points
        .map((r, i) => `<li class="${r.me ? 'me' : ''}"><span class="r">${i + 1}</span><span class="n">${esc(r.name)}</span><span class="s">${r.points}</span><span class="t">${r.days === 1 ? t('1 day') : t('{n} days', { n: r.days })}</span></li>`)
        .join('')}</ol>`
    : `<div class="empty">${t('No points yet this week.')}</div>`;
  const hidden = b.admin && b.hidden?.length
    ? `<h3>${t('HIDDEN')}</h3><ol>${b.hidden.map((r) => `<li class="h"><span class="r">–</span><span class="n">${esc(r.name)}</span><span class="s"></span><span class="t">${hideBtn(r.tag, true)}</span></li>`).join('')}</ol>`
    : '';
  const admin = b.admin
    ? `<h3>${t('ADMIN')}</h3><label>${t('Group name')}</label><div class="link"><input class="gname" maxlength="${GROUP_NAME_MAX}" value="${esc(b.name)}"><button class="ren">${t('Rename')}</button></div>
       <div class="note">${t('Only people with the admin link can do this. Hide removes someone from this board.')}</div>`
    : '';
  return `<h2>${esc(b.name)}</h2>
    <p class="sub">${esc(dayText(b.day))} · ${t("today's cave")}</p>
    <p class="big">${t('{a} of {b} played today', { a: `<b>${b.played}`, b: `${b.members}</b>` })}</p>
    ${b.member ? '' : `<p class="sub">${t('You are not on this board.')}</p>`}
    <div class="err"></div>
    <div class="row">${b.member ? `<button class="go play">${t("Play today's cave")}</button><button class="inv">${t('Invite')}</button><button class="leave">${t('Leave group')}</button>` : `<button class="go join">${t('Join')}</button>`}</div>
    <h3>${t('TODAY')}</h3>${today}
    <h3>${t('THIS WEEK · GROUP POINTS')}</h3>${week}
    <div class="note">${t("1 point for each day you play, +3 / +2 / +1 for the day's top three.")}</div>
    ${hidden}
    ${admin}`;
}

async function showBoard(code: string) {
  const r = await fetchGroup(code);
  if (!r.ok) {
    if (r.status === 404) {
      if (myGroup()?.code === code) setMyGroup(null);
      openPanel(`<h2>${t('Group not found')}</h2><p class="sub">${t("This group link doesn't work any more.")}</p>`);
    } else openPanel(`<h2>${t('Group board')}</h2><p class="err">${esc(errText(r.data.error))}</p>`);
    return;
  }
  const b = r.data;
  const mine = myGroup();
  if (b.member && (!mine || mine.code !== code || mine.name !== b.name)) setMyGroup({ code, name: b.name });
  if (!b.member && mine?.code === code) setMyGroup(null);
  openPanel(boardHtml(b));
  $in('.play')?.addEventListener('click', playToday);
  $in('.join')?.addEventListener('click', () => showJoin(b));
  $in('.inv')?.addEventListener('click', () => showInvite(b.code, b.name));
  $in('.leave')?.addEventListener('click', async () => {
    if (!confirm(t('Leave {name}?', { name: b.name }))) return;
    const res = await call('POST', '/api/group/leave', {});
    if (!res.ok) return void ($in<HTMLElement>('.err').textContent = errText(res.data.error));
    setMyGroup(null);
    closePanel();
    info(t('You left {name}.', { name: b.name }));
  });
  const secret = read(adminKey(code));
  const admin = async (body: Record<string, unknown>) => {
    const res = await call('POST', `/api/group/${code}/admin`, { secret, ...body });
    if (!res.ok) return void ($in<HTMLElement>('.err').textContent = res.data.error === 'name' ? t(groupNameHelp) : res.data.error === 'admin' ? t('Admin link not valid.') : errText(res.data.error));
    await showBoard(code);
  };
  $in('.ren')?.addEventListener('click', () => void admin({ name: $in<HTMLInputElement>('.gname').value }));
  box.querySelectorAll<HTMLButtonElement>('[data-hide]').forEach((btn) => btn.addEventListener('click', () => void admin({ hide: { tag: btn.dataset.hide, hidden: btn.dataset.h === '1' } })));
}

function showInvite(code: string, name: string, secret?: string) {
  const invite = withLang(`${base()}/g/${code}`);
  openPanel(`<h2>${esc(name)}</h2>
    ${secret ? `<p class="sub">${t('Your group board is ready. Share the invite link with your group.')}</p>` : ''}
    ${linkRow(t('Invite link (anyone with it can join)'), invite)}
    ${secret ? linkRow(t('Admin link: keep it to yourself'), `${invite}#admin=${secret}`, t('Lets you rename the group and hide entries. Save it somewhere: it is shown only now.')) : ''}
    <div class="row"><button class="go open">${t('Open board')}</button>${typeof navigator.share === 'function' ? `<button class="sh">${t('Share invite')}</button>` : ''}</div>`);
  wireCopy();
  $in('.open').addEventListener('click', () => void showBoard(code));
  $in('.sh')?.addEventListener('click', () => void navigator.share({ text: t('Join {name} on Echo Pup: same cave for everyone today, one button, no sign-up.', { name }), url: invite }).catch(() => {}));
}

function showCreate() {
  openPanel(`<h2>${t('Make a group board')}</h2>
    <p class="sub">${t("A private board for your gym, office, class or friends: today's cave ranked within the group, plus points for the week. Anyone with the invite link can join. No sign-up.")}</p>
    <label>${t('Group name')}</label><input class="gname" maxlength="${GROUP_NAME_MAX}" placeholder="${t('e.g. Night Owls')}">
    ${nameField()}<div class="err"></div>
    <div class="row"><button class="go">${t('Create')}</button></div>`);
  const go = async () => {
    const err = $in<HTMLElement>('.err');
    const gname = cleanGroupName($in<HTMLInputElement>('.gname').value);
    if (!gname) return void (err.textContent = t(groupNameHelp));
    const name = takeName();
    if (!name) return;
    const r = await call<{ code: string; admin: string; name: string }>('POST', '/api/group', { name: gname });
    if (!r.ok) return void (err.textContent = r.data.error === 'name' ? t(groupNameHelp) : errText(r.data.error));
    keepName(name);
    write(adminKey(r.data.code), r.data.admin);
    const j = await call('POST', `/api/group/${r.data.code}/join`, { name });
    if (j.ok) setMyGroup({ code: r.data.code, name: r.data.name });
    showInvite(r.data.code, r.data.name, r.data.admin);
  };
  $in('.go').addEventListener('click', () => void go());
}

/** Open the group board (or the create form when not in a group). */
export function openGroups() {
  const g = myGroup();
  const p = pendingInvite();
  if (g) void showBoard(g.code);
  else if (p) void showBoard(p.code); // shows the Join prompt for a non-member
  else showCreate();
}

// --- Way home challenge -----------------------------------------------------------------------------------------
async function openDare(id: string) {
  const r = await call<Dare & { me?: boolean }>('GET', `/api/challenge/${encodeURIComponent(id)}`);
  if (!r.ok || !r.data.cave) return void info(t(r.status === 404 ? 'That challenge link is broken.' : 'Could not load the challenge. Try the link again.'), 6000);
  const { seed, cave, name, score } = r.data;
  if (!r.data.me) {
    setDare({ seed, cave, name, score });
    befriend(id);
    void flushFlights().then(loadWay);
  }
  if (game.phase === 'run') return;
  openPanel(`<h2>${t('Cave {n}', { n: cave })}</h2><p class="big">${t('{name} got out with {n} points. Can you?', { name: esc(name), n: fmt(score) })}</p>
    <div class="row"><button class="go">${t('Fly cave {n}', { n: cave })}</button><button class="no">${t('Not now')}</button></div>`);
  $in('.go').addEventListener('click', (e) => {
    closePanel();
    playCaveNo(cave, e as MouseEvent);
  });
  $in('.no').addEventListener('click', closePanel);
}
/** "Put your name on your bat": others see it in Way home. `then` runs once there is a name. */
const shows = (e: HTMLElement) => e.isConnected && panel.classList.contains('open');
const ASKED = 'ping.way.asked.v1';
let askedNow = false; // storage can be blocked: then once per visit
/** Way home, once per device: no name yet, about to fly the next cave after getting out (src/main.ts). Both buttons fly on. */
export function askNameOnce(then: () => void): boolean {
  if (!wayOn || getName() || askedNow || read(ASKED)) return false;
  askedNow = true;
  write(ASKED, '1');
  askName(then, true);
  return true;
}
/** `flyOn`: "Not now" goes on too, and nothing waits for the server. */
export function askName(then: () => void, flyOn = false) {
  if (getName()) return then();
  (document.activeElement as HTMLElement | null)?.blur(); // the win card's button must not take the next key
  openPanel(`<h2>${t('Pick a name')}</h2><p class="sub">${t('Without one, others see you as "{name}".', { name: t('a bat with no name') })}</p>
    <input class="pname ask" maxlength="14" autocomplete="nickname" enterkeyhint="go" aria-label="${t('Your name')}" placeholder="${t('Your name')}"><div class="err"></div><div class="row"><button class="go">${t(flyOn ? 'Save and fly on' : 'Save')}</button><button class="no">${t('Not now')}</button></div>`);
  const go = $in<HTMLButtonElement>('.go');
  const save = async () => {
    const name = takeName();
    if (!name || go.disabled) return;
    go.disabled = true;
    keepName(name);
    const sent = flushFlights()
      .then(() => wayPost('/name', { name }))
      .then(() => void loadWay());
    if (!flyOn) await sent;
    if (!shows(go)) return; // closed meanwhile
    closePanel();
    then();
  };
  $in('.go').addEventListener('click', save);
  $in('.no').addEventListener('click', () => {
    closePanel();
    if (flyOn) then();
  });
  const field = $in<HTMLInputElement>('.pname');
  field.addEventListener('keydown', (e) => {
    if (e.repeat && !field.value) e.preventDefault(); // the key that opened this is still down
    else if (e.key === 'Enter') void save();
  });
  // A keyboard: ready to type. Never on touch, where the on-screen keyboard would cover the screen.
  if (flyOn && matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(() => field.focus());
}
/** Way home, after getting out: a link that opens this cave with my best score to beat. */
export function shareCave(cave: number) {
  askName(async () => {
    const d = dare()?.cave === cave ? dare() : null;
    openPanel(`<h2>${d ? t('Send it back to {name}', { name: esc(d.name) }) : t('Challenge a friend')}</h2><p class="big">${t('Cave {n}: {s} points', { n: cave, s: fmt(caveLog(cave).score) })}</p>
      <p class="sub">${t('The link opens this cave with your score to beat. You then see each other in Way home.')}</p><div class="err"></div>
      <div class="row">${typeof navigator.share === 'function' ? `<button class="go sh" disabled>${t('Send')}</button>` : ''}<button class="cp" disabled>${t('Copy link')}</button></div>`);
    const cp = $in<HTMLButtonElement>('.cp');
    await flushFlights();
    const r = await wayPost('/link', { seed: CAVES[cave - 1].seed });
    if (!shows(cp)) return; // closed meanwhile
    if (!r.ok) return void ($in('.err').textContent = t(r.status === 404 ? 'No link for this flight. Get out of this cave once more.' : 'No connection. Try again in a moment.'));
    $in('.big').textContent = t('Cave {n}: {s} points', { n: cave, s: fmt(Number(r.data.score)) });
    const link = withLang(`${base()}/c/${r.data.id}`);
    const text = `🦇 Echo Pup\n${t('I got out of cave {n} with {s} points. Can you?', { n: cave, s: fmt(Number(r.data.score)) })}\n${link}`;
    const sh = box.querySelector<HTMLButtonElement>('.sh');
    cp.disabled = false;
    cp.addEventListener('click', async () => {
      if (!(await copy(text))) return showText(text);
      cp.textContent = t('Copied ✓');
      setTimeout(() => (cp.textContent = t('Copy link')), 1500);
    });
    if (!sh) return;
    sh.disabled = false;
    sh.addEventListener('click', () => navigator.share({ text }).catch((e) => (e as Error)?.name !== 'AbortError' && showText(text)));
  });
}

// --- Challenge target -------------------------------------------------------------------------------------------
async function loadChallenge(id: string) {
  const r = await call<Target & { open: boolean }>('GET', `/api/challenge/${encodeURIComponent(id)}`);
  if (!r.ok) {
    info(r.status === 404 ? t("That challenge link is broken. Here is today's cave.") : t("Could not load the challenge. Here is today's cave."), 6000);
    return;
  }
  const c = r.data;
  if (!c.open) {
    write(TARGET_KEY, null);
    info(t("{name}'s {day} cave has closed. Try today's.", { name: c.name, day: dayText(c.day) }), 8000);
    return;
  }
  write(TARGET_KEY, JSON.stringify({ name: c.name, score: c.score, day: c.day, lamps: linkLamps }));
  setFriend({ name: c.name, lamps: linkLamps });
}
function tickBanner() {
  if (Date.now() < bannerUntil) {
    banner.style.display = game.phase === 'run' || isOpen() ? 'none' : 'block';
    return;
  }
  const tg = readJson<Target>(TARGET_KEY);
  if (!tg || tg.day !== todayUTC()) {
    if (tg) write(TARGET_KEY, null);
    banner.style.display = 'none';
    return;
  }
  const show = game.mode === 'daily' && game.phase !== 'run' && !(season && game.escaped) && !isOpen(); // winter: after a win the card says it, and the bat needs its sky
  banner.style.display = show ? 'block' : 'none';
  if (!show) return;
  const beat = loadBest('daily', tg.day).score > tg.score;
  banner.className = beat ? 'done' : '';
  banner.textContent = beat ? t("You beat {name}'s {n} ✓", { name: tg.name, n: fmt(tg.score) }) : t("Beat {name}'s {n}", { name: tg.name, n: fmt(tg.score) });
}

/** Today's challenge target from a friend's link, for the daily death panel (null when none or another day). */
export function challengeTarget(): { name: string; score: number } | null {
  const tg = readJson<Target>(TARGET_KEY);
  return tg && tg.day === todayUTC() ? { name: tg.name, score: tg.score } : null;
}

// --- Share --------------------------------------------------------------------------------------------------------
async function shareText(): Promise<string> {
  const mode = game.mode;
  const day = todayUTC();
  const best = bestToday(mode);
  let line = t(mode === 'daily' ? "Today's cave: {n}" : 'Endless: {n}', { n: fmt(best) });
  const log = dayLog(day);
  if (mode === 'daily' && escapeRule('daily', day)) {
    const stars = '★'.repeat(log.stars) + '☆'.repeat(3 - log.stars);
    if (log.out) line = t('I got out! {stars} {n} points', { stars: crowned(log) ? `${stars}👑` : stars, n: fmt(best) });
  }
  if (!linksOn) return `🦇 Echo Pup · ${dayText(day)}\n${line}\n${t('Can you beat it?')}`;
  let link = `${base()}/`;
  if (mode === 'daily' && getName()) {
    await flushPending(); // the best run may still be waiting to be sent
    const g = myGroup();
    const [ch, gb] = await Promise.all([call<{ id: string }>('POST', '/api/challenge', {}), g ? fetchGroup(g.code) : Promise.resolve(null)]);
    if (ch.ok && ch.data.id) link = `${base()}/c/${ch.data.id}${season && lamps() ? `?tree=${lamps()}` : ''}`;
    const i = gb?.ok ? gb.data.today.findIndex((r) => r.me) : -1;
    if (gb?.ok && i >= 0) line += t(' (#{i} of {n} in {name})', { i: i + 1, n: gb.data.played, name: gb.data.name });
  }
  return `🦇 Echo Pup · ${dayText(day)}\n${line}\n${t('Beat me: {link}', { link: withLang(link) })}`;
}
function showText(text: string) {
  openPanel(`<h2>${t('Share')}</h2><p class="sub">${t('Copy this and send it to a friend:')}</p><textarea readonly rows="${text.split('\n').length + 2}">${esc(text)}</textarea>
    <div class="row"><button class="go cp">${t('Copy')}</button></div>`);
  const ta = $in<HTMLTextAreaElement>('textarea');
  ta.style.height = `${ta.scrollHeight + 4}px`; // wrapped lines (a long link) fit without scrolling
  ta.focus();
  ta.select();
  const cp = $in<HTMLButtonElement>('.cp');
  cp.addEventListener('click', async () => {
    let ok = await copy(text);
    if (!ok) {
      ta.focus();
      ta.select();
      try {
        ok = document.execCommand('copy'); // older browsers and denied clipboard permission
      } catch {
        ok = false;
      }
    }
    cp.textContent = t(ok ? 'Copied ✓' : 'Select all + copy');
    setTimeout(() => (cp.textContent = t('Copy')), 1500);
  });
}
/** Share on our own site: the poster (src/sharecard.ts) with the text and link. The share sheet opens from the panel's own
 *  button: phones allow it only right after a tap, and the link takes a moment to make. */
async function sharePoster() {
  if (game.phase === 'run') return; // the score was still being sent and the next flight has begun
  const day = todayUTC();
  const daily = game.mode === 'daily';
  const log = dayLog(day);
  const stars = daily && escapeRule('daily', day);
  const out = stars && log.out;
  const name = getName();
  const card = drawShareCard({
    head: t(out ? "I got out of today's cave!" : daily ? 'Daily cave' : 'Endless'),
    score: fmt(bestToday(game.mode)),
    stars: out ? log.stars : null,
    out,
    by: [name, dayText(day)].filter(Boolean).join(' · '),
    site: base().replace(/^https?:\/\//, ''),
  });
  const pic = card.toDataURL('image/jpeg', 0.92); // an <img>, so a long press saves it where downloads are blocked
  openPanel(`<h2>${t('Share')}</h2><p class="sub">${t('Your best today')}</p><img class="poster" alt="${t('Your score as a picture')}" src="${pic}">
    <div class="row">${typeof navigator.share === 'function' ? `<button class="go sh" disabled>${t('Send')}</button>` : ''}<button class="cp" disabled>${t('Copy link')}</button><button class="dl">${t('Save picture')}</button></div>`);
  const mine = $in('.poster');
  const cp = $in<HTMLButtonElement>('.cp');
  const sh = box.querySelector<HTMLButtonElement>('.sh');
  $in('.dl').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = pic;
    a.download = `echo-pup-${day}.jpg`;
    a.click();
  });
  const [text, blob] = await Promise.all([shareText(), new Promise<Blob | null>((r) => card.toBlob(r, 'image/jpeg', 0.92))]);
  if (!mine.isConnected) return; // closed meanwhile
  cp.disabled = false;
  cp.addEventListener('click', async () => {
    if (!(await copy(text))) return showText(text);
    cp.textContent = t('Copied ✓');
    setTimeout(() => (cp.textContent = t('Copy link')), 1500);
  });
  if (!sh) return;
  const files = blob ? [new File([blob], `echo-pup-${day}.jpg`, { type: 'image/jpeg' })] : [];
  const withPic = files.length > 0 && !!navigator.canShare?.({ files, text });
  sh.disabled = false;
  sh.addEventListener('click', async () => {
    sh.disabled = true; // one share sheet at a time
    try {
      await navigator.share(withPic ? { files, text } : { text });
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') showText(text);
    }
    sh.disabled = false;
  });
}
/** The Share button (end screen, every mode). On portals: text without our link, by share sheet, clipboard or a text box. */
export async function shareRun(btn: HTMLButtonElement) {
  if (linksOn) return sharePoster();
  const el = btn.querySelector<HTMLElement>('.lbl') ?? btn; // the label next to an icon, if there is one
  const label = el.textContent;
  el.textContent = '…';
  const text = await shareText();
  const done = (s: string) => {
    el.textContent = s;
    setTimeout(() => (el.textContent = label), 1500);
  };
  if (await copy(text)) return done(t('Copied ✓'));
  done(label ?? 'Share');
  showText(text);
}

// --- Setup ----------------------------------------------------------------------------------------------------------
export function setupGroups(g: Game, play: (e: MouseEvent) => void, playCave: (n: number, e: MouseEvent) => void) {
  game = g;
  playCaveNo = playCave;
  playDaily = play;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  panel = document.createElement('div');
  panel.id = 'gp';
  panel.setAttribute('role', 'dialog');
  panel.innerHTML = '<div class="wb"></div>';
  box = panel.firstElementChild as HTMLDivElement;
  banner = document.createElement('div');
  banner.id = 'gt';
  document.body.append(panel, banner);
  panel.addEventListener('pointerdown', (e) => e.stopPropagation());
  // "Next cave" opens the name question on touch down (askNameOnce): the end of that tap must not press or close it.
  let pressedHere = false;
  addEventListener('pointerdown', (e) => (pressedHere = panel.contains(e.target as Node)), true);
  panel.addEventListener(
    'click',
    (e) => {
      if (!e.detail || pressedHere) return; // detail 0: a key
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  panel.addEventListener('click', (e) => e.target === panel && closePanel());
  // While a panel is open, keys belong to it (typing, Enter, Escape), never to the game: keys inside the panel stop
  // at the panel; stray keys (focus on the page) are stopped before the game's window listener sees them.
  const onKey = (e: KeyboardEvent) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') closePanel();
    e.stopPropagation();
  };
  panel.addEventListener('keydown', onKey);
  addEventListener('keydown', (e) => !panel.contains(e.target as Node) && onKey(e), true);

  // Today's endless best, for Share (the stored endless best is all-time).
  const prev = game.onDeath;
  game.onDeath = (newBest) => {
    prev(newBest);
    const r = game.lastRecord;
    if (r && r.mode === 'endless') {
      const k = endlessKey(todayUTC());
      if (r.score > Number(read(k) ?? 0)) write(k, String(r.score));
    }
  };
  setInterval(tickBanner, 250);
  if (!linksOn) return;

  // Entry point on the My stats page of the leaderboard panel (made here, only where group links work).
  const slot = document.querySelector('#lb .statsbox .grp');
  if (slot) {
    const b = document.createElement('button');
    b.id = 'glb';
    const label = () => {
      const mine = myGroup();
      const p = pendingInvite();
      const text = mine ? t('{name}: group board', { name: mine.name }) : p ? t('Join {name}', { name: p.name }) : t('Make a group board');
      if (b.dataset.text !== text) {
        b.dataset.text = text;
        b.innerHTML = `${ICON.group}<span>${esc(text)}</span>`;
      }
    };
    label();
    slot.appendChild(b);
    b.addEventListener('click', () => {
      (document.querySelector('#lb .close') as HTMLButtonElement | null)?.click();
      openGroups();
    });
    setInterval(label, 1000);
  }

  if (linkGroup) {
    if (linkAdmin) write(adminKey(linkGroup), linkAdmin);
    void fetchGroup(linkGroup).then((r) => {
      if (!r.ok) return void info(r.status === 404 ? t('That group link does not work.') : errText(r.data.error), 6000);
      if (r.data.member || r.data.admin) void showBoard(linkGroup);
      else showJoin(r.data);
    });
  }
  const tg = readJson<Target>(TARGET_KEY);
  if (tg && tg.day === todayUTC()) setFriend({ name: tg.name, lamps: tg.lamps ?? 0 });
  if (linkChallenge) void (linkCave ? openDare : loadChallenge)(linkChallenge);
  if (linkGroup || linkChallenge) {
    history.replaceState(null, '', '/' + location.search);
    document.title = 'Echo Pup: fly the dark by sonar'; // the link page's title ("Kai flew 43…") would stay in the tab
  }
}
