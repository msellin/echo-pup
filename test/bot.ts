import { Game } from '../src/game';
import { CFG } from '../src/config';

// Omniscient bot: keeps to the middle of the known gap ahead (enough to get long runs for timing).
export function play(seed: number, skill: number, pauseAt = -1, stopAt = Infinity, setup: (g: Game) => void = () => {}, aim = 0.55) {
  const g = new Game(seed);
  setup(g);
  g.best = { score: 0, silence: 0 };
  g.input();
  const STEP = 1 / 120;
  while (g.phase === 'run' && g.tick < 120 * 600) {
    if (g.tick > stopAt) {
      g.update(STEP); // stop tapping: falls and dies
      continue;
    }
    if (g.tick === pauseAt) {
      g.paused = true;
      for (let i = 0; i < 50; i++) g.update(STEP); // paused steps don't count
      g.input();
    }
    const ahead = g.px + 40 * skill;
    let top = 0;
    let bot = CFG.worldH;
    for (const s of g.cave.segs) {
      if (s.minX > ahead + 30 || s.maxX < g.px) continue;
      const y = Math.max(s.y1, s.y2);
      const yl = Math.min(s.y1, s.y2);
      const mid = (top + bot) / 2;
      if (s.kind === 'ceiling' || (s.kind === 'spike' && yl < mid)) top = Math.max(top, y);
      else bot = Math.min(bot, yl);
    }
    if (g.vy > 0 && g.py > top + (bot - top) * aim) g.input();
    g.update(STEP);
  }
  return g;
}

