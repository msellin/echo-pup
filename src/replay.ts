// Re-simulate a recorded run from its seed and input steps. Shared by the game, tests and the server.
import { Game, RunRecord } from './game';
import { CAVES } from './wayhome-caves';

export const MAX_TICKS = 120 * 60 * 20; // 20 minutes of play

export interface ReplayResult {
  ok: boolean;
  reason?: string;
  score: number;
  ticks: number;
  silence: number;
  escaped: boolean; // got out of a cave with a way out
}

export function replay(rec: RunRecord): ReplayResult {
  const fail = (reason: string): ReplayResult => ({ ok: false, reason, score: 0, ticks: 0, silence: 0, escaped: false });
  if (!Number.isInteger(rec.seed) || rec.seed < 0 || rec.seed > 0xffffffff) return fail('seed');
  if (!Number.isInteger(rec.ticks) || rec.ticks < 1 || rec.ticks > MAX_TICKS) return fail('ticks');
  for (const list of [rec.taps, rec.unpauses]) {
    if (!Array.isArray(list) || list.length > rec.ticks + 1) return fail('inputs');
    for (let i = 0; i < list.length; i++) {
      if (!Number.isInteger(list[i]) || list[i] < 0 || list[i] > rec.ticks || (i > 0 && list[i] < list[i - 1])) return fail('inputs');
    }
  }
  if (rec.taps[0] !== 0) return fail('inputs');
  // Humans can't sustain more than ~10 taps a second, nor two taps in one 8 ms step more than rarely.
  if (rec.taps.length > rec.ticks / 12 + 20 || rec.unpauses.length > 200) return fail('inputs');
  let same = 0;
  for (let i = 1; i < rec.taps.length; i++) if (rec.taps[i] === rec.taps[i - 1] && ++same > 5) return fail('inputs');

  const g = new Game(rec.seed);
  g.mode = rec.mode;
  if (rec.mode === 'home') {
    g.caveNo = CAVES.findIndex((c) => c.seed === rec.seed) + 1;
    if (!g.caveNo) return fail('cave');
  }
  g.day = rec.day ?? g.day;
  g.best = { score: 0, silence: 0 };
  const STEP = 1 / 120;
  let ti = 0;
  let ui = 0;
  while (g.phase !== 'dead' && g.tick <= rec.ticks) {
    const t = g.tick;
    while (ui < rec.unpauses.length && rec.unpauses[ui] === t) {
      g.paused = true;
      g.input();
      ui++;
    }
    while (ti < rec.taps.length && rec.taps[ti] === t) {
      g.input();
      ti++;
    }
    if (g.tick >= rec.ticks) break;
    g.update(STEP);
  }
  if (g.phase !== 'dead') return fail('did not die where claimed');
  if (g.tick !== rec.ticks) return fail('death step mismatch');
  const score = Math.floor(g.score);
  if (score !== rec.score) return fail('score mismatch');
  return { ok: true, score, ticks: g.tick, silence: +g.longestSilence.toFixed(2), escaped: g.escaped };
}

