import './move'; // first: brings saved data from the old address before anything reads it
import { setupHelp } from './help';
import { t, translatePage } from './i18n';
import { CFG } from './config';
import { audioFrame, muted, sfx, toggleMute, unlockAudio } from './audio';
import { distPS } from './cave';
import { PORTAL, adPlaying, initPortal, portalPause, portalRunEnd, portalRunStart } from './portal';
import { setupDebug } from './debug';
import { Game } from './game';
import { Renderer } from './render';
import { cleanOldDailyBests, copyResults } from './stats';
import { API, flushPending, getName, prefetchTicket, useName } from './net';
import { nameHelp } from './names';
cleanOldDailyBests();
import { setupLeaderboard } from './leaderboard';
import { telemetry, telemetryOn } from './telemetry';
import { challengeTarget, groupsOpen, setupGroups, shareRun } from './groups';
import { ICON } from './icons';
import { fadeShow, layerExit } from './ui';
import { setupDeathPanel } from './deathpanel';
import { Mode } from './stats';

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
game.onRestart = () => {
  saveName(); // retrying posts the run under the name in the field
  telemetry.onRestart();
};
void initPortal();
addEventListener('pagehide', () => telemetry.onHide());
document.addEventListener('visibilitychange', () => document.hidden && telemetry.onHide());
game.onNewBest = () => sfx.newBest();
game.onDemoPing = () => sfx.ping(null); // silent until the first tap unlocks audio

// A group link (?mode=daily) opens the Daily cave. Must run before the leaderboard fetches its first ticket.
const urlMode = new URLSearchParams(location.search).get('mode');
if (urlMode === 'daily' || urlMode === 'endless') game.setMode(urlMode);

// --- DOM buttons: mute (hidden during a run) and "Copy my results" (death screen) ---
translatePage();
const help = setupHelp();
const langBtn = document.getElementById('lang'); // null in portal builds
const muteBtn = document.getElementById('mute') as HTMLButtonElement;
const copyBtn = document.getElementById('copy') as HTMLButtonElement;
const setMuteLabel = () => {
  muteBtn.innerHTML = muted ? ICON.speakerOff : ICON.speaker;
  muteBtn.setAttribute('aria-label', t(muted ? 'Sound off (tap to turn on)' : 'Sound on (tap to mute)'));
};
// SVG icons instead of emoji (docs/polish-review-2.md item 5); the buttons get the shared icon-button look.
muteBtn.classList.add('ib');
const lbBtn = document.getElementById('lbbtn') as HTMLButtonElement;
lbBtn.innerHTML = ICON.trophy;
lbBtn.classList.add('ib');
const lbClose = document.querySelector('#lb .close') as HTMLButtonElement | null;
if (lbClose) {
  lbClose.innerHTML = ICON.close;
  lbClose.classList.add('ib');
}
const modeBar = document.getElementById('modebar') as HTMLDivElement;
const modeBox = document.getElementById('mode') as HTMLDivElement;
const modeBtns = Array.from(modeBox.querySelectorAll('button'));
const notice = document.getElementById('notice') as HTMLParagraphElement; // detached in builds without stats
if (!telemetryOn) document.querySelectorAll('.notice').forEach((p) => p.remove()); // only claim stats are sent when they are
const shareBtn = document.getElementById('share') as HTMLButtonElement;
const setModeLabel = () => modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === game.mode)));
setModeLabel();
for (const b of [modeBox, shareBtn]) b.addEventListener('pointerdown', (e) => e.stopPropagation());
function switchMode(m: Mode) {
  saveName();
  if (m === game.mode) return;
  void prefetchTicket(m).then(() => game.reseedIfIdle());
  game.setMode(m);
  setModeLabel();
}
for (const b of modeBtns)
  b.addEventListener('click', () => {
    switchMode(b.dataset.mode === 'daily' ? 'daily' : 'endless');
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
  copyBtn.textContent = t(ok ? 'Copied ✓' : 'Copy failed');
  setTimeout(() => (copyBtn.textContent = t('Copy my results')), 1500);
});

const lb = setupLeaderboard(game, renderer);
setupGroups(game); // group boards, challenge links (own site + itch only)
renderer.challenge = challengeTarget;
const challengePill = document.getElementById('gt'); // made by setupGroups
const layerExits = [layerExit(document.getElementById('lb')), layerExit(document.getElementById('gp'))]; // 120 ms exit fades
// Canvas text uses the display font: once it has loaded, redraw the cached title with it.
void document.fonts?.load('700 16px "Chakra Petch"').then(() => renderer.resize(), () => {});

