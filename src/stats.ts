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
  tapSum?: number; // all tap steps added up: tells whether two runs are the same one (server/bots.ts)
  pps: number;
  pingsFirst10s: number;
  longestSilenceS: number;
  maxMult: number;
  avgMult: number; // time-weighted average multiplier: the real 'silence' skill (docs/product.md G4)
  deathCause: 'ceiling' | 'floor' | 'spike' | 'out' | 'escaped'; // 'out' = left the world; 'escaped' = a win, not a death
  // For an escaped run the four fields below say 'never' / 0 / null: there was no fatal wall.
  fatalWall: 'never' | 'memory' | 'fading' | 'bright';
  fatalBrightness: number; // 0..1 brightness of the fatal wall at impact
  sinceRevealMs: number | null; // time since that wall was last lit
  revealToImpactMs: number | null;
  restartDelayMs: number | null; // filled in when the next run starts
  mode: Mode;
  cave?: number; // Way home: which cave
  day: string | null;
  cfg: Record<string, unknown>; // full tuning config of this build
  tagline?: number; // playtest variant (src/variant.ts)
  look?: 'bat' | 'arrow';
  rock?: boolean; // got past the first rock
  bumps?: number; // soft-wall touches
  home?: 'open' | 'added'; // home-screen app (src/install.ts)
  dev?: string; // the browser's random id, added when sent
}

/** Personal records over both modes, kept on this device only. */
export interface Records {
  m: number; // deepest, metres
  silence: number;
  mult: number;
  days: string[]; // days played, this week only (local dates)
  score?: number; // best score of any run
  daily?: number; // best Daily cave score, any day
}

const RUNS = 'ping.runs.v1';
const BEST = 'ping.best.v1';
const MUTE = 'ping.mute.v1';
export const SESSION = Math.random().toString(36).slice(2, 8);

export function read<T>(k: string, d: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
}
export function write(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private mode or full: the game still works, nothing is saved */
  }
}

/** 'home' is Way home: never stored as the chosen mode, its progress is in src/wayhome.ts. */
export type Mode = 'endless' | 'daily' | 'home';
/** Today's date in UTC: the daily cave is the same for everyone worldwide for one UTC day. */
export const todayUTC = () => new Date().toISOString().slice(0, 10);
const bestKey = (mode: Mode, day = todayUTC()) => (mode === 'daily' ? `ping.best.daily.${day}` : BEST);
export const loadBest = (mode: Mode = 'endless', day?: string) => {
  const b = read<{ score: number; silence: number } | null>(bestKey(mode, day), null);
  return b && typeof b.score === 'number' && typeof b.silence === 'number' ? b : { score: 0, silence: 0 };
};
export const saveBest = (b: { score: number; silence: number }, mode: Mode = 'endless', day?: string) => write(bestKey(mode, day), b);
/** Forget daily bests older than yesterday. */
export function cleanOldDailyBests() {
  try {
    const keep = [todayUTC(), new Date(Date.now() - 864e5).toISOString().slice(0, 10)];
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith('ping.best.daily.') && !keep.some((d) => k.endsWith(d))) localStorage.removeItem(k);
    }
  } catch {
    /* storage unavailable */
  }
}
export const loadMode = () => read<Mode>('ping.mode.v1', 'endless') === 'daily' ? 'daily' : 'endless';
export const saveMode = (m: Mode) => write('ping.mode.v1', m);
/** The mode of the last finished run: the leaderboard opens on its list. */
export const loadLastRun = () => (read<Mode | null>('ping.lastrun.v1', null) === 'endless' ? 'endless' : 'daily');
export const saveLastRun = (m: Mode) => write('ping.lastrun.v1', m);
export const hasSubmitted = () => read<boolean>('ping.submitted.v1', false);
export const markSubmitted = () => write('ping.submitted.v1', true);
/** A random id for this browser (not the player: several names can share it). Sent with scores and play stats. */
let device: string | null = null;
export function deviceId(): string {
  if (device) return device;
  const saved = read<string>('ping.dev.v1', '');
  if (/^[a-z0-9]{20}$/.test(saved)) return (device = saved);
  const b = new Uint8Array(20);
  crypto.getRandomValues(b);
  device = Array.from(b, (x) => (x % 36).toString(36)).join('');
  write('ping.dev.v1', device);
  return device;
}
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

