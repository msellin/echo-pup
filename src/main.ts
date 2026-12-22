import { CFG } from './config';
import { muted, sfx, toggleMute, unlockAudio } from './audio';
import { PORTAL, adPlaying, initPortal, portalRunEnd, portalRunStart } from './portal';
import { setupDebug } from './debug';
import { Game } from './game';
import { Renderer } from './render';
import { cleanOldDailyBests, copyResults } from './stats';
import { prefetchTicket } from './net';
cleanOldDailyBests();
import { setupLeaderboard } from './leaderboard';
import { telemetry, telemetryOn } from './telemetry';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const game = new Game();
const renderer = new Renderer(canvas);
const debug = setupDebug(game);
(window as unknown as { __ping: Game }).__ping = game; // for console debugging
const debugAllowed = new URLSearchParams(location.search).has('debug');
if (debugAllowed) debug.toggle();

game.onPing = (nearest) => sfx.ping(nearest);
game.onMultUp = (m) => sfx.multUp(m);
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
renderer.statsNotice = telemetryOn;
game.onNewBest = () => sfx.newBest();
game.onDemoPing = () => sfx.ping(null); // silent until the first tap unlocks audio

// --- DOM buttons: mute (always) and "Copy my results" (death screen) ---
const muteBtn = document.getElementById('mute') as HTMLButtonElement;
const copyBtn = document.getElementById('copy') as HTMLButtonElement;
const setMuteLabel = () => (muteBtn.textContent = muted ? '🔇' : '🔊');
const modeBar = document.getElementById('modebar') as HTMLDivElement;
const modeBtn = document.getElementById('mode') as HTMLButtonElement;
const shareBtn = document.getElementById('share') as HTMLButtonElement;
const setModeLabel = () => (modeBtn.textContent = game.mode === 'daily' ? 'Play endless' : 'Play daily cave');
setModeLabel();
for (const b of [modeBtn, shareBtn]) b.addEventListener('pointerdown', (e) => e.stopPropagation());
modeBtn.addEventListener('click', () => {
  const m = game.mode === 'daily' ? 'endless' : 'daily';
  void prefetchTicket(m).then(() => game.reseedIfIdle());
  game.setMode(m);
  setModeLabel();
});
shareBtn.addEventListener('click', async () => {
  const text = `Echo Pup daily cave ${game.day}: ${Math.floor(game.score)} · longest silence ${game.longestSilence.toFixed(1)}s`;
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    ok = false;
  }
  shareBtn.textContent = ok ? 'Copied ✓' : 'Copy failed';
  setTimeout(() => (shareBtn.textContent = 'Share'), 1500);
});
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

// --- Input: pointerdown covers mouse, touch and pen without double-firing ---
function act(type: string) {
  if (adPlaying()) return; // portal ad on screen
  unlockAudio();
  game.inputType = type;
  game.input();
  if (game.phase === 'run') portalRunStart();
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  act(e.pointerType || 'pointer');
});
window.addEventListener('keydown', (e) => {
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
  if (game.phase === 'run') game.paused = true;
};
document.addEventListener('visibilitychange', () => document.hidden && pause());
window.addEventListener('blur', pause);

// --- Fixed-step loop: identical physics at 60 and 120 Hz ---
const STEP = 1 / 120;
let acc = 0;
let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame); // first, so one drawing error can never stop the loop
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    game.update(STEP);
    acc -= STEP;
  }
  renderer.draw(game, acc / STEP);
  debug.tick();
  // Runs are sent automatically when telemetry is on; the copy button stays for ?debug and builds without it.
  const showCopy = ((!telemetryOn && !PORTAL) || debugAllowed) && game.phase === 'dead' && game.time - game.deadAt >= 0.8;
  copyBtn.style.display = showCopy ? 'block' : 'none';
  const between = game.phase === 'ready' || (game.phase === 'dead' && game.time - game.deadAt >= 0.8);
  modeBar.style.display = between && !game.paused && !lb.isOpen() ? 'flex' : 'none';
  shareBtn.style.display = game.phase === 'dead' && game.mode === 'daily' ? 'block' : 'none';
  lb.tick();
}
requestAnimationFrame(frame);
