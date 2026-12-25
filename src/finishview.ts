// The finishable Daily cave on the canvas: stars, the mark of today's best try, daylight and the flight out
// (docs/three-modes-plan.md, section 1). Drawing only: nothing here changes the cave, the physics or the score.
import { ESCAPE, clamp } from './config';
import type { Seg } from './cave';
import type { Game } from './game';
import { curveBack, curveTo } from './smooth';
import { daylightM } from './escape';
import { t } from './i18n';
import { WINTER, drawFir, drawSnow, drawTree, friend, lamps, newLamps, season, treeLines } from './season';

const PX = 20; // world units per metre
/** How deep the daylight reaches into the cave. */
const glowFor = (g: Game) => daylightM(g.finishM) * PX;
const exitX = (g: Game) => g.finishM * PX;
export const STAR = '#FFE27A';

/** What the renderer knows about this frame. */
export interface View {
  ctx: CanvasRenderingContext2D;
  scale: number;
  x0: number; // world units: left and right edge, top and bottom of the screen
  x1: number;
  y0: number;
  y1: number;
  calm: boolean;
}

/** A five-pointed star path around the current origin. */
export function starPath(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.46 : r;
    ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  ctx.closePath();
}

/** Ceiling and floor height at x (rocks left out). */
function wallsAt(segs: Seg[], x: number): [number, number] | null {
  let c: number | null = null;
  let f: number | null = null;
  for (const s of segs) {
    if (s.kind === 'spike' || s.minX > x || s.maxX < x) continue;
    const y = s.y1 + ((s.y2 - s.y1) * (x - s.x1)) / (s.x2 - s.x1 || 1);
    if (s.kind === 'ceiling') c = y;
    else f = y;
  }
  return c === null || f === null ? null : [c, f];
}

/** Seconds since the bat got out, or -1. */
const outFor = (g: Game) => (g.escaped ? g.time - g.deadAt : -1);

/** How far the bat has flown on since it got out: full speed, then slower and slower. */
export const flownOut = (g: Game) => {
  const t0 = Math.max(0, outFor(g));
  return g.speed * (Math.min(t0, 0.9) + (t0 > 0.9 ? (1 - Math.exp(-(t0 - 0.9) * 1.4)) / 1.4 : 0));
};

