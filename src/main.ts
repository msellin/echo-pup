import { setupUpdate } from './update';
import './move'; // first: brings saved data from the old address before anything reads it
import './roundrect';
import { setupHelp } from './help';
import { t, translatePage } from './i18n';
import { CFG } from './config';
import { audioFrame, muted, sfx, toggleMute, unlockAudio } from './audio';
import { distPS } from './cave';
import { PORTAL, adPlaying, initPortal, portalPause, portalRunEnd, portalRunStart } from './portal';
import { setupDebug } from './debug';
import { Game } from './game';
import { Renderer } from './render';
import { addToRecords, cleanOldDailyBests, copyResults, loadMode } from './stats';
import { metres } from './places';
import { homeState, setupInstall } from './install';
import { prefetchTicket } from './net';
cleanOldDailyBests();
import { setupLeaderboard } from './leaderboard';
import { telemetry, telemetryOn, visit } from './telemetry';
import { frameTook, watchErrors } from './health';
import { API } from './net';
import { addToDay } from './days';
import { addCaveRun, currentCave, nextCave, opened, starTotal, started } from './wayhome';
import { flushFlights, friendWaits, loadWay, newsLine, sendFlight, toBeat } from './way';
import { setupCaveList } from './wayhomeview';
import { CAVES } from './wayhome-caves';
import { CROWN, escapeRule } from './escape';
import { askName, askNameOnce, challengeTarget, groupsOpen, setupGroups, shareCave, shareRun } from './groups';
import { ICON } from './icons';
import { fadeShow, layerExit } from './ui';
import { setupDeathPanel } from './deathpanel';
import { setupStart } from './start';
import { Mode } from './stats';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const game = new Game();
const renderer = new Renderer(canvas);
const debug = setupDebug(game);
const debugAllowed = new URLSearchParams(location.search).has('debug');
// For console debugging and our own tools; not on the public page, where a script could play through it.
if (debugAllowed || location.hostname === 'localhost') (window as unknown as { __ping: Game }).__ping = game;
if (debugAllowed) debug.toggle();

game.onPing = (nearest) => sfx.ping(nearest);
game.onMultUp = (m) => sfx.multUp(m);
game.onMultDown = () => sfx.multDown();
game.onBump = () => sfx.bump();
game.home = homeState();
let handTaps = 0; // taps in this run that came from a real finger, mouse or key
game.onDeath = () => {
  if (game.lastRecord && game.taps.length - handTaps > 2) game.lastRecord.auto = true; // a script: listed, not ranked
  if (!game.escaped) sfx.death(); // getting out is no crash
  const score = Math.floor(game.score);
  if (game.mode === 'home') {
    const guest = !opened(game.caveNo); // through a friend's challenge link
    addCaveRun(game.caveNo, { m: metres(game.px), score, escaped: game.escaped }, guest);
    const run = game.homeRecord;
    if (run && game.taps.length - handTaps > 2) run.auto = true;
    deathPanel.others(run ? sendFlight(run, guest) : null);
    game.queued = game.escaped ? nextCave(game.caveNo) : 0; // any tap after a win flies the next cave
  } else if (escapeRule(game.mode, game.day)) {
    addToDay(game.day, { m: metres(game.px), stars: game.stars, score, out: game.escaped, quiet: game.escaped && score >= CROWN });
  }
  // Way home has its own stars and scores; here only the distance and the day count.
  addToRecords(metres(game.px), game.longestSilence, game.maxMult, game.mode === 'home' ? 0 : score, game.mode);
  lb.onDeath();
  telemetry.onDeath();
  portalRunEnd();
};
game.onGate = (n) => n <= game.marks.length && sfx.star(n); // the way out has its own sound
game.onDaylight = () => sfx.daylight();
game.onEscaped = () => sfx.escaped();
game.onRestart = () => {
  lb.discard(); // no Save, no post: a retry never puts a run on the board (owner 2026-12-22)
  telemetry.onRestart();
};
void initPortal();
visit.open();
if (telemetryOn) watchErrors(API!);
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
const install = setupInstall();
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
lbBtn.insertAdjacentHTML('afterbegin', ICON.trophy);
const lbClose = document.querySelector('#lb .close') as HTMLButtonElement | null;
if (lbClose) {
  lbClose.innerHTML = ICON.close;
  lbClose.classList.add('ib');
}
const modeBar = document.getElementById('modebar') as HTMLDivElement;
const notice = document.getElementById('notice') as HTMLParagraphElement; // detached in builds without stats
if (!telemetryOn) document.querySelectorAll('.notice').forEach((p) => p.remove()); // only claim stats are sent when they are
const shareBtn = document.getElementById('share') as HTMLButtonElement;
modeBar.addEventListener('pointerdown', (e) => e.stopPropagation()); // its margin too: a near miss must not start a run
function switchMode(m: Mode) {
  lb.discard();
  if (m === game.mode) return;
  void prefetchTicket(m).then(() => game.reseedIfIdle());
  game.setMode(m);
}
/** End screen → start screen, to choose the other cave (src/start.ts). */
const homeBtn = document.getElementById('home') as HTMLButtonElement;
homeBtn.insertAdjacentHTML('afterbegin', ICON.home);
const ended = () => game.phase === 'dead' && game.canRestart() && !groupsOpen() && !deathPanel.asking();
const atEnd = () => ended() && !lb.isOpen();
const boardHome = document.querySelector('#lb .tohome') as HTMLButtonElement; // the leaderboard, opened from the end screen
boardHome.insertAdjacentHTML('afterbegin', ICON.home);
boardHome.addEventListener('click', goHome);
function goHome() {
  if (!ended()) return;
  if (lb.isOpen()) lb.close();
  homeBtn.blur();
  lb.discard();
  void prefetchTicket(game.mode).then(() => game.reseedIfIdle());
  game.setMode(game.mode === 'home' ? loadMode() : game.mode);
  game.firstRunOfSession = false;
  checkUpdate();
}
const checkUpdate = setupUpdate(() => game.phase === 'ready' && !lb.isOpen() && !groupsOpen());
homeBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
homeBtn.addEventListener('click', goHome);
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

