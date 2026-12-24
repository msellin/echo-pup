// The holiday layer: everything seasonal is drawn from this one file (docs/winter.md). Drawing only: no physics, score
// or server. It switches itself off by date. Next season: new dates, palette, hat, scenery here.
import { dayLog } from './days';
import { gatesFor } from './escape';
import { clamp } from './config';
import { t as tr } from './i18n';

const FROM = '2026-12-23';
const UNTIL = '2027-01-06'; // the last day, included. days.ts keeps 16 days: not longer than that.
export const LAMPS = 12; // a finished tree

const now = new Date().toISOString().slice(0, 10); // UTC, like the caves, so every flight in the season has its lamp
/** The season is on (checked once per page load, so nothing changes during a flight). */
export const season = now >= FROM && now <= UNTIL;
/** Tomorrow's cave still has lamps for this tree. */
export const lampsTomorrow = () => season && now < UNTIL && lamps() < LAMPS;

const DAYS = Array.from({ length: 16 }, (_, i) => new Date(Date.parse(`${FROM}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10)).filter((d) => d <= UNTIL);
/** Lamps on this player's tree: one for each day flown, one more for each gate passed (200 m, 350 m, the way out). */
export const lamps = () => (season ? DAYS.reduce((n, d) => n + (dayLog(d).m > 0 ? 1 + gatesFor(dayLog(d).m, dayLog(d).out) : 0), 0) : 0);

let lampsBefore = 0; // when the last flight began: the ones after it pop on
export const flightBegins = () => (lampsBefore = lamps());
export const newLamps = () => lamps() - lampsBefore;

/** What to say about the tree: the total, and what this flight added or what would add more. */
export function treeLines(day: string): [string, string] {
  const n = lamps();
  const more = newLamps();
  return [
    tr(n >= LAMPS ? 'Your tree is finished!' : n === 1 ? 'Your tree: 1 lamp' : 'Your tree: {n} lamps', { n }),
    now === UNTIL ? tr('Last day of the tree') : more > 0 ? tr(more === 1 ? '+1 lamp for flying' : '+{n} lamps today', { n: more }) : n >= LAMPS ? '' : tr(!dayLog(day).out ? 'Fly farther, more lamps' : 'More lamps tomorrow'),
  ];
}

/** The tree of the friend whose challenge link was opened (src/groups.ts), or null. */
export let friend: { name: string; lamps: number } | null = null;
export const setFriend = (f: typeof friend) => (friend = season && f && f.lamps > 0 ? { name: f.name, lamps: Math.min(56, Math.floor(f.lamps)) } : null);

/** Evening in winter: sky as in summer, cold hills. */
export const WINTER = { far: '#9AA6D2', near: '#6E7DB4', low: '#46548A', snow: '#EEF4FF' };

type Ctx = CanvasRenderingContext2D;

/** A red hat over the bat's back ear, in the bat's own units (render.ts batShape). */
export function hat(ctx: Ctx) {
  if (!season) return;
  ctx.save();
  ctx.translate(0.9, -7.5); // on the back ear: the front one stays clear
  ctx.rotate(-0.42);
  ctx.scale(0.74, 0.74);
  ctx.fillStyle = '#E8293F';
  ctx.beginPath();
  ctx.moveTo(-4.4, 0);
  ctx.quadraticCurveTo(-3.6, -8.6, -8.6, -10.4); // the tip falls back
  ctx.quadraticCurveTo(1.6, -11.6, 4.4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#F6FAFF';
  ctx.beginPath();
  ctx.roundRect(-5.4, -1.3, 10.8, 3, 1.5);
  ctx.arc(-8.7, -9.9, 1.9, 0, 7);
  ctx.fill();
  ctx.restore();
}

// Where the lamps hang, bottom to top, as part of the tree's height and half width: three loose garlands.
const SPOTS: [number, number][] = [
  [-0.74, 0.17], [-0.26, 0.12], [0.24, 0.13], [0.72, 0.19],
  [-0.5, 0.36], [-0.04, 0.31], [0.44, 0.37],
  [-0.33, 0.54], [0.05, 0.5], [0.33, 0.56],
  [-0.14, 0.71], [0.15, 0.74],
];

/** The tree with its foot at (x, y), h high. `at`: seconds since the new lamps began to light, `fresh` how many are new. */
export function drawTree(ctx: Ctx, x: number, y: number, h: number, n: number, o: { fresh?: number; at?: number; dim?: number; night?: boolean; pale?: boolean } = {}) {
  const { fresh = 0, at = 9, dim = 1, night = false, pale = false } = o; // pale: a friend's, further back; night: on the dark card, lighter greens and bigger lamps
  const w = h * 0.36; // half width at the bottom
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = dim;
  ctx.fillStyle = '#4A3140';
  ctx.fillRect(-h * 0.035, -h * 0.08, h * 0.07, h * 0.09);
  // Four tiers, the lowest first; each has a light side, a dark side and snow along its edge.
  for (let i = 0; i < 4; i++) {
    const y0 = -h * (0.06 + i * 0.205);
    const half = w * (1 - i * 0.215);
    const top = y0 - h * (0.36 - i * 0.02);
    const side = (dir: number) => {
      ctx.beginPath();
      ctx.moveTo(0, top);
      ctx.quadraticCurveTo(dir * half * 0.36, y0 - h * 0.12, dir * half, y0);
      ctx.quadraticCurveTo(dir * half * 0.5, y0 + h * 0.045, 0, y0 + h * 0.03);
      ctx.closePath();
    };
    ctx.fillStyle = pale ? '#41657A' : night ? '#1A5250' : '#12363E';
    side(-1);
    ctx.fill();
    ctx.fillStyle = pale ? '#557B8F' : night ? '#296F67' : '#1D4C50';
    side(1);
    ctx.fill();
    ctx.fillStyle = WINTER.snow;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * half, y0);
      ctx.quadraticCurveTo(dir * half * 0.5, y0 + h * 0.045, dir * half * 0.16, y0 + h * 0.034);
      ctx.quadraticCurveTo(dir * half * 0.55, y0 + h * 0.012, dir * half * 0.62, y0 - h * 0.052);
      ctx.quadraticCurveTo(dir * half * 0.8, y0 - h * 0.02, dir * half, y0);
      ctx.fill();
    }
  }
  const r = Math.max(1.5, h * (night ? 0.034 : 0.024));
  const lit = Math.min(n, LAMPS);
  SPOTS.forEach(([px, py], i) => {
    const cx = px * w;
    const cy = -h * (0.04 + py);
    if (i >= lit) {
      ctx.globalAlpha = 0.35 * dim;
      ctx.fillStyle = '#BFD2DC';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.6, 0, 7);
      ctx.fill();
      return;
    }
    const k = i - (lit - fresh); // this flight's lamps light one after another
    const u = k < 0 ? 1 : clamp((at - 0.15 - k * 0.14) / 0.3, 0, 1);
    if (u <= 0) return;
    const pop = 1 + 1.3 * u * (1 - u) * 4 * (k < 0 ? 0 : 1);
    ctx.fillStyle = '#FFC53D';
    for (const [q, a] of [[2.7, 0.13], [1.8, 0.26]]) {
      ctx.globalAlpha = a * u * dim;
      ctx.beginPath();
      ctx.arc(cx, cy, r * q * pop, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = u * dim;
    ctx.fillStyle = '#FFE68A';
    ctx.beginPath();
    ctx.arc(cx, cy, r * pop, 0, 7);
    ctx.fill();
  });
  // The star on top: only an outline until the tree is finished.
  const done = n >= LAMPS;
  const R = h * 0.075;
  ctx.translate(0, -h * 1.03);
  if (done) {
    ctx.fillStyle = '#FFD84A';
    for (const [q, a] of [[2.6, 0.12], [1.7, 0.22]]) {
      ctx.globalAlpha = a * dim;
      ctx.beginPath();
      ctx.arc(0, 0, R * q, 0, 7);
      ctx.fill();
    }
  }
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? R * 0.46 : R;
    ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.globalAlpha = (done ? 1 : 0.95) * dim;
  ctx.strokeStyle = done ? '#FFF3C0' : '#DCE8F5';
  ctx.lineWidth = Math.max(1, h * 0.01);
  if (done) ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** A few plain firs, far away. */
export function drawFir(ctx: Ctx, x: number, y: number, h: number) {
  ctx.fillStyle = '#3C4A80';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const b = y - h * i * 0.27;
    const half = h * (0.27 - i * 0.06);
    ctx.moveTo(x - half, b);
    ctx.lineTo(x, b - h * 0.46);
    ctx.lineTo(x + half, b);
  }
  ctx.fill();
}

/** Falling snow in a box; still with reduced motion. */
export function drawSnow(ctx: Ctx, x0: number, y0: number, w: number, h: number, t: number, count: number, size = 1) {
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < count; i++) {
    const a = (i * 0.61803) % 1;
    const b = (i * 0.35417 + 0.13) % 1;
    const near = 0.5 + 0.5 * ((i * 0.77) % 1);
    const y = (b * h + t * 42 * near * size) % h;
    const x = (a * w + Math.sin(t * 0.7 + i) * 9 * size + w) % w;
    ctx.globalAlpha = 0.35 + 0.45 * near;
    ctx.beginPath();
    ctx.arc(x0 + x, y0 + y, (0.8 + 1.5 * near) * size, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
