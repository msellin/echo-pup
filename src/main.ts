import { CFG } from './config';
import { audioFrame, muted, sfx, toggleMute, unlockAudio } from './audio';
import { PORTAL, adPlaying, initPortal, portalPause, portalRunEnd, portalRunStart } from './portal';
import { setupDebug } from './debug';
import { Game } from './game';
import { Renderer } from './render';
import { cleanOldDailyBests, copyResults } from './stats';
import { API, flushPending, getName, prefetchTicket, setName } from './net';
import { nameHelp } from './names';
cleanOldDailyBests();
import { setupLeaderboard } from './leaderboard';
import { telemetry, telemetryOn } from './telemetry';
import { challengeTarget, groupsOpen, setupGroups, shareRun } from './groups';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const game = new Game();
const renderer = new Renderer(canvas);
const debug = setupDebug(game);
(window as unknown as { __ping: Game }).__ping = game; // for console debugging
const debugAllowed = new URLSearchParams(location.search).has('debug');
if (debugAllowed) debug.toggle();

game.onPing = (nearest) => sfx.ping(nearest);
game.onMultUp = (m) => sfx.multUp(m);
game.onMultDown = () => sfx.multDown();
game.onDeath = () => {
  sfx.death();
  lb.onDeath();
  telemetry.onDeath();
  portalRunEnd();
};
game.onRestart = () => telemetry.onRestart();
void initPortal();
addEventListener('pagehide', () => telemetry.onHide());
document.addEventListener('visibilitychange', () => document.hidden && telemetry.onHide());
game.onNewBest = () => sfx.newBest();
game.onDemoPing = () => sfx.ping(null); // silent until the first tap unlocks audio

// A group link (?mode=daily) opens the Daily cave. Must run before the leaderboard fetches its first ticket.
const urlMode = new URLSearchParams(location.search).get('mode');
if (urlMode === 'daily' || urlMode === 'endless') game.setMode(urlMode);

// --- DOM buttons: mute (hidden during a run) and "Copy my results" (death screen) ---
const muteBtn = document.getElementById('mute') as HTMLButtonElement;
const copyBtn = document.getElementById('copy') as HTMLButtonElement;
const setMuteLabel = () => (muteBtn.textContent = muted ? '🔇' : '🔊');
const modeBar = document.getElementById('modebar') as HTMLDivElement;
const modeBox = document.getElementById('mode') as HTMLDivElement;
const modeBtns = Array.from(modeBox.querySelectorAll('button'));
const notice = document.getElementById('notice') as HTMLParagraphElement; // detached in builds without stats
if (!telemetryOn) document.querySelectorAll('.notice').forEach((p) => p.remove()); // only claim stats are sent when they are
const shareBtn = document.getElementById('share') as HTMLButtonElement;
const setModeLabel = () => modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === game.mode)));
setModeLabel();
for (const b of [modeBox, shareBtn]) b.addEventListener('pointerdown', (e) => e.stopPropagation());
for (const b of modeBtns)
  b.addEventListener('click', () => {
    const m = b.dataset.mode === 'daily' ? 'daily' : 'endless';
    if (m === game.mode) return;
    void prefetchTicket(m).then(() => game.reseedIfIdle());
    game.setMode(m);
    setModeLabel();
  });
shareBtn.addEventListener('click', () => void shareRun(shareBtn)); // src/groups.ts: best of today, challenge link
setMuteLabel();
for (const b of [muteBtn, copyBtn]) b.addEventListener('pointerdown', (e) => e.stopPropagation());
muteBtn.addEventListener('click', () => {
  unlockAudio();
  toggleMute();
  setMuteLabel();
});
copyBtn.addEventListener('click', async () => {
  const ok = await copyResults();
  copyBtn.textContent = ok ? 'Copied ✓' : 'Copy failed';
  setTimeout(() => (copyBtn.textContent = 'Copy my results'), 1500);
});

const lb = setupLeaderboard(game, renderer);
setupGroups(game); // group boards, challenge links (own site + itch only)
renderer.challenge = challengeTarget;
const challengePill = document.getElementById('gt'); // made by setupGroups

// Optional name on the start screen (owner 2026-12-22: more runs reach the board). Shown only while no name is saved;
// the same shared name rules as the leaderboard panel; runs already played are sent once a name is set.
const startName = document.getElementById('startname') as HTMLDivElement;
const startForm = startName.querySelector('form') as HTMLFormElement;
const startInput = startName.querySelector('input') as HTMLInputElement;
const startHint = startName.querySelector('small') as HTMLElement;
let nameFocused = false;
startName.addEventListener('pointerdown', (e) => e.stopPropagation());
startInput.addEventListener('focus', () => (nameFocused = true));
startInput.addEventListener('blur', () => setTimeout(() => (nameFocused = false), 150));
startForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const saved = setName(startInput.value);
  if (!saved) {
    startHint.textContent = nameHelp;
    startHint.classList.add('msg');
    return;
  }
  startHint.textContent = `Saved as ${saved}.`;
  startHint.classList.add('msg');
  startInput.blur();
  nameFocused = false;
  void flushPending();
});

