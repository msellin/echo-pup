// After a run: two screens in one card (owner + UX review 2026-12-22, docs/death-flow.md).
//   1 Submit: the score, the name, "Submit score as <name>" or "Don't submit". Opens by itself from ASK_FROM points.
//   2 Result: whether the score was submitted, then Play again, Leaderboard, Share and the other mode.
// The canvas only decides where the card goes (Renderer.drawDeathPanel keeps it off the fatal rock and the bat).
// Display only: retry goes through the same Game.input() path as a tap.
import { t as tr } from './i18n';
import { CFG, clamp } from './config';
import { Game } from './game';
import { Mode } from './stats';
import { Renderer } from './render';
import { ICON } from './icons';
import { cleanName, nameHelp } from './names';
import { flushPending, getName, useName } from './net';
import { nextGoal } from './places';
import { dayLog, weekDays } from './days';
import { CROWN, crowned, GATE_M, STAR_SCORE, gatesFor } from './escape';
import { allHome, canSkip, caveLog, currentCave, homeTargets, opened, skipCave } from './wayhome';
import { dareIn, rivalLine, shortName, wayOn, type Reply } from './way';
import { CAVES } from './wayhome-caves';
import { ESCAPE } from './config';
import { drawTree, friend, lamps, lampsTomorrow, newLamps, season, treeLines } from './season';
import { metres } from './places';
import { todayUTC } from './stats';
import { ASK_FROM, type setupLeaderboard } from './leaderboard';

const ARM_S = 0.6; // after the death lock, the submit screen's buttons wait this long: late taps must not press them
const CALM_MS = 300; // ...and this long after the last tap

export interface DeathPanelHooks {
  retry: (inputType: string, trusted: boolean) => void;
  share: (btn: HTMLButtonElement) => void;
  board: () => void;
  setMode: (m: Mode) => void;
  /** The list of Way home caves. */
  list: () => void;
  /** Another overlay (leaderboard, group panel) is open on top: the panel stays, but keys belong to that overlay. */
  covered: () => boolean;
}

