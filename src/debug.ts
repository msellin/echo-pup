import { CFG, Cfg } from './config';
import { Game, fairSpeedCap } from './game';

type NumKey = { [K in keyof Cfg]: Cfg[K] extends number ? K : never }[keyof Cfg];

const SLIDERS: [NumKey, number, number, number][] = [
  ['pingRadius', 150, 600, 10],
  ['memory', 0, 0.5, 0.01],
  ['ringSpeed', 400, 1600, 20],
  ['fadeS', 0.3, 4, 0.1],
  ['ambientR', 0, 100, 5],
  ['gravity', 300, 1500, 10],
  ['impulse', 150, 500, 5],
  ['maxFall', 150, 600, 10],
  ['speedStart', 120, 350, 5],
  ['speedMax', 150, 450, 5],
  ['reactionS', 0.4, 1.2, 0.05],
  ['silenceStepS', 0.4, 2, 0.05],
  ['difficultyDist', 2000, 20000, 500],
  ['gapHard', 160, 340, 5],
  ['clearHard', 100, 205, 5],
  ['spikeChanceHard', 0.1, 1, 0.05],
  ['spikeSpacingHard', 120, 460, 10],
  ['speedRampDist', 2000, 15000, 500],
  ['hitR', 3, 12, 0.5],
  ['wallInset', 0, 6, 0.5],
];

/** Tuning panel for you, not for playtesters: press D or open the page with ?debug. */
export function setupDebug(game: Game) {
  const el = document.createElement('div');
  el.id = 'debug';
  el.style.display = 'none';
  const info = document.createElement('div');
  el.appendChild(info);

  const anchor = document.createElement('label');
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = CFG.worldAnchored;
  cb.onchange = () => {
    CFG.worldAnchored = cb.checked;
    game.tuned = true;
  };
  anchor.append(cb, ' ring anchored to world');
  el.appendChild(anchor);

  for (const [key, min, max, step] of SLIDERS) {
    const row = document.createElement('label');
    const val = document.createElement('span');
    const inp = document.createElement('input');
    inp.type = 'range';
    inp.min = String(min);
    inp.max = String(max);
    inp.step = String(step);
    inp.value = String(CFG[key]);
    val.textContent = String(CFG[key]);
    inp.oninput = () => {
      game.tuned = true;
      CFG[key] = Number(inp.value);
      val.textContent = inp.value;
    };
    row.append(key + ' ', inp, val);
    el.appendChild(row);
  }
  // Keep debug interactions from reaching the game.
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.addEventListener('keydown', (e) => e.stopPropagation());
  document.body.appendChild(el);

  let frames = 0;
  let fps = 0;
  let lastT = performance.now();
  return {
    toggle() {
      el.style.display = el.style.display === 'none' ? 'block' : 'none';
    },
    tick() {
      frames++;
      const now = performance.now();
      if (now - lastT >= 500) {
        fps = Math.round((frames * 1000) / (now - lastT));
        frames = 0;
        lastT = now;
        if (el.style.display !== 'none')
          info.textContent = `fps ${fps} · speed ${game.speed.toFixed(0)} / fair cap ${fairSpeedCap().toFixed(0)} · segs ${game.cave.segs.length}`;
      }
    },
  };
}