/** Under the walls: daylight falls into the last stretch. Rocks stand black against it, so none is hidden by the light. */
export function drawDaylight(v: View, g: Game) {
  const EXIT = exitX(g);
  const GLOW = glowFor(g);
  if (v.x1 < EXIT - GLOW || v.x0 > EXIT) return;
  const { ctx } = v;
  const list = (kind: Seg['kind']) => g.cave.segs.filter((s) => s.kind === kind && s.minX < EXIT + 40 && s.maxX > EXIT - GLOW && s.maxX > v.x0 - 40 && s.minX < v.x1 + 40);
  const ceil = list('ceiling');
  const floor = list('floor');
  if (!ceil.length || !floor.length) return;
  const strong = 0.96; // the same colour as the sky beside it (drawOutside), so the mouth has no edge
  const gr = ctx.createLinearGradient(EXIT - GLOW, 0, EXIT, 0);
  for (const u of [0, 0.25, 0.5, 0.7, 0.85, 1]) gr.addColorStop(u, `rgba(255,226,176,${(strong * (Math.pow(u, 4) * 0.8 + u * 0.2)).toFixed(3)})`);
  ctx.globalAlpha = 1;
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.moveTo(ceil[0].x1, ceil[0].y1);
  for (const s of ceil) curveTo(ctx, s);
  const last = floor[floor.length - 1];
  ctx.lineTo(last.x2, last.y2);
  for (let i = floor.length - 1; i >= 0; i--) curveBack(ctx, floor[i]);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#000';
  const seen = new Set<unknown>();
  for (const s of g.cave.segs) {
    if (!s.feat || seen.has(s.feat) || s.maxX < v.x0 - 40 || s.minX > v.x1 + 40 || s.minX < EXIT - GLOW - 200 || s.minX > EXIT) continue;
    seen.add(s.feat);
    const p = s.feat.parts;
    ctx.beginPath();
    ctx.moveTo(p[0].x1, p[0].y1);
    for (const q of p) curveTo(ctx, q);
    const into = s.feat.top ? -40 : 40; // down into the wall, so no light shows under its foot
    ctx.lineTo(p[p.length - 1].x2, p[p.length - 1].y2 + into);
    ctx.lineTo(p[0].x1, p[0].y1 + into);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Over the walls: everything past the way out is morning. */
/** Snow on a hill; far firs on the back one, the player's own tree on the front one. */
function winterHill(v: View, g: Game, hill: (x: number) => number, front: boolean, right: number) {
  const { ctx } = v;
  const w = v.x1 - v.x0;
  const tall = v.y1 - v.y0 > w;
  if (front) {
    const low = ctx.createLinearGradient(0, hill(v.x0) - 20, 0, v.y1);
    low.addColorStop(0, WINTER.near);
    low.addColorStop(1, WINTER.low);
    ctx.fillStyle = low;
    ctx.fill();
  }
  // How far the view still slides before it rests: the trees come along with their hill.
  const rest = g.speed * (0.9 + 1 / 1.4) - flownOut(g);
  if (!front) for (const [at, h] of [[0.08, 30], [0.13, 40], [0.93, 36], [0.985, 28]]) drawFir(ctx, v.x0 + w * at + rest * 0.25, hill(v.x0 + w * at + rest * 0.25) + 3, h);
  ctx.strokeStyle = WINTER.snow;
  ctx.lineWidth = front ? 5 : 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = v.x0 - 10; x <= right + 20; x += 6) ctx.lineTo(x, hill(x));
  ctx.stroke();
  if (!front || g.mode === 'home') return; // the holiday tree belongs to the Daily
  const k = ctx.getTransform().a / Math.min(window.devicePixelRatio || 1, 2); // CSS px per world unit
  const low = !tall && (v.y1 - v.y0) * k < 500; // a phone on its side: the card leaves only a strip on the left
  const x = v.x0 + (low ? 58 / k : w * (tall ? 0.76 : 0.31)) + rest * 0.65;
  const h = low ? 125 / k : tall ? Math.min(150, w * 0.42) : 150;
  if (friend && !low) {
    // Smaller, further back and a little dimmer: the player's own tree and the score come first.
    const fx = x - h * 0.61;
    drawTree(ctx, fx, hill(fx) + 3, h * 0.78, friend.lamps, { pale: true });
    ctx.font = `600 ${tall ? 11 : 13}px "Chakra Petch", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(t('{name} had {n}', { name: friend.name, n: friend.lamps }), fx, hill(fx) + (tall ? 18 : 22), h * 0.62);
  }
  drawTree(ctx, x, hill(x) + 5, h, lamps(), { fresh: newLamps(), at: v.calm ? 9 : outFor(g) - ESCAPE.showS });
  const [line, sub] = treeLines(g.day);
  const short = tall && (v.y1 - v.y0) * k < 640; // small phones: the card reaches the hill, the text goes above it
  const size = low ? 14 / k : tall ? 16 : 18;
  const [tx, ty] = low ? [v.x0 + 14 / k, v.y1 - 40 / k] : short ? [v.x0 + 12 / k, hill(v.x0 + 60) - 62] : tall ? [v.x0 + 20, hill(v.x0 + 60) + 24] : [x - 60, hill(x) + 58];
  ctx.textAlign = 'left';
  ctx.globalAlpha = !g.escaped ? 0 : v.calm ? 1 : clamp((outFor(g) - ESCAPE.showS) / 0.3, 0, 1);
  const font = (q: number) => `700 ${q}px "Chakra Petch", system-ui, sans-serif`;
  ctx.textBaseline = 'alphabetic';
  ctx.font = font(size);
  const wide = Math.max(ctx.measureText(line).width, ctx.measureText(sub).width * 0.93);
  ctx.fillStyle = 'rgba(6,14,38,.5)';
  ctx.beginPath();
  ctx.roundRect(tx - size * 0.6, ty - size * 1.2, wide + size * 1.2, size * (sub ? 2.95 : 1.75), size * 0.6);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(line, tx, ty);
  ctx.font = font(size * 0.93);
  ctx.fillStyle = '#FFE68A';
  ctx.fillText(sub, tx, ty + size * 1.25);
  ctx.globalAlpha = 1;
}

export function drawOutside(v: View, g: Game) {
  const EXIT = exitX(g);
  if (v.x1 < EXIT - 10) return;
  const w = wallsAt(g.cave.segs, EXIT - 1);
  if (!w) return;
  const { ctx } = v;
  const [c, f] = w;
  const right = v.x1 + 20;
  const top = v.y0 - 20;
  const low = v.y1 + 20;
  ctx.save();
  // The cave mouth opens upwards and downwards.
  ctx.beginPath();
  ctx.moveTo(EXIT, c);
  // Rounded rock: bulges that grow with the distance from the mouth.
  const edge = (d: number) => 70 * (1 - Math.exp(-d / 55)) + d * 0.22 + 9 * Math.sin(d / 23) * Math.min(1, d / 40);
  for (let y = c; y > top - 12; y -= 12) ctx.lineTo(EXIT + edge(c - y), y);
  ctx.lineTo(Math.max(right, EXIT + 500), top - 12);
  ctx.lineTo(Math.max(right, EXIT + 500), low + 12);
  for (let y = low + 12 - ((low + 12 - f) % 12); y > f; y -= 12) ctx.lineTo(EXIT + edge((y - f) * 1.15), y);
  ctx.lineTo(EXIT, f);
  ctx.closePath();
  ctx.globalAlpha = 1;
  const H = v.y1 - v.y0;
  const at = (u: number) => v.y0 + H * u;
  // Winter on a tall screen: the horizon stands above the result card, so the hill with the tree shows.
  const hz = season && H > v.x1 - v.x0 ? 0.5 : 1;
  const sky = ctx.createLinearGradient(0, v.y0, 0, v.y1);
  sky.addColorStop(0, '#1B4F8F');
  sky.addColorStop(0.34 * hz, '#6A7FB8');
  sky.addColorStop(0.52 * hz, '#F0A079');
  sky.addColorStop(0.68 * hz, '#FFDFA0');
  sky.addColorStop(1, '#FFDFA0');
  ctx.fillStyle = sky;
  ctx.fill();
  ctx.clip();
  // The sun, just over the hills.
  const sunX = Math.max(EXIT + 150, v.x0 + (v.x1 - v.x0) * 0.72);
  const sunY = at(0.63 * hz);
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 210);
  halo.addColorStop(0, 'rgba(255,250,225,1)');
  halo.addColorStop(0.18, 'rgba(255,244,200,0.75)');
  halo.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 210, sunY - 210, 420, 420);
  // Two rows of hills; the far one moves less.
  for (const [base, high, drift, color] of [[0.7 * hz, 26, 0.75, season ? WINTER.far : '#7C6F86'], [0.8 * hz, 34, 0.35, season ? WINTER.near : '#2B4A55']] as const) {
    const off = v.x0 * drift;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(v.x0 - 10, v.y1 + 40);
    const hill = (x: number) => at(base) - high * (0.5 + 0.5 * Math.sin((x - off) / 95)) - high * 0.5 * Math.sin((x - off) / 41 + 1.3);
    for (let x = v.x0 - 10; x <= right + 20; x += 12) ctx.lineTo(x, hill(x));
    ctx.lineTo(right + 20, v.y1 + 40);
    ctx.closePath();
    ctx.fill();
    if (season) winterHill(v, g, hill, drift < 0.5, right);
  }
  if (season) drawSnow(ctx, v.x0, v.y0, v.x1 - v.x0, H, v.calm ? 0 : g.time, 46, 1);
  const haze = ctx.createLinearGradient(EXIT, 0, EXIT + 190, 0);
  haze.addColorStop(0, 'rgba(245,217,169,1)');
  haze.addColorStop(1, 'rgba(245,217,169,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(EXIT, top - 20, 190, low - top + 40);
  ctx.restore();
  // The glow in the mouth: brightest where the cave ends, so there is no seam between the light and the sky.
  const my = (c + f) / 2;
  const glow = ctx.createRadialGradient(EXIT, my, 0, EXIT, my, 260);
  glow.addColorStop(0, 'rgba(255,240,205,0.8)');
  glow.addColorStop(0.35, 'rgba(255,226,170,0.4)');
  glow.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(EXIT - 260, my - 260, 520, 520);
  // A rock that reaches over the mouth ends there: close its outline.
  for (const top of [true, false]) {
    const ys = g.cave.segs
      .filter((s) => s.kind === 'spike' && s.feat?.top === top && s.minX < EXIT && s.maxX > EXIT)
      .map((s) => s.y1 + ((s.y2 - s.y1) * (EXIT - s.x1)) / (s.x2 - s.x1 || 1));
    if (!ys.length) continue;
    ctx.strokeStyle = '#FF3DCB';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(EXIT, top ? c : f);
    ctx.lineTo(EXIT, top ? Math.max(...ys) : Math.min(...ys));
    ctx.stroke();
  }
}

/** A checkpoint: a diamond. */
function gatePath(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.3);
  ctx.lineTo(r, 0);
  ctx.lineTo(0, r * 1.3);
  ctx.lineTo(-r, 0);
  ctx.closePath();
}
/** The checkpoints, the diamond at the way out and the mark of today's farthest try. */
export function drawMarks(v: View, g: Game, before: { m: number; out: boolean }, gotAt: number[]) {
  const { ctx, scale } = v;
  if (!before.out && before.m >= 40 && g.phase === 'run') {
    const x = before.m * PX;
    const w = x > v.x0 && x < v.x1 ? wallsAt(g.cave.segs, x) : null;
    if (w) {
      ctx.strokeStyle = '#39FF14'; // the colour of NEW BEST
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 2.5 / scale;
      ctx.setLineDash([5, 9]);
      ctx.beginPath();
      ctx.moveTo(x, w[0] + 6);
      ctx.lineTo(x, w[1] - 6);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.font = `700 ${16 / scale}px "Chakra Petch", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = t('BEST');
      const half = ctx.measureText(label).width / 2 + 6 / scale;
      ctx.fillStyle = '#000';
      ctx.fillRect(x - half, w[0] + 8, half * 2, 24 / scale);
      ctx.fillStyle = '#39FF14';
      ctx.fillText(label, x, w[0] + 8 + 12 / scale);
    }
  }
  [...g.marks, g.finishM].forEach((m, i) => {
    const x = m * PX;
    if (x < v.x0 - 80 || x > v.x1 + 80) return;
    const w = wallsAt(g.cave.segs, x - 1);
    if (!w) return;
    const y = (w[0] + w[1]) / 2;
    const got = g.gates > i;
    const last = m === g.finishM;
    const shape = () => gatePath(ctx, last ? 14 : 11); // none is a star: stars come from the score
    const since = got ? g.time - (gotAt[i] ?? -9) : 0;
    ctx.save();
    ctx.translate(x, y);
    if (got) {
      // Flown through: it bursts into a ring and is gone (the crash card keeps it).
      const u = since / 0.45;
      if (u < 1) {
        ctx.strokeStyle = ctx.fillStyle = STAR;
        ctx.globalAlpha = 1 - u;
        ctx.lineWidth = 3 / scale;
        ctx.beginPath();
        ctx.arc(0, 0, 14 + (v.calm ? 0 : 50 * (1 - (1 - u) * (1 - u))), 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      const old = before.out || before.m >= m;
      const glow = v.calm ? 1 : 0.85 + 0.15 * Math.sin(g.time * 3);
      shape();
      ctx.lineJoin = 'round';
      if (old) {
        // Already earned today: only an outline.
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = STAR;
        ctx.lineWidth = 2 / scale;
        ctx.stroke();
      } else {
        ctx.globalAlpha = 0.22 * glow;
        ctx.strokeStyle = STAR;
        ctx.lineWidth = 12;
        ctx.stroke();
        ctx.globalAlpha = 1;
        if (last) {
          ctx.strokeStyle = '#2A1C00'; // dark edge: this one hangs in the light
          ctx.lineWidth = 5;
          ctx.stroke();
        }
        ctx.fillStyle = STAR;
        ctx.fill();
      }
    }
    ctx.restore();
  });
  ctx.globalAlpha = 1;
}

/** While the bat flies out: the run's stars land one by one, the missing ones stay hollow (CSS px, centred at x). `at`: seconds since. */
export function drawBigStars(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, at: number, n: number, calm: boolean) {
  for (let i = 0; i < 3; i++) {
    const on = i < n;
    const u = calm ? 1 : clamp((at - 0.15 - (on ? i * 0.2 : 0)) / 0.3, 0, 1);
    if (u <= 0) continue;
    ctx.save();
    ctx.translate(x + (i - 1) * r * 2.5, y);
    ctx.globalAlpha = u;
    starPath(ctx, r * (on ? 1 + 1.6 * (1 - u) * (1 - u) : 1));
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000';
    ctx.stroke();
    ctx.fillStyle = on ? STAR : 'rgba(0,8,12,.55)';
    ctx.fill();
    ctx.restore();
  }
}

/** Today's stars, small, in the corner of the screen (CSS px), right-aligned at x. */
export function drawStarCount(ctx: CanvasRenderingContext2D, x: number, y: number, n: number) {
  for (let i = 0; i < 3; i++) {
    const on = i < n;
    ctx.save();
    ctx.translate(x - 9 - (2 - i) * 22, y + 9);
    starPath(ctx, 8);
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = on ? STAR : 'rgba(255,255,255,.55)';
    ctx.fillStyle = on ? STAR : 'rgba(0,0,0,.5)';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