export function setupDeathPanel(game: Game, renderer: Renderer, lb: ReturnType<typeof setupLeaderboard>, hooks: DeathPanelHooks) {
  const root = document.getElementById('dp') as HTMLDivElement;
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const card = $<HTMLDivElement>('.card');
  const bestChip = $('.newbest');
  const statusEl = $('.status');
  const statusHead = $('.status b');
  const statusSub = $('.status span');
  const statusNote = $('.status em');
  const tomorrow = $('.tomorrow');
  const statusIcon = $('.status i');
  const late = $<HTMLButtonElement>('.late');
  const scoreEl = $('.score');
  const modeEl = $('.where');
  const cause = $('.cause');
  const label = $('label');
  const ctxEl = $('.ctx');
  const rivalEl = $('.rival'); // Way home: the others, one line
  const form = $<HTMLFormElement>('form');
  const input = $<HTMLInputElement>('input');
  const clear = $<HTMLButtonElement>('.clear');
  const send = $<HTMLButtonElement>('.send');
  const no = $<HTMLButtonElement>('.decline');
  const again = $<HTMLButtonElement>('.again');
  const shareBtn = $<HTMLButtonElement>('.share');
  const boardBtn = $<HTMLButtonElement>('.board');
  const other = $<HTMLButtonElement>('.other');
  const otherText = $('.other b');
  // A cave with a way out (docs/three-modes-plan.md, section 1): stars instead of the cause, one line, two small buttons.
  const save = $<HTMLButtonElement>('.save');
  const againText = $('.again .lbl');
  const starsEl = $('.stars');
  const wonEl = $('.wonhead');
  const weekEl = $('.week');
  const treeEl = $('.xtree');
  const treeCv = $<HTMLCanvasElement>('.xtree canvas');
  const treeText = $('.xtree p');
  const shareText = $('.share .lbl');
  const row2 = $('.row2');
  const row3 = $('.row3');
  const topEl = $('.top');
  // Way home: "Get more stars", the list of caves and the quiet skip.
  const redo = $<HTMLButtonElement>('.redo');
  const listBtn = $<HTMLButtonElement>('.list');
  const skipBtn = $<HTMLButtonElement>('.skip');
  let fin = false;
  let won = false;
  clear.innerHTML = ICON.close;
  again.insertAdjacentHTML('afterbegin', ICON.replay);
  shareBtn.insertAdjacentHTML('afterbegin', ICON.share);
  boardBtn.insertAdjacentHTML('afterbegin', ICON.trophy);

  const submitting = () => lb.screen() === 'submit' && lb.canSubmit();
  // Late taps: a press counts only if the screen has been up for a moment and the tapping has stopped.
  let lastPress = -1e9;
  let pressOk = false;
  const settledIn = () => game.time - game.deadAt >= game.endLockS() + ARM_S;
  addEventListener(
    'pointerdown',
    () => {
      const now = performance.now();
      // Quick tapping holds the buttons back, but never for more than two seconds.
      pressOk = settledIn() && (now - lastPress > CALM_MS || game.time - game.deadAt >= game.endLockS() + 2);
      lastPress = now;
    },
    true,
  );
  const allowed = (e: MouseEvent) => (e.detail === 0 ? settledIn() : pressOk);

  const click = (b: HTMLButtonElement, act: (type: string, trusted: boolean) => void) =>
    b.addEventListener('click', (e) => allowed(e) && act(e.detail === 0 ? 'keyboard' : 'pointer', e.isTrusted));
  click(redo, (type, trusted) => {
    game.queued = opened(game.caveNo) ? 0 : currentCave(); // the same cave; after a friend's one, the own way
    hooks.retry(type, trusted);
  });
  click(listBtn, () => hooks.list());
  click(skipBtn, (type, trusted) => {
    if (opened(game.caveNo)) {
      skipCave(game.caveNo);
      game.queued = game.caveNo + 1;
    } else game.queued = currentCave(); // a friend's cave that was too hard: the first ones, the challenge stays
    hooks.retry(type, trusted);
  });

  // The layer itself lets taps through (pointer-events: none), so a tap outside the card hits the canvas.
  card.addEventListener('pointerdown', (e) => e.stopPropagation());
  // Play again: on pointerdown, like a canvas tap (no click delay); keyboard activation comes as a click with detail 0.
  let sends = false; // the big button sends the challenge back
  again.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (sends) return;
    if ((won || unsavedBest()) && !pressOk) return; // still tapping from the flight
    hooks.retry(e.pointerType || 'pointer', e.isTrusted);
  });
  again.addEventListener('click', (e) => (sends ? allowed(e) && hooks.share(again) : e.detail === 0 && hooks.retry('keyboard', e.isTrusted)));
  shareBtn.addEventListener('click', () => hooks.share(shareBtn));
  boardBtn.addEventListener('click', () => hooks.board());
  other.addEventListener('click', (e) => (!fin || allowed(e)) && hooks.setMode(game.mode === 'daily' ? 'endless' : 'daily'));
  no.addEventListener('click', (e) => {
    if (!allowed(e)) return;
    input.blur();
    lb.decline();
  });
  late.addEventListener('click', () => lb.reopen());
  statusEl.addEventListener('click', () => fin && lb.status().kind === 'sent' && hooks.board());
  save.addEventListener('click', (e) => allowed(e) && lb.reopen());

  /** A new best of a cave with a way out that is not submitted yet: a stray tap must not throw it away. */
  const unsavedBest = () => fin && game.lastRunNewBest && lb.canSubmit() && Math.floor(game.score) >= ASK_FROM;

  let error = '';
  // The line over the name field: an error, else the reason to submit (same place, so nothing below it moves).
  const showLabel = () => {
    const s = error || lb.pitch() || tr(game.mode === 'daily' ? "Name for today's board" : "Name for this week's board");
    if (label.textContent !== s) label.textContent = s;
  };
  const showErr = (s: string) => {
    error = s;
    form.classList.toggle('bad', !!s);
    showLabel();
  };
  const nameChanged = () => {
    clear.hidden = !input.value;
  };
  input.addEventListener('input', () => {
    showErr('');
    nameChanged();
  });
  clear.addEventListener('click', () => {
    input.value = '';
    showErr('');
    nameChanged();
    input.focus();
  });
  let viaField = false;
  input.addEventListener('keydown', (e) => (viaField = e.key === 'Enter'));
  send.addEventListener('pointerdown', () => (viaField = false));
  send.addEventListener('click', (e) => {
    if (!viaField && !allowed(e)) e.preventDefault();
    viaField = false;
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!submitting()) return;
    const typed = input.value.trim();
    if (!typed) {
      showErr(`⚠ ${tr('Type your name first')}`);
      return input.focus();
    }
    if (!cleanName(typed) || !useName(typed)) {
      showErr(tr(nameHelp));
      return input.focus();
    }
    input.blur();
    void lb.commit().then(() => flushPending());
  });

  let up = false;
  let shownFor = -1; // g.deadAt of the death the panel was filled for
  let lastScore = -1;
  let lastStatus = '';
  let lastScreen = '';
  let popped = false;
  let focused = false;
  let hideTimer = 0;

  /** Points from `best` to the next star or the crown, after a run of `score`. */
  const WAIT_TIP = 'Longer waits score x2 and x3.';
  function goalLine(score: number, best: number, stars: number, targets: readonly number[], bestLine: string) {
    const n = targets[stars] - best;
    const goal = ['{n} points to your first star.', '{n} points to your second star.', '{n} points to your third star.', '{n} points to the crown.'][stars];
    const more = ['Beat it by {n} for your first star.', 'Beat it by {n} for your second star.', 'Beat it by {n} for your third star.', 'Beat it by {n} for the crown.'][stars];
    return best > score ? `${tr(bestLine, { n: best })}\n${tr(more, { n })}` : `${tr(goal, { n })}\n${tr(WAIT_TIP)}`;
  }
  /** The one line of a cave with a way out: metres to the next gate, or points to the next star. */
  function finishLine(score: number): string {
    const today = dayLog(game.day);
    if (won && score >= CROWN) return tr('Crown! That was nearly perfect.');
    if (today.out) {
      if (crowned(today)) return tr('Your best today: {n}', { n: today.score });
      return goalLine(score, today.score, today.stars, [...STAR_SCORE, CROWN], 'Your best today: {n}');
    }
    const gate = GATE_M.find((x) => today.m < x);
    return tr(gate ? '{n} m to the next checkpoint' : '{n} m to the way out', { n: Math.max(1, (gate ?? ESCAPE.m) - metres(game.px)) });
  }
  /** Way home: metres to the way out after a crash, the points to the next star after getting out. */
  function homeLine(score: number): string {
    if (!won) return tr('{n} m to the way out', { n: Math.max(1, game.finishM - metres(game.px)) });
    const log = caveLog(game.caveNo);
    const targets = homeTargets(CAVES[game.caveNo - 1]);
    if (score >= targets[3]) return tr('Crown! That was nearly perfect.');
    if (log.score >= targets[3]) return tr('Your best: {n}', { n: log.score });
    // Out without a star: first what was won, the next cave.
    if (!log.stars && !allHome() && game.caveNo < CAVES.length && opened(game.caveNo + 1)) return `${tr('Cave {n} is open!', { n: game.caveNo + 1 })}\n${tr('{n} points to your first star.', { n: targets[0] - log.score })}`;
    return goalLine(score, log.score, log.stars, targets, 'Your best: {n}');
  }
  /** One cave of the week row with the stars earned that day. */
  const cave = (n: number) => {
    const star = (x: number, k: number, y = 19) => `<path class="st" transform="translate(${x} ${y}) scale(${k})" d="M0-7l2.1 4.5 4.9.6-3.6 3.4.9 4.9L0 4-4.3 6.4l.9-4.9L-7-1.9l4.9-.6z"/>`;
    const stars = [star(17, 0.75), star(11.5, 0.65) + star(22.5, 0.65), star(17, 0.55, 12) + star(11, 0.55, 21) + star(23, 0.55, 21)][n - 1] ?? '';
    return `<svg viewBox="0 0 34 30" aria-hidden="true"><path d="M3 27C3 12 9 4 17 4s14 8 14 23z"/>${stars}</svg>`;
  };
  function fillWeek() {
    const today = game.day; // a run over midnight still shows its own cave
    const days = weekDays(today);
    const hours = Math.max(1, Math.ceil((Date.parse(`${todayUTC()}T00:00:00Z`) + 864e5 - Date.now()) / 36e5));
    const letters = tr('M T W T F S S').split(' ');
    // "Tomorrow" only when the next cave opens on the player's own next day (it opens at 00:00 UTC).
    const opens = new Date(Date.now() + hours * 36e5 - 6e4);
    const more = dayLog(today).out && lampsTomorrow();
    const tomorrow = opens.getDate() !== new Date().getDate();
    const next = tomorrow ? tr(more ? 'New cave and more lamps tomorrow' : 'New cave tomorrow') : tr(more ? 'Next cave and more lamps in {n} h' : 'Next cave in {n} h', { n: hours });
    weekEl.innerHTML = `<p>${next}</p>` + days
      .map((d, i) => {
        const l = dayLog(d);
        const cls = [l.m && 'played', l.out && 'out', crowned(l) && 'quiet', d === today && 'today'].filter(Boolean).join(' ');
        return `<div class="${cls}">${cave(l.stars)}<span>${letters[i]}</span></div>`;
      })
      .join('');
    weekEl.setAttribute('aria-label', tr('Caves finished this week: {n}', { n: days.filter((d) => dayLog(d).out).length }));
  }
  /** The holiday tree (src/season.ts): small on the card after a crash; after a win it stands on the hill behind. */
  let treeAt = -1;
  function fillTree() {
    treeEl.hidden = !season || won;
    treeAt = treeEl.hidden ? -1 : game.time;
    if (treeEl.hidden) return;
    const [line, sub] = treeLines(game.day);
    treeText.innerHTML = '';
    treeText.append(line);
    for (const more of [sub, friend && tr('{name} had {n}', { name: friend.name, n: friend.lamps })]) if (more) treeText.append(Object.assign(document.createElement('span'), { textContent: more }));
  }
  function paintTree() {
    if (treeAt < 0) return;
    const at = game.time - treeAt;
    const dpr = Math.min(3, devicePixelRatio || 1);
    const w = treeEl.clientWidth;
    const h = treeEl.clientHeight; // 122, on short screens 76
    if (!w) return;
    treeCv.width = w * dpr;
    treeCv.height = h * dpr;
    const c = treeCv.getContext('2d')!;
    c.scale(dpr, dpr);
    // A snowy mound across the card, fading at both ends, and the trees on it.
    const mound = (x: number) => h - 10 - 9 * Math.sin((x / w) * Math.PI) - 2 * Math.sin(x / 23);
    const fade = c.createLinearGradient(0, 0, w, 0);
    for (const [q, a] of [[0, 0], [0.2, 0.9], [0.8, 0.9], [1, 0]]) fade.addColorStop(q, `rgba(238,244,255,${a})`);
    c.strokeStyle = fade;
    c.lineWidth = 3;
    c.beginPath();
    for (let x = 0; x <= w; x += 6) c.lineTo(x, mound(x));
    c.stroke();
    const x = w * (friend ? 0.36 : 0.27);
    if (friend) drawTree(c, w * 0.14, mound(w * 0.14) + 2, h * 0.59, friend.lamps, { pale: true });
    drawTree(c, x, mound(x) + 2, h * 0.69, lamps(), { fresh: newLamps(), at: renderer.calm ? 9 : at, night: true });
    if (at > 1.5) treeAt = -1; // all lit: nothing moves any more
  }
  /** The label of the button that flies the same cave again after a win. */
  const moreText = (stars: number, crown: boolean) => tr(crown ? 'Play again' : !stars ? 'Get your first star' : stars < 3 ? (stars < 2 ? 'Get your second star' : 'Get your third star') : 'Go for the crown');
  const starRow = (got: number, crown: boolean, newCrown: boolean) =>
    [0, 1, 2].map((i) => `<span class="${i < got ? 'on' : ''}${i < game.stars ? ' new' : ''}">${ICON.star}</span>`).join('') +
    (crown ? `<span class="on${newCrown ? ' new' : ''}">${ICON.crown}</span>` : '');
  /** The checkpoints and the way out, those reached so far ticked. */
  const gateRow = (marks: readonly number[], far: number) =>
    marks.map((x) => `<span class="${far >= x ? 'on' : ''}">${far >= x ? '✓ ' : ''}${tr('{n} m', { n: x })}</span>`).join('') + `<span>${tr('Out')}</span>`;
  /** The answer of the server about the others, for the flight that just ended. Its line has its place already: nothing moves. */
  let asked: Promise<Reply | null> | null = null;
  function fillRival(score: number) {
    const dare = dareIn(game.caveNo);
    const best = caveLog(game.caveNo).score;
    const d = dare && best > dare.score && best > score ? null : dare; // beaten on an earlier flight: the others again
    rivalEl.hidden = !(d || (won && wayOn));
    rivalEl.classList.remove('good');
    rivalEl.classList.toggle('waits', !d);
    if (d) {
      const v = { name: d.name, n: d.score, d: d.score - score };
      const beat = won && score > d.score;
      if (beat && !allHome()) wonEl.textContent = tr('You beat {name}!', { name: shortName(d.name) });
      rivalEl.textContent = !won || beat
        ? tr('{name} got out of here: {n} points', v)
        : tr(score === d.score ? "Tied with {name}'s {n}" : "{d} short of {name}'s {n}", v);
      rivalEl.classList.toggle('good', beat);
      return;
    }
    rivalEl.textContent = '\u00a0';
    const mine = asked;
    if (won) void asked?.then((r) => mine === asked && r && (rivalEl.textContent = rivalLine(r)));
  }
  function fillHome(score: number) {
    const n = game.caveNo;
    const log = caveLog(n);
    const crownAt = homeTargets(CAVES[n - 1])[3];
    const crown = log.out && log.score >= crownAt;
    const more = won && !allHome(); // "Next cave" is the big button, this cave again the small one
    modeEl.textContent = tr('Cave {n} of {all}', { n, all: CAVES.length });
    wonEl.textContent = tr(allHome() ? 'You are home!' : 'You made it out!');
    // Until the first way out: the checkpoints of a cave that has any. After it: the stars, and the crown.
    const marks = game.marks;
    const reached = gatesFor(log.m, false, marks);
    const row = tr('Checkpoint {n} of {all}', { n: reached, all: marks.length });
    starsEl.hidden = log.out ? won && !log.stars : !marks.length; // out without a star: three hollow ones would read as a failure
    starsEl.classList.toggle('gates', !log.out);
    starsEl.innerHTML = log.out ? starRow(log.stars, crown, won && score >= crownAt) : marks.length > 2 ? `<span class="${reached ? 'on' : ''}">${row}</span>` : gateRow(marks, log.m);
    starsEl.setAttribute('aria-label', log.out ? tr('{n} of 3 stars', { n: log.stars }) : row);
    const own = opened(n); // false: a friend's cave, not reached on the own way yet
    againText.textContent = !won ? tr('Try again') : !own ? tr('Fly cave {n}', { n: currentCave() }) : more ? tr('Next cave') : moreText(log.stars, crown);
    fillRival(score);
    // A friend's cave: beat them, or send it back; the own way is the small button.
    const d = won && !own ? dareIn(n) : null;
    sends = !!d && log.score > d.score;
    if (d) {
      againText.textContent = tr(sends ? 'Send it back to {name}' : "Beat {name}'s {n}", { name: d.name, n: d.score });
      if (!sends) game.queued = 0;
    }
    again.classList.toggle('ahead', d ? sends : more); // "Next cave" is no replay
    redo.hidden = !more;
    redo.textContent = own ? moreText(log.stars, crown) : tr('Fly cave {n}', { n: currentCave() });
    if (sends) shareBtn.hidden = true;
    listBtn.textContent = tr('All caves');
    skipBtn.hidden = won || !(own ? canSkip(n) : log.crashes >= 3);
    skipBtn.querySelector('b')!.textContent = own ? tr('Skip this cave') : tr('Start from cave {n}', { n: currentCave() });
    skipBtn.querySelector('small')!.textContent = tr(own ? 'The next cave opens. You can come back to this one.' : 'Easier ones first. The challenge waits for you.');
    row3.hidden = skipBtn.hidden;
    topEl.hidden = false;
    ctxEl.classList.add('next');
    ctxEl.classList.toggle('good', won && score >= crownAt);
    ctxEl.textContent = rivalEl.hidden || !won ? homeLine(score) : homeLine(score).replace(`\n${tr(WAIT_TIP)}`, ''); // one goal line, the others above it
  }
  function fillFinish(score: number) {
    const home = game.mode === 'home';
    fin = game.finishes();
    won = fin && game.escaped;
    card.classList.toggle('fin', fin);
    card.classList.toggle('won', won);
    card.classList.toggle('home', home);
    scoreEl.dataset.unit = home ? tr('points') : '';
    again.classList.remove('ahead');
    redo.hidden = skipBtn.hidden = true;
    listBtn.hidden = !home;
    other.hidden = home;
    wonEl.textContent = tr('You made it out!');
    wonEl.hidden = !won;
    starsEl.hidden = !fin;
    weekEl.hidden = !won || home;
    (fin && !won ? row2 : row3).append(other);
    row3.hidden = fin;
    topEl.hidden = won && bestChip.hidden;
    shareBtn.hidden = (home && !wayOn) || (fin && !won);
    shareText.textContent = tr(home ? (dareIn(game.caveNo) ? 'Send it back' : 'Challenge a friend') : 'Share');
    rivalEl.hidden = true;
    if (home) {
      bestChip.classList.remove('gold');
      treeEl.hidden = true;
      treeAt = -1;
      return fillHome(score);
    }
    againText.textContent = !fin ? tr('Play again') : !won ? tr('Try again') : moreText(dayLog(game.day).stars, crowned(dayLog(game.day)));
    // A crash after getting out: the gold stars are from earlier today.
    const earlier = fin && !won && dayLog(game.day).out;
    bestChip.classList.toggle('gold', earlier);
    if (earlier) {
      bestChip.textContent = tr('Out today');
      bestChip.hidden = false;
    }
    if (!fin) return void (treeEl.hidden = true);
    const today = dayLog(game.day);
    const got = today.stars;
    // Until the first way out: the two checkpoints and the way out. After it: the stars, and the crown.
    starsEl.classList.toggle('gates', !today.out);
    starsEl.innerHTML = !today.out ? gateRow(GATE_M, today.m) : starRow(got, crowned(today), won && score >= CROWN);
    starsEl.setAttribute('aria-label', today.out ? tr('{n} of 3 stars', { n: got }) : tr('Checkpoints: {n} of 2', { n: gatesFor(today.m, false) }));
    otherText.textContent = `${tr('Endless')} ›`;
    fillTree();
    if (won) fillWeek();
    save.querySelector('small')!.hidden = lb.scoredToday();
    if (!renderer.challenge()) {
      ctxEl.classList.add('next');
      ctxEl.classList.toggle('good', won && score >= CROWN);
      ctxEl.textContent = finishLine(score);
    }
  }

  function fill(score: number, isBest: boolean, prevBest: number) {
    const hit = game.hitSeg;
    cause.textContent = tr(hit?.kind === 'spike' ? 'You hit a rock' : (hit ? hit.kind === 'ceiling' : game.py < CFG.worldH / 2) ? 'You flew too high' : 'You flew too low');
    bestChip.textContent = !isBest ? '' : prevBest ? tr('NEW BEST +{n}', { n: score - prevBest }) : tr('NEW BEST');
    bestChip.hidden = !isBest;
    card.classList.toggle('best', isBest);
    // A friend's challenge, if there is one for this cave.
    const target = game.mode === 'daily' ? renderer.challenge() : null;
    let line = '';
    if (target) {
      ctxEl.classList.remove('next');
      const v = { name: target.name, n: target.score, d: target.score - score };
      line = tr(score > target.score ? "You beat {name}'s {n}" : score === target.score ? "Tied with {name}'s {n}" : "{d} short of {name}'s {n}", v);
      ctxEl.classList.toggle('good', score > target.score);
    } else {
      ctxEl.classList.remove('good');
      // One next goal: the best score when it was close, else the next named place. A new best needs none.
      const close = prevBest >= 100 && !isBest && prevBest - score <= prevBest * 0.25;
      ctxEl.classList.toggle('next', !close); // the submit screen leaves the next place out
      line = close ? tr('{n} to beat your best', { n: prevBest - score + 1 }) : isBest ? '' : nextGoal(game.px, game.cave.firstRockEnd);
    }
    ctxEl.textContent = line;
    cause.hidden = score < ASK_FROM && !!line; // a short run: only the next goal
    const daily = game.mode === 'daily';
    modeEl.textContent = tr(daily ? 'Daily cave' : 'Endless');
    otherText.textContent = tr(daily ? 'Switch to Endless' : 'Try the daily cave');
    other.querySelector('.ico')?.remove();
    other.insertAdjacentHTML('afterbegin', daily ? ICON.infinity : ICON.calendar);
    otherText.textContent += ' ›';
    fillFinish(score);
    input.value = getName();
    nameChanged();
    showErr('');
    lastScore = -1;
    lastStatus = '';
    lastScreen = '';
    popped = false;
    focused = false;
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

  function setStatus() {
    const s = lb.status();
    const key = JSON.stringify(s) + lb.canSubmit();
    if (key === lastStatus) return;
    lastStatus = key;
    if (s.kind === 'badname') showErr(tr('That name is not allowed. Try another.'));
    const [cls, icon, head, sub, note]: string[] =
      s.kind === 'sending'
        ? ['wait', ICON.dots, tr('Sending score…'), tr('as {name}', { name: s.name })]
        : s.kind === 'sent'
          ? ['ok', ICON.check, tr('Submitted as {name}', { name: s.name }), s.big, s.small]
          : s.kind === 'bot'
            ? ['no', ICON.robot, tr('Nice bot!'), tr('Robots are listed, but not ranked.')]
          : s.kind === 'later'
            ? ['later', ICON.dots, tr('Not sent yet'), tr("Sends when you're online")]
            : s.kind === 'failed'
              ? ['no', ICON.minus, tr('Not submitted'), s.reason]
              : ['no', ICON.minus, tr('Not submitted'), ''];
    // After submitting, the card holds the place, not the next goal; in the Daily cave, the reason to come back.
    card.classList.toggle('sent', s.kind === 'sent');
    tomorrow.hidden = fin || !(s.kind === 'sent' && s.daily);
    statusNote.textContent = note ?? '';
    statusNote.hidden = !note;
    statusEl.hidden = s.kind === 'off' || (fin && s.kind === 'not');
    statusEl.className = `status on2 ${cls}`;
    statusIcon.innerHTML = icon;
    statusHead.textContent = head;
    statusSub.textContent = sub;
    statusSub.hidden = !sub;
    late.hidden = fin || !lb.canSubmit();
    save.hidden = !(fin && lb.canSubmit());
    boardBtn.hidden = game.mode === 'home' || !save.hidden;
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
    input.blur();
    root.classList.remove('open');
    root.classList.add('closing'); // 120 ms fade, then gone (index.html)
    hideTimer = window.setTimeout(() => root.classList.remove('closing'), 120);
  }

  return {
    isUp: () => up,
    /** Way home: what the server says about the others after this flight (null: nothing asked). */
    others: (r: Promise<Reply | null> | null) => void (asked = r),
    /** The submit screen is up: Submit or Don't submit comes first. */
    asking: () => submitting(),
    /** The submit screen is up: a tap beside the card, Space or a late tap must not start a run. */
    blocks: (type: string, button: boolean) => {
      if ((game.phase === 'dead' && submitting()) || lb.sinceResult() < 500) return true;
      if (button || game.phase !== 'dead') return false; // the card's own button checks for late taps itself
      // After a win, or with a good run not saved yet, only the button (or a key, once the flight is over) starts again.
      if (won) return type !== 'keyboard' || !settledIn();
      return type !== 'keyboard' && unsavedBest();
    },
    /** Enter on the submit screen highlights the big button first; the next Enter presses it. */
    enter: () => submitting() && send.focus(),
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
      const isBest = game.lastRunNewBest && score >= 100;
      if (shownFor !== game.deadAt) {
        shownFor = game.deadAt;
        fill(score, isBest, prevBest);
        setScore(0);
        show();
      }
      const screen = submitting() ? 'submit' : 'result';
      if (screen !== lastScreen) {
        card.dataset.screen = lastScreen = screen;
        if (screen === 'submit') input.value ||= getName();
        nameChanged();
      }
      setStatus();
      paintTree();
      if (screen === 'submit') showLabel(); // the line arrives a moment after the screen
      // A keyboard and no name yet: the field is ready to type in. Never on touch, where it would cover the screen.
      if (screen === 'submit' && !focused && settledIn()) {
        focused = true;
        if (!input.value && matchMedia('(hover: hover) and (pointer: fine)').matches) input.focus();
      }
      // Score counts up over 350 ms (ease-out), then a new best pops once (CSS, off with reduced motion).
      const u = clamp((game.time - game.deadAt - game.endLockS()) / 0.35, 0, 1);
      setScore(Math.round(score * (1 - Math.pow(1 - u, 3))));
      if (isBest && u >= 1 && !popped) {
        popped = true;
        scoreEl.classList.remove('pop');
        void scoreEl.offsetWidth;
        scoreEl.classList.add('pop');
      }
      if (!isBest) scoreEl.classList.remove('pop');
      // Where to put it: the renderer keeps it off the fatal rock and the bat (one frame behind, the scene is frozen).
      // With the on-screen keyboard open: at the top of what is left.
      const vv = window.visualViewport;
      const typing = !!vv && document.activeElement === input && vv.height < innerHeight - 100;
      card.classList.toggle('typing', typing);
      if (typing) card.style.setProperty('--kbroom', `${Math.round(vv!.height - 16)}px`);
      renderer.deathBox = { w: card.offsetWidth, h: card.offsetHeight };
      const at = renderer.deathAt;
      card.style.visibility = at ? '' : 'hidden'; // the first frame, before it is placed
      if (at) {
        card.style.left = `${Math.round(at.x)}px`;
        card.style.top = `${Math.round(typing ? vv!.offsetTop + 8 : at.y)}px`;
      }
    },
    /** Space / Enter while the panel is up: retry, unless a panel button has focus (it handles its own key). */
    ownsKey: (e: KeyboardEvent) => up && !hooks.covered() && e.target instanceof HTMLElement && root.contains(e.target) && e.target.tagName === 'BUTTON' && e.target.offsetParent !== null,
  };
}