const RECORDS = 'ping.records.v1';
const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function monday() {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return localDay(d);
}
export function loadRecords(): Records {
  const r = read<Records | null>(RECORDS, null);
  if (r && typeof r.m === 'number' && Array.isArray(r.days)) return { ...r, days: r.days.filter((d) => d >= monday()) };
  // First time: from the runs already logged on this device.
  const runs = loadRuns();
  const max = (f: (x: RunLog) => number) => runs.reduce((a, x) => Math.max(a, f(x) || 0), 0);
  const days = new Set(runs.map((x) => localDay(new Date(x.start))).filter((d) => d >= monday()));
  return { m: Math.floor(max((x) => x.dist) / 20), silence: max((x) => x.longestSilenceS), mult: max((x) => x.maxMult), days: [...days] };
}
/** The records with the best Daily and Endless scores filled in (older ones were saved without them). */
export function deviceRecords(): Records & { score: number; daily: number; endless: number } {
  const r = loadRecords();
  const daily = r.daily ?? Math.max(0, loadBest('daily').score, ...loadRuns().map((x) => (x.mode === 'daily' ? x.score || 0 : 0)));
  const endless = loadBest('endless').score;
  return { ...r, daily, endless, score: Math.max(r.score ?? 0, daily, endless) };
}
export function addToRecords(m: number, silence: number, mult: number, score: number, mode: Mode) {
  const r = deviceRecords();
  const today = localDay(new Date());
  const daily = mode === 'daily' ? Math.max(r.daily, score) : r.daily;
  write(RECORDS, { score: Math.max(r.score, score), daily, m: Math.max(r.m, m), silence: Math.max(r.silence, silence), mult: Math.max(r.mult, mult), days: r.days.includes(today) ? r.days : [...r.days, today] });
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
  const all = loadRuns();
  // Compare like with like: only runs from this build (older builds had different tuning).
  const runs = all.filter((r) => r.build === BUILD_ID);
  const first = runs.slice(0, 3);
  const last = runs.length >= 8 ? runs.slice(-3) : [];
  const open10 = (r: RunLog) => r.pingsFirst10s / Math.max(0.1, Math.min(r.durS, 10));
  const cmp = (label: string, f: (r: RunLog) => number, d = 2) =>
    `${label}: first 3 runs ${median(first.map(f)).toFixed(d)}` + (last.length ? `, last 3 runs ${median(last.map(f)).toFixed(d)}` : ', last 3 runs n/a (<8 runs)');
  const crashes = runs.filter((r) => r.deathCause !== 'escaped');
  const unseen = crashes.filter((r) => r.fatalWall === 'never').length;
  const summary = [
    `Echo Pup playtest results (${BUILD_ID})`,
    `runs this build: ${runs.length} (all builds: ${all.length}), total play: ${Math.round(runs.reduce((s, r) => s + r.durS, 0))} s`,
    `best score: ${Math.max(0, ...runs.map((r) => r.score))}`,
    cmp('pings/sec in the opening 10 s', open10),
    cmp('survival s', (r) => r.durS, 1),
    cmp('longest silence s', (r) => r.longestSilenceS, 1),
    cmp('max multiplier', (r) => r.maxMult, 0),
    cmp('average multiplier (silence skill)', (r) => r.avgMult ?? 0, 2),
    ...(runs.length > crashes.length ? [`got out: ${runs.length - crashes.length}/${runs.length}`] : []),
    `deaths to never-revealed walls: ${unseen}/${crashes.length}`,
    `fatal wall at impact: ${(['bright', 'fading', 'memory', 'never'] as const).map((k) => `${k} ${crashes.filter((r) => r.fatalWall === k).length}`).join(', ')}`,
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