/** A "Play" button elsewhere (leaderboard, group board): the same start as the buttons on the start screen. */
const playCave = (m: Mode, e: MouseEvent) =>
  start.play(m, (e as PointerEvent).pointerType || (e.detail === 0 ? 'keyboard' : 'mouse'), e.isTrusted);
const lb = setupLeaderboard(game, renderer, { play: playCave, install });
setupGroups(game, (e) => playCave('daily', e), (n, e) => start.playCave(n, (e as PointerEvent).pointerType || (e.detail === 0 ? 'keyboard' : 'mouse'), e.isTrusted)); // group boards, challenge links (own site + itch only)
renderer.challenge = challengeTarget;
renderer.toBeat = toBeat;
const challengePill = document.getElementById('gt'); // made by setupGroups
const layerExits = [layerExit(document.getElementById('lb')), layerExit(document.getElementById('gp'))]; // 120 ms exit fades
// Canvas text uses the display font: once it has loaded, redraw the cached title with it.
void document.fonts?.load('700 16px "Chakra Petch"').then(() => renderer.resize(), () => {});

// --- Input: pointerdown covers mouse, touch and pen without double-firing ---
// Resume after a pause: a tap starts a 3-2-1 (display only); the game stays paused, so physics and replays don't change.
const RESUME_MS = 1200;
let resumeAt = 0;
function act(type: string, trusted: boolean, button = false) {
  if (adPlaying()) return; // portal ad on screen
  unlockAudio();
  if (game.paused && game.phase === 'run') {
    if (!resumeAt) resumeAt = performance.now() + RESUME_MS;
    return;
  }
  if (deathPanel.blocks(type, button)) return; // Submit or Don't submit first; a win waits for its button
  // "Next cave" after a win, still without a name: asked once, between the two caves (src/groups.ts).
  if (game.phase === 'dead' && game.mode === 'home' && game.escaped && game.queued && game.queued !== game.caveNo && askNameOnce(() => act(type, trusted, true))) return;
  const before = game.phase === 'run' ? game.taps.length : (handTaps = 0);
  game.inputType = trusted ? type : 'script';
  game.input();
  if (trusted && game.phase === 'run' && game.taps.length > before) handTaps++;
  if (game.phase === 'run') {
    visit.run();
    portalRunStart();
  }
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  // The start screen: only the two buttons start a run (docs/start-screen-plan.md).
  if (game.phase === 'ready' && !game.paused) {
    unlockAudio();
    start.nudge();
    return;
  }
  act(e.pointerType || 'pointer', e.isTrusted);
});
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return; // typing a name: Space is a letter, not a ping
  if (deathPanel.ownsKey(e)) return; // a focused death-panel button takes its own Space / Enter
  if (lb.isOpen()) {
    if (e.code === 'Escape') lb.close();
    return;
  }
  const playKey = e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter';
  if (e.code === 'Escape' && !groupsOpen()) return goHome();
  if (playKey && game.phase === 'ready' && !game.paused) {
    // A focused button (a cave, Mute, Language…) takes its own Space / Enter; with nothing focused the default cave starts.
    if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return;
    e.preventDefault();
    if (!e.repeat) start.play(start.defaultMode(), 'keyboard', e.isTrusted);
  } else if (playKey) {
    e.preventDefault();
    if (!e.repeat && e.code === 'Enter') deathPanel.enter();
    if (!e.repeat) act('keyboard', e.isTrusted);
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
const deathPanel = setupDeathPanel(game, renderer, lb, {
  retry: (type, trusted) => act(type, trusted, true),
  share: (b) => void (game.mode === 'home' ? shareCave(game.caveNo) : lb.settled().then(() => shareRun(b))), // src/groups.ts: best of today, challenge link
  board: () => void lb.settled().then(() => lbBtn.click()),
  setMode: switchMode,
  list: () => caveList.open(),
  covered: () => lb.isOpen() || groupsOpen() || caveList.isOpen(),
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
// Start screen: the two cave buttons (src/start.ts). Their taps go through act() like any tap.
const start = setupStart(game, {
  act,
  reset: (m) => {
    lb.discard();
    game.setMode(m);
  },
  blocked: adPlaying,
  shown: () => lb.askToday(),
  daily: () => lb.dailyLine(),
  home: () =>
    newsLine() ||
    (CAVES.length && started()
      ? t('Cave {n} of {all} · {s} of {t} stars', { n: currentCave(), all: CAVES.length, s: starTotal(), t: CAVES.length * 3 })
      : t('Short caves, easy at first')),
  list: () => caveList.open(),
});
const caveList = setupCaveList((n, e) => start.playCave(n, (e as PointerEvent).pointerType || (e.detail === 0 ? 'keyboard' : 'mouse'), e.isTrusted), askName);

// Way home: flights the server has not got yet, then who is where.
if (started() || friendWaits()) void flushFlights().then(loadWay);
document.addEventListener('visibilitychange', () => !document.hidden && started() && void loadWay());

// --- Fixed-step loop: identical physics at 60 and 120 Hz ---
const STEP = 1 / 120;
let rescue = false;
let rescueUsed = false;
let acc = 0;
let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame); // first, so one drawing error can never stop the loop
  if (game.phase === 'run' && !game.paused) frameTook(now - last);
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
  const onStart = game.phase === 'ready' && !game.paused && !lb.isOpen() && !groupsOpen() && !caveList.isOpen();
  start.tick(onStart);
  install.start(onStart);
  fadeShow(modeBar, game.phase === 'ready' && !game.paused && !lb.isOpen(), 'flex');
  muteBtn.style.display = game.phase === 'run' && !game.paused ? 'none' : 'inline-flex'; // muting is allowed while paused
  const titleBtns = game.phase === 'ready' && !lb.isOpen() && !groupsOpen() ? 'inline-flex' : 'none';
  help.btn.style.display = titleBtns;
  boardHome.hidden = !ended();
  homeBtn.style.display = atEnd() ? 'inline-flex' : 'none';
  if (langBtn) langBtn.style.display = titleBtns;
  fadeShow(notice, game.phase === 'ready' && game.firstRunOfSession && !game.paused && !lb.isOpen() && !install.startShown());
  lb.tick();
  renderer.bottomTop = game.phase === 'ready' ? bottomBar.getBoundingClientRect().top : 0;
}
requestAnimationFrame(frame);
