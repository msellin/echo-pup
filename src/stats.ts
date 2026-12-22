import { BUILD_ID } from './config';

// Local-only run log for the friend playtest (docs/product.md §3). No personal data.
export interface RunLog {
  build: string;
  session: string;
  run: number;
  start: string;
  input: string;
  durS: number;
  dist: number;
  score: number;
  pings: number;
  pps: number;
  pingsFirst10s: number;
  longestSilenceS: number;
  maxMult: number;
  deathCause: 'ceiling' | 'floor' | 'spike' | 'out';
  fatalWall: 'never' | 'memory' | 'bright';
  revealToImpactMs: number | null;
  restartDelayMs: number | null; // filled in when the next run starts
  cfg: { pingRadius: number; memory: number; anchored: boolean };
}

const RUNS = 'ping.runs.v1';
const BEST = 'ping.best.v1';
const MUTE = 'ping.mute.v1';
export const SESSION = Math.random().toString(36).slice(2, 8);

function read<T>(k: string, d: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
}
function write(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private mode or full: the game still works, nothing is saved */
  }
}

export const loadBest = () => {
  const b = read<{ score: number; silence: number } | null>(BEST, null);
  return b && typeof b.score === 'number' && typeof b.silence === 'number' ? b : { score: 0, silence: 0 };
};
export const saveBest = (b: { score: number; silence: number }) => write(BEST, b);
export const loadMute = () => read<boolean>(MUTE, false);
export const saveMute = (m: boolean) => write(MUTE, m);
export const loadRuns = (): RunLog[] => {
  const r = read<unknown>(RUNS, []);
  return Array.isArray(r) ? (r as RunLog[]) : [];
};

export function saveRun(r: RunLog) {
  const runs = loadRuns();
  runs.push(r);
  write(RUNS, runs.slice(-300));
}

export function setLastRestartDelay(ms: number) {
  const runs = loadRuns();
  const last = runs[runs.length - 1];
  if (last && last.restartDelayMs === null && last.session === SESSION) {
    last.restartDelayMs = Math.round(ms);
    write(RUNS, runs);
  }
}

const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};

export function resultsText(): string {
  const runs = loadRuns();
  const first = runs.slice(0, 3).map((r) => r.pps);
  const last = runs.slice(-3).map((r) => r.pps);
  const unseen = runs.filter((r) => r.fatalWall === 'never').length;
  const summary = [
    `PING playtest results (${BUILD_ID})`,
    `runs: ${runs.length}, total play: ${Math.round(runs.reduce((s, r) => s + r.durS, 0))} s`,
    `best score: ${Math.max(0, ...runs.map((r) => r.score))}`,
    `pings/sec median first 3: ${median(first).toFixed(2)}, last 3: ${median(last).toFixed(2)}`,
    `deaths to never-revealed walls: ${unseen}/${runs.length}`,
  ].join('\n');
  return `${summary}\n\n${JSON.stringify(runs)}`;
}

export async function copyResults(): Promise<boolean> {
  const text = resultsText();
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}