// Optional name (owner 2026-12-22: more runs reach the board). Not on the title (polish review 2, item 3: no form before
// the first run): it shows after a run of 100+ while no name is saved, "Put 312 on today's board?". The same shared
// name rules as the leaderboard panel; runs already played are sent once a name is set.
const startName = document.getElementById('startname') as HTMLDivElement;
const startForm = startName.querySelector('form') as HTMLFormElement;
const startInput = startName.querySelector('input') as HTMLInputElement;
const startHint = startName.querySelector('small') as HTMLElement;
startName.querySelector('.priv')!.textContent = t('Saved with your score: this name and a random player ID.');
let askedFor = -1; // the death the field was filled for
let nameFocused = false;
startName.addEventListener('pointerdown', (e) => e.stopPropagation());
startInput.addEventListener('focus', () => (nameFocused = true));
startInput.addEventListener('blur', () => setTimeout(() => (nameFocused = false), 150));
startForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!saveName(true)) {
    startHint.textContent = t(nameHelp);
    startHint.classList.add('msg');
    return;
  }
  startInput.blur();
  nameFocused = false;
});
/** Take the name in the field and post the waiting run. An unusable name is refused (strict) or the last one kept. */
function saveName(strict = false): boolean {
  if (!lb.asking()) return true;
  const typed = startInput.value.trim();
  const ok = !!typed && !!useName(typed);
  if (strict && !ok) return false;
  if (!getName()) return true; // no name yet: the run stays on the device until there is one
  void lb.commit().then(() => flushPending());
  return true;
}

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
  if (deathPanel.ownsKey(e)) return; // a focused death-panel button takes its own Space / Enter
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

// Death panel 2.0 (HTML, src/deathpanel.ts): Play again, Share, Leaderboard and the mode switch. Retrying from it takes
// the same path as a tap; a tap anywhere outside the card and Space / Enter still retry.
const deathPanel = setupDeathPanel(game, renderer, {
  retry: (type) => act(type),
  share: (b) => {
    saveName();
    void lb.commit().then(() => shareRun(b));
  }, // src/groups.ts: best of today, challenge link
  board: () => {
    saveName();
    void lb.commit().then(() => lbBtn.click());
  },
  boardOn: () => API !== null,
  setMode: switchMode,
  covered: () => lb.isOpen() || groupsOpen(),
});

/** First-run ceiling hint: is the bat rising and, left alone, about to hit a ceiling it has seen within `lead` s?
 *  Read-only, the same steps as Game.floorWithin. Visual only (polish review 2, item 10): no slow-down near the
 *  ceiling, that is an open owner decision. */
function ceilingWithin(lead: number): boolean {
  if (game.vy >= 0) return false;
  const r = CFG.hitR - CFG.wallInset;
  const dt = 1 / 120;
  let x = game.px;
  let y = game.py;
  let vy = game.vy;
  const ceil = game.cave.segs.filter((s) => s.kind === 'ceiling' && s.revealedAt >= 0 && s.maxX >= x - r && s.minX <= x + game.speed * lead + 40);
  for (let t = 0; t < lead && vy < 0; t += dt) {
    x += game.speed * dt;
    vy = Math.min(vy + CFG.gravity * dt, CFG.maxFall);
    y += vy * dt;
    for (const s of ceil) if (s.minX <= x + r && s.maxX >= x - r && distPS(x, y, s) < r) return true;
  }
  return false;
}
const bottomBar = document.getElementById('bottom') as HTMLDivElement;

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
  if (game.phase !== 'run') renderer.ceilHintAt = -1;
  else if (game.firstRunOfSession && !game.paused && !rescue && !(game.time - renderer.ceilHintAt < 1.5) && ceilingWithin(0.35))
    renderer.ceilHintAt = game.time;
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

  deathPanel.tick();
  for (const f of layerExits) f();
  debug.tick();
  // Runs are sent automatically when telemetry is on; the copy button stays for ?debug and builds without it.
  const showCopy = ((!telemetryOn && !PORTAL) || debugAllowed) && game.phase === 'dead' && game.time - game.deadAt >= 0.8;
  fadeShow(copyBtn, showCopy);
  // Bottom row: only on the ready screen (the death panel has its own buttons); it fades out as a run starts.
  fadeShow(modeBar, game.phase === 'ready' && !game.paused && !lb.isOpen(), 'flex');
  // Name ask, inside the death panel: only after a run worth ranking, while no name is saved.
  const runScore = Math.floor(game.score);
  const askName = game.phase === 'dead' && lb.asking();
  if (askName && askedFor !== game.deadAt) {
    askedFor = game.deadAt;
    startInput.value = getName();
    startHint.textContent = t(game.mode === 'daily' ? "Put {n} on today's board?" : 'Put {n} on the board?', { n: runScore });
    startHint.classList.remove('msg');
  }
  startName.style.display = askName ? 'flex' : 'none';
  muteBtn.style.display = game.phase === 'run' && !game.paused ? 'none' : 'inline-flex'; // muting is allowed while paused
  const titleBtns = game.phase === 'ready' && !lb.isOpen() && !groupsOpen() ? 'inline-flex' : 'none';
  help.btn.style.display = titleBtns;
  if (langBtn) langBtn.style.display = titleBtns;
  fadeShow(notice, game.phase === 'ready' && game.firstRunOfSession && !game.paused && !lb.isOpen());
  lb.tick();
  renderer.bottomTop = game.phase === 'ready' ? bottomBar.getBoundingClientRect().top : 0;
}
requestAnimationFrame(frame);