// --- Input: pointerdown covers mouse, touch and pen without double-firing ---
// Resume after a pause: a tap starts a 3-2-1 (display only); the game stays paused, so physics and replays don't change.
const RESUME_MS = 1200;
let resumeAt = 0;
function act(type: string) {
  if (adPlaying()) return; // portal ad on screen
  unlockAudio();
  if (game.paused && game.phase === 'run') {
    if (!resumeAt) resumeAt = performance.now() + RESUME_MS;
    return;
  }
  game.inputType = type;
  game.input();
  if (game.phase === 'run') portalRunStart();
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  act(e.pointerType || 'pointer');
});
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return; // typing a name: Space is a letter, not a ping
  if (lb.isOpen()) {
    if (e.code === 'Escape') lb.close();
    return;
  }
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') {
    e.preventDefault();
    if (!e.repeat) act('keyboard');
  } else if (debugAllowed && (e.code === 'KeyD' || e.code === 'Backquote')) {
    debug.toggle();
  } else if (e.code === 'KeyM') {
    toggleMute();
    setMuteLabel();
  }
});
// iOS treats only the end of a touch as a user activation, so unlock audio there too.
canvas.addEventListener('pointerup', () => unlockAudio());
canvas.addEventListener('touchend', () => unlockAudio());
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Pause when the tab is hidden; the next tap only unpauses.
const pause = () => {
  if (game.phase === 'run') {
    game.paused = true;
    resumeAt = 0;
    portalPause();
  }
};
document.addEventListener('visibilitychange', () => document.hidden && pause());
window.addEventListener('blur', pause);

// --- Fixed-step loop: identical physics at 60 and 120 Hz ---
const STEP = 1 / 120;
let rescue = false;
let rescueUsed = false;
let acc = 0;
let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame); // first, so one drawing error can never stop the loop
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  // First-run rescue (docs/sim-opening-rescue.md): a brand-new player's first run, before their second tap, slows the
  // clock to 30% when the bat is 0.5 s from the floor, until they tap. Only the clock: each physics tick is unchanged,
  // so replays and the server check stay valid (a slower run only takes longer in real time).
  if (rescue) {
    if (game.phase !== 'run' || game.pings >= 2) rescue = false;
  } else if (game.phase === 'run' && !game.paused && game.firstRunOfSession && game.best.score === 0 && game.pings < 2 && !rescueUsed && game.floorWithin(0.5)) {
    rescue = true;
    rescueUsed = true;
  }
  if (game.phase !== 'run') rescueUsed = false;
  renderer.rescue = rescue;
  acc += rescue ? dt * 0.3 : dt;
  if (resumeAt && now >= resumeAt) {
    resumeAt = 0;
    game.input(); // unpauses (and logs the unpause tick for the replay)
    portalRunStart();
  }
  renderer.resumeIn = resumeAt ? (resumeAt - now) / 1000 : 0;
  renderer.titleTop = challengePill && challengePill.style.display === 'block' ? challengePill.getBoundingClientRect().bottom : 0;
  while (acc >= STEP) {
    game.update(STEP);
    acc -= STEP;
  }
  renderer.draw(game, acc / STEP);
  audioFrame(game);
  debug.tick();
  // Runs are sent automatically when telemetry is on; the copy button stays for ?debug and builds without it.
  const showCopy = ((!telemetryOn && !PORTAL) || debugAllowed) && game.phase === 'dead' && game.time - game.deadAt >= 0.8;
  copyBtn.style.display = showCopy ? 'block' : 'none';
  const between = game.phase === 'ready' || (game.phase === 'dead' && game.time - game.deadAt >= 0.8);
  startName.style.display = API !== null && game.phase === 'ready' && !game.paused && !lb.isOpen() && !groupsOpen() && (!getName() || nameFocused) ? 'flex' : 'none';
  modeBar.style.display = between && !game.paused && !lb.isOpen() ? 'flex' : 'none';
  shareBtn.style.display = game.phase === 'dead' ? 'block' : 'none';
  muteBtn.style.display = game.phase === 'run' && !game.paused ? 'none' : 'block'; // muting is allowed while paused
  notice.style.display = game.phase === 'ready' && game.firstRunOfSession && !game.paused && !lb.isOpen() ? 'block' : 'none';
  lb.tick();
}
requestAnimationFrame(frame);
