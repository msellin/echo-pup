import { CFG, clamp } from './config';
import { Seg, distPS } from './cave';
import { Game } from './game';
import { ARROW, ROTATE_HINT, TAGLINE, TAGLINES } from './variant';

// Palette and timings: docs/design.md, upgraded per docs/visual-review.md (items noted as V1..V13).
const COL = {
  wall: '#00F5FF',
  wallMemory: '#1E6BFF', // V3: memory fades to deep blue
  spike: '#FF3DCB', // V2: hazards in hot magenta
  rock: '#00303A', // V4: filled rock behind revealed walls
  rockFill: '#3A0A2E', // polish: lit rocks are filled, with magenta hatching for colour-blind players
  rockFatal: '#4A0A18',
  flash: '#E8FFFF', // V1: contact flash
  player: '#FFF04D',
  ring: '#CFFFFF',
  death: '#FF2D55',
  wing: '#FF9F1C', // amber: used only on the bat, so it never mixes with wall/hazard colours
  hud: '#FFFFFF',
  hud2: '#9AA4AD',
  green: '#39FF14',
};
const LEVELS = 10;
const POOLS = 12; // pings whose light pool the renderer remembers (the game only keeps a ring while it travels)

// Type system (docs/design.md §4b): one display font, Chakra Petch 600/700, inlined by build.mjs; sizes from the scale
// 12 / 14 / 16 / 20 / 28 / 40 / 64 (the CSS variables --fs-*). The fallbacks cover the first frames before it loads.
const FONT = (px: number, w = 700) => `${w} ${px}px "Chakra Petch", system-ui, -apple-system, "Segoe UI", sans-serif`;

function hex(c: string): [number, number, number] {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function mix(a: string, b: string, t: number): string {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
}

interface Mote {
  x: number;
  y: number;
  lit: number;
}

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  dpr = 1;
  cssW = 0;
  cssH = 0;
  scale = 1;
  viewW = 0;
  offY = 0;
  frac = CFG.playerScreenFrac;
  safeTop = 0;
  safeBottom = 0;
  private camX = 0; // last frame's camera, for placing the death panel beside the fatal rock
  safeRight = 0;
  safeLeft = 0;
  private calm = false; // prefers-reduced-motion: no shake, no pulsing, softer flashes
  private motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  private prevBest = 0; // best before the current run (g.best already includes the score once dead)
  private walls: Seg[][] = Array.from({ length: LEVELS + 1 }, () => []);
  private spikes: Seg[][] = Array.from({ length: LEVELS + 1 }, () => []);
  private flashes: Seg[] = [];
  private wallColors: string[] = [];
  private vignette: HTMLCanvasElement | null = null;
  private title: HTMLCanvasElement | null = null;
  // Light pools behind the walls: one per ping, oldest first. Objects and gradients are reused every frame.
  private pools = Array.from({ length: POOLS }, () => ({ x: 0, y: 0, t0: -Infinity }));
  private poolGrads: CanvasGradient[] = [];
  private endGrad: CanvasGradient | null = null; // clear -> black over one unit, for where the lit wall stops
  private poolsFor: unknown = null;
  private lastPoolId = 0;
  private trail: [number, number][] = [];
  private motes: Mote[] = [];
  private motesFor: unknown = null;
  private digitW = 0;
  rankLine = ''; // set by the leaderboard after a score is accepted
  /** Bottom of the challenge pill (CSS px, 0 when hidden): the title moves down to clear it. */
  titleTop = 0;
  /** Seconds left of the resume countdown after a paused tap (set by main). */
  resumeIn = 0;
  /** Today's challenge target from a friend's link (set by main from groups.ts), shown on the daily death panel. */
  challenge: () => { name: string; score: number } | null = () => null;
  /** First-run rescue is slowing the clock (set by main): show the prompt. */
  rescue = false;
  statsNotice = false; // set by main.ts; the notice itself is in the HTML now
  ticketWait: () => boolean = () => false; // a ranked cave is being fetched
  // Player position interpolated between the last two physics steps (smooth on 144 Hz screens).
  private ix = 0;
  private iy = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssW = window.innerWidth;
    this.cssH = window.innerHeight;
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    this.canvas.style.width = this.cssW + 'px';
    this.canvas.style.height = this.cssH + 'px';
    // Portrait: show a narrower slice of world so the cave fills more of a tall screen.
    const portrait = this.cssH > this.cssW;
    const minW = portrait ? CFG.minViewWPortrait : CFG.minViewW;
    this.frac = portrait ? CFG.playerScreenFracPortrait : CFG.playerScreenFrac;
    this.scale = Math.min(this.cssH / CFG.worldH, this.cssW / minW);
    this.viewW = this.cssW / this.scale;
    this.offY = (this.cssH - CFG.worldH * this.scale) / 2;
    const cs = getComputedStyle(document.documentElement);
    this.safeTop = parseFloat(cs.getPropertyValue('--sat')) || 0;
    this.safeRight = parseFloat(cs.getPropertyValue('--sar')) || 0;
    this.safeBottom = parseFloat(cs.getPropertyValue('--sab')) || 0;
    this.safeLeft = parseFloat(cs.getPropertyValue('--sal')) || 0;
    this.buildCaches();
  }

  private buildCaches() {
    this.wallColors = [];
    for (let l = 0; l <= LEVELS; l++) {
      const a = l / LEVELS;
      this.wallColors.push(mix(COL.wallMemory, COL.wall, clamp((a - CFG.memory) / (1 - CFG.memory), 0, 1)));
    }
    // One radial gradient per brightness level, on a unit circle: translate + scale places it at a ping. The colour is
    // already dimmed (opaque at the centre), so overlapping pools blend into each other and never add up to brighter.
    const rock = hex(COL.rock);
    this.poolGrads = [];
    for (let l = 0; l <= LEVELS; l++) {
      const c = rock.map((v) => Math.round(v * 0.9 * (l / LEVELS))).join(',');
      const gr = this.ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, `rgba(${c},1)`);
      gr.addColorStop(0.7, `rgba(${c},1)`); // falloff over the last 30% of the ping radius
      gr.addColorStop(0.85, `rgba(${c},0.6)`);
      gr.addColorStop(1, `rgba(${c},0)`);
      this.poolGrads.push(gr);
    }
    this.endGrad = this.ctx.createLinearGradient(0, 0, 1, 0);
    this.endGrad.addColorStop(0, 'rgba(0,0,0,0)');
    this.endGrad.addColorStop(1, 'rgba(0,0,0,1)');
    // V9 vignette, pre-rendered once per resize.
    const W = Math.round(this.cssW * this.dpr);
    const H = Math.round(this.cssH * this.dpr);
    const v = document.createElement('canvas');
    v.width = W;
    v.height = H;
    const vc = v.getContext('2d')!;
    const diag = Math.hypot(W, H) / 2;
    const gr = vc.createRadialGradient(W / 2, H / 2, diag * 0.55, W / 2, H / 2, diag);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.55)');
    vc.fillStyle = gr;
    vc.fillRect(0, 0, W, H);
    this.vignette = v;
    // V5 title, pre-rendered with letter spacing and glow.
    const px = (this.cssH > this.cssW ? 56 : 72) * this.dpr;
    const t = document.createElement('canvas');
    const tc = t.getContext('2d')!;
    tc.font = FONT(px, 800);
    const letters = 'ECHO PUP'.split('');
    const sp = px * 0.18;
    const widths = letters.map((ch) => tc.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + sp * (letters.length - 1);
    t.width = Math.ceil(total + 24 * this.dpr);
    t.height = Math.ceil(px * 1.4);
    tc.font = FONT(px, 800);
    tc.textBaseline = 'middle';
    tc.lineJoin = 'round';
    for (const pass of [0, 1]) {
      let x = 12 * this.dpr;
      letters.forEach((ch, i) => {
        if (pass === 0) {
          tc.globalAlpha = 0.25;
          tc.strokeStyle = COL.wall;
          tc.lineWidth = 6 * this.dpr;
          tc.strokeText(ch, x, t.height / 2);
        } else {
          tc.globalAlpha = 1;
          tc.fillStyle = COL.wall;
          tc.fillText(ch, x, t.height / 2);
        }
        x += widths[i] + sp;
      });
    }
    this.title = t;
    this.ctx.font = FONT(this.cssH > this.cssW ? 32 : 36);
    this.digitW = this.ctx.measureText('0').width;
  }

  private memoryOf(s: Seg) {
    return s.kind === 'spike' ? CFG.spikeMemory : CFG.memory;
  }

  private brightness(g: Game, s: Seg): number {
    if (g.phase === 'dead') return 1; // show what killed you
    let b = 0;
    if (s.revealedAt >= 0) {
      const age = g.time - s.revealedAt;
      const mem = this.memoryOf(s);
      b = age < CFG.fullBrightS ? 1 : 1 - (1 - mem) * Math.min(1, (age - CFG.fullBrightS) / CFG.fadeS);
    }
    const lit = CFG.ambientR;
    if (s.maxX > this.ix - lit && s.minX < this.ix + lit) {
      const d = distPS(this.ix, this.iy, s);
      if (d < lit) b = Math.max(b, clamp((lit - d) / 10, 0, 1));
    }
    return b;
  }

  draw(g: Game, alpha = 1) {
    const live = g.phase === 'run' && !g.paused;
    this.ix = live ? g.prevPx + (g.px - g.prevPx) * alpha : g.px;
    this.iy = live ? g.prevPy + (g.py - g.prevPy) * alpha : g.py;
    this.calm = !!this.motionQuery?.matches;
    this.beginTransitions(g);
    if (g.phase !== 'dead') this.prevBest = g.best.score;
    const ctx = this.ctx;
    const dpr = this.dpr;
    const sc = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const camX = this.ix - this.viewW * this.frac;
    this.camX = camX;
    // V10 shake: ±9 px over 180 ms, ease-out-cubic, after an 80 ms hit-stop.
    let shake = 0;
    const since = g.time - g.deadAt;
    if (!this.calm && g.phase === 'dead' && since < 0.26) shake = 9 * Math.pow(1 - clamp((since - 0.08) / 0.18, 0, 1), 3);
    const sx = shake ? (Math.random() * 2 - 1) * shake : 0;
    const sy = shake ? (Math.random() * 2 - 1) * shake : 0;
    const k = dpr * sc;
    ctx.setTransform(k, 0, 0, k, (-camX * sc + sx) * dpr, (this.offY + sy) * dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    this.drawDust(g, camX);

    // Sort visible segments into brightness buckets.
    for (const b of this.walls) b.length = 0;
    for (const b of this.spikes) b.length = 0;
    this.flashes.length = 0;
    const x0 = camX - 20;
    const x1 = camX + this.viewW + 20;
    for (const s of g.cave.segs) {
      if (s.maxX < x0 || s.minX > x1 || s === g.hitSeg) continue;
      const b = this.brightness(g, s);
      if (b < 0.02) continue;
      (s.kind === 'spike' ? this.spikes : this.walls)[Math.min(LEVELS, Math.ceil(b * LEVELS))].push(s);
      if (g.phase !== 'dead' && s.revealedAt >= 0 && g.time - s.revealedAt < 0.09) this.flashes.push(s);
    }

    this.drawLight(g);

    // Filled rocks: each lit rock is a dark magenta shape with fine 45° hatching, so it reads as a solid thing and
    // colour-blind players can tell it from a wall by texture. The rock that killed you turns dark red.
    const feats = new Map<NonNullable<Seg['feat']>, number>();
    for (let lvl = 1; lvl <= LEVELS; lvl++)
      for (const s of this.spikes[lvl]) if (s.feat && (feats.get(s.feat) ?? 0) < lvl) feats.set(s.feat, lvl);
    const fatal = g.hitSeg?.feat;
    if (fatal) feats.set(fatal, LEVELS);
    for (const [f, lvl] of feats) this.fillRock(g, f, (lvl / LEVELS) * 0.85, f === fatal);

    // Wall outlines: glow then core, colour shifting cyan -> deep blue as they fade (V3).
    for (let lvl = 1; lvl <= LEVELS; lvl++) {
      const list = this.walls[lvl];
      if (!list.length) continue;
      const a = lvl / LEVELS;
      ctx.strokeStyle = this.wallColors[lvl];
      this.path(list);
      const glow = (0.25 * (a - CFG.memory)) / (1 - CFG.memory);
      if (glow > 0.01) {
        ctx.globalAlpha = glow;
        ctx.lineWidth = 9 / sc;
        ctx.stroke();
      }
      ctx.globalAlpha = a;
      ctx.lineWidth = (a <= CFG.memory + 0.05 ? 2.5 : 3) / sc;
      ctx.stroke();
    }
    // V2 hazards: magenta, thicker, remembered longer.
    ctx.strokeStyle = COL.spike;
    for (let lvl = 1; lvl <= LEVELS; lvl++) {
      const list = this.spikes[lvl];
      if (!list.length) continue;
      const a = lvl / LEVELS;
      this.path(list);
      const glow = (0.3 * (a - CFG.spikeMemory)) / (1 - CFG.spikeMemory);
      if (glow > 0.01) {
        ctx.globalAlpha = glow;
        ctx.lineWidth = 11 / sc;
        ctx.stroke();
      }
      ctx.globalAlpha = a;
      ctx.lineWidth = 3.5 / sc;
      ctx.stroke();
    }
    // V1 contact flash: the moment the ring touches a wall.
    ctx.strokeStyle = COL.flash;
    ctx.lineWidth = 4.5 / sc;
    for (const s of this.flashes) {
      const u = (g.time - s.revealedAt) / 0.09;
      ctx.globalAlpha = (this.calm ? 0.3 : 1) * (1 - u) * (1 - u);
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }

    if (g.hitSeg) {
      const parts = g.hitSeg.feat ? g.hitSeg.feat.parts : [g.hitSeg];
      ctx.strokeStyle = COL.death;
      this.path(parts);
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 12 / sc;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 4 / sc;
      ctx.stroke();
    }

    this.drawRings(g);
    this.drawTrail(g);
    this.drawPlayer(g);

    // V9 vignette over the world, under the HUD.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (this.vignette) ctx.drawImage(this.vignette, 0, 0);
    if (g.phase === 'dead' && since < 0.38) {
      // Death: a red vignette that fades over 300 ms after the hit-stop.
      const W = this.canvas.width;
      const H = this.canvas.height;
      const d = Math.hypot(W, H) / 2;
      const rg = ctx.createRadialGradient(W / 2, H / 2, d * 0.35, W / 2, H / 2, d);
      rg.addColorStop(0, 'rgba(255,45,85,0)');
      rg.addColorStop(1, 'rgba(255,45,85,1)');
      ctx.fillStyle = rg;
      ctx.globalAlpha = 0.22 * (1 - clamp((since - 0.08) / 0.3, 0, 1)) * (this.calm ? 0.6 : 1);
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawHud(g);
    this.drawTransitions(g);
  }

  /** V4 rock mass behind the revealed walls (spikes stay outline-only), lit in a round pool around each ping, so the
   *  light ends in a soft circle. Only the fill fades: the outlines drawn afterwards are unaffected. */
  private drawLight(g: Game) {
    const ctx = this.ctx;
    if (this.poolsFor !== g.cave) {
      this.poolsFor = g.cave;
      for (const p of this.pools) p.t0 = -Infinity;
    }
    for (const ring of g.rings) {
      if (ring.id <= this.lastPoolId) continue;
      this.lastPoolId = ring.id;
      const p = this.pools.shift()!;
      p.x = ring.cx;
      // Halfway to mid-cave: pings are mostly fired low, and centred on the bat the ceiling rock would stay unlit.
      p.y = (ring.cy + CFG.worldH / 2) / 2;
      p.t0 = ring.t0;
      this.pools.push(p);
    }

    // One path: every visible wall segment, filled out to the screen edge.
    const edgeTop = -this.offY / this.scale - 10;
    const edgeBot = CFG.worldH + this.offY / this.scale + 10;
    const quad = (s: Seg) => {
      const e = s.kind === 'ceiling' ? edgeTop : edgeBot;
      ctx.moveTo(s.x1 - 0.5, s.y1);
      ctx.lineTo(s.x2 + 0.5, s.y2);
      ctx.lineTo(s.x2 + 0.5, e);
      ctx.lineTo(s.x1 - 0.5, e);
      ctx.closePath();
    };
    ctx.beginPath();
    for (let lvl = 1; lvl <= LEVELS; lvl++) for (const s of this.walls[lvl]) quad(s);
    if (g.hitSeg && g.hitSeg.kind !== 'spike') quad(g.hitSeg);

    ctx.globalAlpha = 1;
    for (const p of this.pools) {
      const age = g.time - p.t0;
      if (age === Infinity) continue;
      const fade = Math.min(1, Math.max(0, age - CFG.fullBrightS) / CFG.fadeS);
      // The pool opens with the ring.
      const r = Math.min(CFG.pingRadius, 14 + CFG.ringSpeed * age);
      this.fillPool(p.x, p.y, r, Math.ceil((1 - (1 - CFG.memory) * fade) * LEVELS));
    }
    // Death: one wide pool around the crash, so what killed you stands in full light.
    if (g.phase === 'dead') this.fillPool(g.px, (g.py + CFG.worldH / 2) / 2, CFG.pingRadius * 1.5, LEVELS);
    else {
      this.softEnds('ceiling', edgeTop);
      this.softEnds('floor', edgeBot);
    }
  }

  /** Where the revealed wall stops, the pool would be cut off vertically: darken the last 100 world units of fill. */
  private softEnds(kind: Seg['kind'], edge: number) {
    let first: Seg | null = null;
    let last: Seg | null = null;
    for (let lvl = 1; lvl <= LEVELS; lvl++)
      for (const s of this.walls[lvl]) {
        if (s.kind !== kind) continue;
        if (!first || s.minX < first.minX) first = s;
        if (!last || s.maxX > last.maxX) last = s;
      }
    if (!first || !last) return;
    const ctx = this.ctx;
    const w = Math.min(100, (last.maxX - first.minX) / 2);
    ctx.fillStyle = this.endGrad!;
    for (const dir of [1, -1]) {
      const x = dir > 0 ? last.x2 : first.x1;
      const y = dir > 0 ? last.y2 : first.y1;
      ctx.save();
      ctx.translate(x - dir * w, 0);
      ctx.scale(dir * w, 1);
      ctx.fillRect(0, Math.min(y, edge), 1 + 1 / w, Math.abs(y - edge));
      ctx.restore();
    }
  }

  private fillPool(x: number, y: number, r: number, level: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r, r);
    ctx.fillStyle = this.poolGrads[level];
    ctx.fill();
    ctx.restore();
  }

  /** Fill one rock exactly between its outline and the wall it stands on (the wall's own vertices, walked back), so the
   *  fill never spills into the wall's rock mass or leaves a gap where the wall bends. */
  private fillRock(g: Game, f: NonNullable<Seg['feat']>, alpha: number, fatal: boolean) {
    const ctx = this.ctx;
    const sc = this.scale;
    const parts = f.parts;
    const x0 = parts[0].x1;
    const x1 = parts[parts.length - 1].x2;
    ctx.beginPath();
    ctx.moveTo(x0, parts[0].y1);
    let minY = parts[0].y1;
    let maxY = minY;
    for (const p of parts) {
      ctx.lineTo(p.x2, p.y2);
      minY = Math.min(minY, p.y2);
      maxY = Math.max(maxY, p.y2);
    }
    const kind = f.top ? 'ceiling' : 'floor';
    const back: [number, number][] = [];
    for (const w of g.cave.segs) {
      if (w.kind !== kind || w.maxX <= x0 || w.minX >= x1) continue;
      if (w.x1 > x0 && w.x1 < x1) back.push([w.x1, w.y1]);
      if (w.x2 > x0 && w.x2 < x1) back.push([w.x2, w.y2]);
    }
    back.sort((a, b) => b[0] - a[0]);
    let lastX = Infinity;
    for (const [x, y] of back) {
      if (x === lastX) continue;
      lastX = x;
      ctx.lineTo(x, y);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    ctx.closePath();
    const minX = x0;
    const maxX = x1;
    ctx.fillStyle = fatal ? COL.rockFatal : COL.rockFill;
    ctx.globalAlpha = fatal ? 0.9 : alpha;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const step = 6 / sc;
    const h = maxY - minY;
    ctx.beginPath();
    for (let x = minX - h; x <= maxX; x += step) {
      ctx.moveTo(x, maxY);
      ctx.lineTo(x + h, minY);
    }
    ctx.strokeStyle = fatal ? COL.death : COL.spike;
    ctx.globalAlpha = (fatal ? 0.9 : alpha) * 0.25;
    ctx.lineWidth = 1 / sc;
    ctx.stroke();
    ctx.restore();
  }

  private path(list: Seg[]) {
    const ctx = this.ctx;
    ctx.beginPath();
    for (const s of list) {
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
    }
  }

  // V8: faint world-space motes that flare when a ring front passes. A speed cue that reveals no geometry.
  private drawDust(g: Game, camX: number) {
    const ctx = this.ctx;
    if (this.motesFor !== g.cave) {
      this.motesFor = g.cave;
      this.motes = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random() * CFG.worldH, lit: -9 }));
    }
    const span = this.viewW + 40;
    ctx.fillStyle = '#9FEFFF';
    const s = 1.5 / this.scale;
    for (const m of this.motes) {
      const wx = camX - 20 + ((((m.x * span - camX * 0.6) % span) + span) % span);
      for (const r of g.rings) {
        if (r.r <= CFG.pingRadius && Math.abs(Math.hypot(wx - r.cx, m.y - r.cy) - r.r) < 12) m.lit = g.time;
      }
      const a = 0.04 + 0.46 * Math.max(0, 1 - (g.time - m.lit) / 0.6);
      ctx.globalAlpha = a;
      ctx.fillRect(wx, m.y, s, s);
    }
    ctx.globalAlpha = 1;
  }

  // V6: brighter ring with an echo ring behind it and a brief inner bloom.
  private drawRings(g: Game) {
    const ctx = this.ctx;
    const sc = this.scale;
    const R = CFG.pingRadius;
    ctx.strokeStyle = COL.ring;
    for (const ring of g.rings) {
      if (ring.r > R) continue;
      const f = ring.r / R;
      const r = Math.max(14, ring.r);
      const a = f < 0.6 ? 1 : 1 - (f - 0.6) / 0.4;
      const age = g.time - ring.t0;
      if (age < 0.1 && !this.calm) {
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = 0.06 * (1 - age / 0.1);
        ctx.beginPath();
        ctx.arc(ring.cx, ring.cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(ring.cx, ring.cy, r, 0, Math.PI * 2);
      ctx.globalAlpha = a * 0.18;
      ctx.lineWidth = 12 / sc;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.lineWidth = (4 - 2 * f) / sc;
      ctx.stroke();
      if (r > 50) {
        ctx.beginPath();
        ctx.arc(ring.cx, ring.cy, r - 36, 0, Math.PI * 2);
        ctx.globalAlpha = a * 0.35;
        ctx.lineWidth = 1.5 / sc;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // V7: short fading trail so speed and the arc of each hop read at a glance.
  private drawTrail(g: Game) {
    if (g.phase !== 'run') {
      this.trail.length = 0;
      return;
    }
    this.trail.push([this.ix, this.iy]);
    if (this.trail.length > 14) this.trail.shift();
    const n = this.trail.length;
    if (n < 3) return;
    const ctx = this.ctx;
    ctx.strokeStyle = g.mult >= 3 ? COL.green : COL.player;
    ctx.lineWidth = 2 / this.scale;
    const thirds = [0.08, 0.18, 0.32];
    for (let p = 0; p < 3; p++) {
      const a0 = Math.floor((p * (n - 1)) / 3);
      const a1 = Math.floor(((p + 1) * (n - 1)) / 3);
      ctx.globalAlpha = thirds[p];
      ctx.beginPath();
      ctx.moveTo(this.trail[a0][0], this.trail[a0][1]);
      for (let i = a0 + 1; i <= a1; i++) ctx.lineTo(this.trail[i][0], this.trail[i][1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private drawPlayer(g: Game) {
    const ctx = this.ctx;
    const sc = this.scale;
    if (g.phase === 'dead') {
      // V10 + polish: 80 ms hit-stop, then 28 shards, a red ring with a white one 120 ms behind it, and the bat
      // tumbling 540° as it falls away over 600 ms. Reduced motion: the red dot only (and the red vignette).
      const t = g.time - g.deadAt - 0.08;
      if (t < 0 || this.calm) {
        ctx.fillStyle = COL.death;
        ctx.globalAlpha = this.calm ? 0.8 : 1;
        ctx.beginPath();
        ctx.arc(this.ix, this.iy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        return;
      }
      if (t < 0.6 && !ARROW) {
        const v = t / 0.6;
        ctx.save();
        ctx.translate(this.ix + 40 * v, this.iy + 90 * v * v);
        ctx.rotate(3 * Math.PI * (1 - Math.pow(1 - v, 2)));
        ctx.globalAlpha = 1 - v;
        this.drawBat(g, 1, false);
        ctx.restore();
      }
      if (t > 0.42) return;
      ctx.lineWidth = 3 / sc;
      ctx.globalAlpha = 1 - clamp(t / 0.36, 0, 1);
      for (let i = 0; i < 28; i++) {
        ctx.strokeStyle = i < 3 && !ARROW ? COL.wing : COL.death; // three wing pieces
        const h = Math.sin(g.deadAt * 97 + i * 12.9898) * 43758.5453;
        const rnd = h - Math.floor(h);
        const a = (i / 28) * Math.PI * 2 + rnd;
        const len = 5 + 9 * rnd;
        const d = (150 + 170 * rnd) * t + 4;
        const cx = this.ix + Math.cos(a) * d;
        const cy = this.iy + Math.sin(a) * d;
        ctx.beginPath();
        ctx.moveTo(cx - (Math.cos(a) * len) / 2, cy - (Math.sin(a) * len) / 2);
        ctx.lineTo(cx + (Math.cos(a) * len) / 2, cy + (Math.sin(a) * len) / 2);
        ctx.stroke();
      }
      for (const [delay, color, a0] of [[0, COL.death, 1], [0.12, '#FFFFFF', 0.4]] as const) {
        const r = t - delay;
        if (r < 0 || r >= 0.22) continue;
        ctx.strokeStyle = color;
        ctx.globalAlpha = a0 * (1 - r / 0.22);
        ctx.beginPath();
        ctx.arc(this.ix, this.iy, 8 + (82 * r) / 0.22, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    ctx.fillStyle = COL.player;
    ctx.globalAlpha = 0.06;
    ctx.beginPath();
    ctx.arc(this.ix, this.iy, CFG.ambientR, 0, Math.PI * 2);
    ctx.fill();

    // Charge ring: grows with multiplier, green from x3, breathes slower while silent (V12).
    const period = g.mult >= 2 && g.phase === 'run' ? 1.8 : 1.2;
    const breathe = this.calm ? 0.28 : 0.2 + 0.15 * (0.5 + 0.5 * Math.sin((g.time * Math.PI * 2) / period));
    ctx.globalAlpha = breathe;
    ctx.strokeStyle = g.mult >= 3 ? COL.green : COL.player;
    ctx.lineWidth = 6 / sc;
    ctx.beginPath();
    ctx.arc(this.ix, this.iy, (ARROW ? 16 : 20) + 2 * (g.mult - 1), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const sincePing = g.time - g.lastPingAt;
    const pop = !this.calm && g.lastPingAt >= 0 && sincePing < 0.14 ? 1 + 0.35 * (1 - sincePing / 0.14) ** 2 : 1;
    const tilt = (clamp(g.vy / 600, -1, 1) * 25 * Math.PI) / 180;
    ctx.save();
    ctx.translate(this.ix, this.iy);
    ctx.rotate(tilt);
    ctx.scale(pop, pop);
    if (!ARROW) {
      // Roost: on the ready screen the bat hangs upside down under a small ledge; the first tap flips it upright
      // within 160 ms. Visual only: the physics body is the same circle throughout.
      const sinceStart = g.time - g.runStart;
      const hang = g.phase === 'ready' ? 1 : g.phase === 'run' && sinceStart < 0.16 ? 1 - sinceStart / 0.16 : 0;
      if (hang > 0) {
        ctx.globalAlpha = 0.7 * hang;
        ctx.strokeStyle = COL.wall;
        ctx.lineWidth = 2.5 / this.scale;
        ctx.beginPath();
        ctx.moveTo(-11, -6.5);
        ctx.lineTo(9, -6.5);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.scale(1, 1 - 2 * hang); // 1 = upright, -1 = hanging
      }
    }
    const flash = !this.calm && g.lastPingAt >= 0 && sincePing < 0.06;
    if (ARROW) {
      ctx.fillStyle = flash ? '#FFFFFF' : COL.player;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-9, -8);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, 8);
      ctx.closePath();
      ctx.fill();
    } else this.drawBat(g, sincePing, flash);
    ctx.restore();
  }

  /** The bat (visual review "Dart Pup", with two ears and a taller wing so it reads as a bat, not a bird): side-on, one amber wing. Purely visual; collision stays a
   *  circle of radius hitR - wallInset at the body centre, and pings still start from the centre. */
  private drawBat(g: Game, sincePing: number, flash: boolean) {
    const ctx = this.ctx;
    // Wing height factor: 1 = held up (glide), negative = pushed down below the body.
    let f = 1;
    if (g.phase === 'run' && g.lastPingAt >= 0 && sincePing < 0.18) {
      f = sincePing < 0.07 ? 1 - 1.7 * (sincePing / 0.07) : -0.7 + 1.7 * ((sincePing - 0.07) / 0.11); // down 70 ms, up 110 ms
    } else if (g.phase !== 'run') {
      f = g.phase === 'ready' ? 0.35 + 0.08 * Math.sin((g.time * Math.PI * 2) / 2.4) : 1 - 0.33 * (0.5 + 0.5 * Math.sin((g.time * Math.PI * 2) / 1.2)); // hanging: wing folded, slow breath
    }
    ctx.save();
    ctx.translate(0, -2);
    ctx.scale(1, f);
    ctx.translate(0, 2);
    ctx.fillStyle = flash ? '#FFFFFF' : COL.wing;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(-2, -16);
    ctx.lineTo(-16, -12);
    ctx.quadraticCurveTo(-13, -8, -12, -4); // three scallops on the trailing edge
    ctx.quadraticCurveTo(-9, -6, -7, -1);
    ctx.quadraticCurveTo(-4, -3, -2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = flash ? '#FFFFFF' : COL.player;
    ctx.beginPath();
    ctx.moveTo(13, 1); // snout
    ctx.lineTo(8, -4);
    ctx.lineTo(7, -11); // front ear
    ctx.lineTo(4, -5);
    ctx.lineTo(1, -11); // back ear
    ctx.lineTo(0, -4);
    ctx.lineTo(-8, 1);
    ctx.lineTo(-2, 5);
    ctx.lineTo(7, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(7.5, -0.5, 1.3, 0, Math.PI * 2); // eye
    ctx.fill();
  }

  private text(s: string, x: number, y: number, px: number, color: string, align: CanvasTextAlign = 'center', alpha = 1) {
    const ctx = this.ctx;
    ctx.font = FONT(px);
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000';
    ctx.strokeText(s, x, y);
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
    ctx.globalAlpha = 1;
  }

  // V13: fixed-advance digits so the score doesn't jitter while counting.
  private number(n: number, cx: number, y: number, px: number, color: string) {
    const ctx = this.ctx;
    ctx.font = FONT(px);
    const adv = this.ctx.measureText('0').width;
    const s = String(n);
    let x = cx - (adv * s.length) / 2 + adv / 2;
    for (const ch of s) {
      this.text(ch, x, y, px, color);
      x += adv;
    }
  }

  /** Greedy word wrap at the given font size. */
  private wrap(s: string, maxW: number, px: number): string[] {
    this.ctx.font = FONT(px);
    const out: string[] = [];
    let line = '';
    for (const word of s.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && this.ctx.measureText(next).width > maxW) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
    return out;
  }

  /** 0.5..1 slow pulse for prompts; steady with reduced motion. */
  private pulse(t: number) {
    return this.calm ? 1 : 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2));
  }

  /** Time left until the next daily cave (UTC midnight). */
  private nextCave() {
    const min = Math.ceil((864e5 - (Date.now() % 864e5)) / 60000);
    return `New cave in ${Math.floor(min / 60)}h ${min % 60}m`;
  }

  private drawHud(g: Game) {
    const W = this.cssW;
    const H = this.cssH;
    const ctx = this.ctx;
    const portrait = H > W;
    const m = 16;
    const top = m + this.safeTop;
    const right = W - m - this.safeRight;

    if (g.mode === 'daily') this.text(`DAILY CAVE ${g.day.slice(5)}`, right, top + 20, 14, COL.hud2, 'right'); // not magenta: that is the rock colour

    if (g.phase === 'ready') {
      const title = g.firstRunOfSession && this.title;
      if (title) {
        // V5 title screen.
        const fit = Math.min(1, (W * 0.9) / (title.width / this.dpr)); // narrow phones: shrink to fit
        const tw = (title.width / this.dpr) * fit;
        const th = (title.height / this.dpr) * fit;
        const cy = Math.max(H * (portrait ? 0.2 : 0.32), this.titleTop + th / 2 + 6); // below a challenge pill
        ctx.drawImage(title, W / 2 - tw / 2, cy - th / 2, tw, th);
        let y = cy + th / 2 + 6;
        for (const line of this.wrap(TAGLINES[TAGLINE], W - 32, portrait ? 15 : 17)) {
          this.text(line, W / 2, y, portrait ? 15 : 17, COL.hud, 'center', 0.85);
          y += 20;
        }
        if (ROTATE_HINT && portrait) {
          y += 4;
          for (const line of this.wrap('↻ Turn your screen sideways to see further ahead', W - 32, 14)) {
            this.text(line, W / 2, y, 14, COL.hud2, 'center', 0.9);
            y += 18;
          }
        }
        this.text('TAP TO PING', W / 2, H * 0.68, 18, COL.hud, 'center', this.pulse(g.time));
      } else if (!g.paused) {
        this.text('TAP TO GO', W / 2, H / 2 + 60, 16, COL.hud, 'center', this.pulse(g.time) * 0.9);
      }
      // Above the tap prompt on the title screen, above the bat otherwise: the name field and buttons sit below.
      if (g.mode === 'daily') this.text(this.nextCave(), W / 2, title ? H * 0.68 - 28 : H / 2 - 64, 14, COL.hud2);
      if (this.ticketWait()) this.text('GETTING RANKED CAVE…', W / 2, title ? H * 0.68 - (g.mode === 'daily' ? 48 : 28) : H / 2 + 84, 14, COL.hud2, 'center', 0.8);
      if (g.best.score > 0) this.text(`BEST ${g.best.score}`, right, top, 14, COL.hud2, 'right');
      if (g.paused) this.drawPaused();
      return;
    }

    const score = Math.floor(g.score);
    // "New best" only means something against an earlier run, and not for a tiny score.
    const beating = this.prevBest > 0 && score > this.prevBest && score >= 100;
    if (g.phase === 'run') this.number(score, W / 2, top, portrait ? 32 : 36, COL.hud);
    if (g.best.score > 0) this.text(`BEST ${Math.max(g.best.score, score)}`, right, top, 14, beating ? COL.green : COL.hud2, 'right');
    if (beating && g.phase === 'run' && g.newBestAt >= 0 && g.time - g.newBestAt < 0.9) this.text('NEW BEST', W / 2, top + 42, 14, COL.green);

    // Multiplier + V12 silence pips (x2..x5), the next pip fills during silence. Hidden while paused: mute sits there.
    if (g.phase === 'run' && !g.paused) {
      const mx = portrait ? W / 2 - 30 : m + this.safeLeft;
      const my = portrait ? top + 44 : top;
      const since = g.time - g.multChangedAt;
      const u = clamp(since / 0.15, 0, 1);
      const back = 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2); // ease-out-back
      const popS = !this.calm && g.multUp && since < 0.15 ? 1.4 - 0.4 * back : 1;
      const flash = !this.calm && !g.multUp && since < 0.1;
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(popS, popS);
      this.text(`x${g.mult}`, 0, 0, 24, flash ? COL.hud : COL.green, 'left');
      ctx.restore();
      const charge = clamp(g.silentAcc / CFG.silenceStepS, 0, 1);
      const pulse = !this.calm && g.mult >= CFG.maxMult ? 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(g.time * Math.PI * 4)) : 1;
      ctx.fillStyle = COL.green;
      for (let i = 0; i < CFG.maxMult - 1; i++) {
        const px = mx + i * 16;
        const py = my + 30;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(px, py, 12, 6);
        const full = i < g.mult - 1;
        const filling = i === g.mult - 1 && g.mult < CFG.maxMult;
        if (full || filling) {
          ctx.globalAlpha = full ? pulse : 0.8;
          ctx.fillRect(px, py, full ? 12 : 12 * charge, 6);
        }
      }
      ctx.globalAlpha = 1;
      // A rise is also shown beside the bat, where the eyes are.
      if (g.multUp && g.multChangedAt >= 0 && since < 0.4) {
        const bx = (this.viewW * this.frac) * this.scale;
        this.text(`x${g.mult}`, bx + 22, this.offY + this.iy * this.scale - 30, 18, COL.green, 'left');
      }
    }

    if (this.rescue && g.phase === 'run') {
      const by = this.offY + this.iy * this.scale;
      this.text('TAP TO FLY UP', W / 2, Math.max(top + 40, by - 70), 22, COL.hud, 'center', this.pulse(g.time * 2));
    }
    if (g.phase === 'dead') this.drawDeathPanel(g, score, top, portrait);
    if (g.paused) this.drawPaused();
  }

  /** Paused: dim the frozen frame; after a tap, a 3-2-1 (display only: the game stays paused until it ends). */
  private drawPaused() {
    const ctx = this.ctx;
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    ctx.globalAlpha = 1;
    const n = Math.ceil(this.resumeIn / 0.4);
    if (n > 0) this.text(String(n), this.cssW / 2, this.cssH / 2 - 110, 48, COL.hud);
    else this.text('PAUSED · TAP TO RESUME', this.cssW / 2, this.cssH / 2 - 90, 18, COL.hud);
  }


  // Death panel 2.0 (docs/design.md §3): the panel itself is HTML (src/deathpanel.ts). The canvas only places it, so it
  // never covers the fatal rock or wall piece and the bat. deathpanel.ts sets deathBox (its size) and reads deathAt.
  deathBox: { w: number; h: number } | null = null;
  deathAt: { x: number; y: number } | null = null;
  /** The best before the current run (g.best already includes the score once dead). */
  get bestBefore() {
    return this.prevBest;
  }
  private drawDeathPanel(g: Game, _score: number, top: number, portrait: boolean) {
    const box = this.deathBox;
    if (!box || g.time - g.deadAt < CFG.deathLockS) return;
    const W = this.cssW;
    const H = this.cssH;
    const pw = Math.min(box.w, W - 16);
    const ph = box.h;
    const hit = g.hitSeg;
    const lowest = H - this.safeBottom - 12;
    const highest = portrait ? top + 44 : 8 + this.safeTop; // portrait: under the mute button and the BEST label
    // The fatal thing (rock or wall piece) and the bat, in screen space.
    const parts = hit ? (hit.feat ? hit.feat.parts : [hit]) : [];
    const sx = (v: number) => (v - this.camX) * this.scale;
    const sy = (v: number) => this.offY + clamp(v, 0, CFG.worldH) * this.scale;
    const xs = [g.px - 14, g.px + 14, ...parts.flatMap((q) => [q.x1, q.x2])].map(sx);
    const ys = [g.py - 12, g.py + 12, ...parts.flatMap((q) => [q.y1, q.y2])].map(sy);
    const [x0, x1, y0, y1] = [Math.min(...xs) - 8, Math.max(...xs) + 8, Math.min(...ys) - 4, Math.max(...ys) + 4];
    const covers = (c: number, yy: number) => c + pw / 2 > x0 && c - pw / 2 < x1 && yy + ph > y0 && yy < y1;
    const clampY = (yy: number) => Math.max(highest, Math.min(yy, lowest - ph));
    let cx = W / 2;
    let y = clampY(H / 2 - ph / 2);
    if (portrait) {
      // Above or below the fatal thing, wherever there is more room.
      y = clampY(lowest - y1 > y0 - highest ? y1 + 8 : y0 - 8 - ph);
    } else {
      // Landscape: the middle, then sideways off the rock, then above / below it; centred if nothing is clear.
      const ysTry = [y, clampY(y0 - 8 - ph), clampY(y1 + 8)];
      const cxTry = [W / 2, Math.max(W / 2, x1 + pw / 2), Math.min(W / 2, x0 - pw / 2)].filter((c) => c - pw / 2 >= 8 + this.safeLeft && c + pw / 2 <= W - 8 - this.safeRight);
      search: for (const yy of ysTry)
        for (const c of cxTry)
          if (!covers(c, yy)) {
            [cx, y] = [c, yy];
            break search;
          }
    }
    this.deathAt = { x: cx - pw / 2, y };
  }

  // --- Screen transitions (docs/polish-review-2.md item 4). Display only: the game state changes on the same tick as
  // before; these draw the old screen leaving over the new one. Reduced motion: opacity only, 120 ms.
  private lastPhase = '';
  private wipe: HTMLCanvasElement | null = null; // the last dead frame, for death → retry
  private wipeAt = -1;
  private titleLayer: HTMLCanvasElement | null = null; // the title HUD, for title → run
  private titleOutAt = -1;

  private layer(c: HTMLCanvasElement | null) {
    const out = c ?? document.createElement('canvas');
    out.width = this.canvas.width;
    out.height = this.canvas.height;
    return out;
  }

  /** Called before a frame is cleared: catch a phase change and keep what was on screen. */
  private beginTransitions(g: Game) {
    const was = this.lastPhase;
    this.lastPhase = g.phase;
    if (g.phase !== 'run' || !was || was === 'run') return;
    if (was === 'dead') {
      // The canvas still holds the last dead frame (the fully revealed cave).
      this.wipe = this.layer(this.wipe);
      this.wipe.getContext('2d')!.drawImage(this.canvas, 0, 0);
      this.wipeAt = performance.now();
    } else if (was === 'ready') {
      // Draw the title HUD once more into a layer (the game is already running: draw it as the ready screen).
      this.titleLayer = this.layer(this.titleLayer);
      const lc = this.titleLayer.getContext('2d')!;
      lc.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const main = this.ctx;
      this.ctx = lc;
      try {
        this.drawHud(Object.create(g, { phase: { value: 'ready' }, paused: { value: false } }) as Game);
      } finally {
        this.ctx = main;
      }
      this.titleOutAt = performance.now();
    }
  }

  private drawTransitions(g: Game) {
    const ctx = this.ctx;
    const now = performance.now();
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Title → run: title, tagline and prompt fade out and rise 12 px over 200 ms while the first ring launches.
    if (this.titleLayer && this.titleOutAt >= 0) {
      const u = (now - this.titleOutAt) / (this.calm ? 120 : 200);
      if (u >= 1 || g.phase !== 'run') this.titleOutAt = -1;
      else {
        ctx.globalAlpha = 1 - u;
        ctx.drawImage(this.titleLayer, 0, this.calm ? 0 : -12 * (1 - (1 - u) * (1 - u)) * this.dpr);
      }
    }
    // Death → retry: a cyan ring sweeps out from the bat over 280 ms; the old revealed cave fades out behind it.
    if (this.wipe && this.wipeAt >= 0) {
      const u = (now - this.wipeAt) / (this.calm ? 120 : 280);
      if (u >= 1 || g.phase !== 'run') this.wipeAt = -1;
      else if (this.calm) {
        ctx.globalAlpha = 1 - u;
        ctx.drawImage(this.wipe, 0, 0);
      } else {
        const cx = this.viewW * this.frac * this.scale * this.dpr;
        const cy = (this.offY + this.iy * this.scale) * this.dpr;
        const r = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * (1 - (1 - u) * (1 - u));
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip('evenodd'); // outside the ring: the old cave
        ctx.globalAlpha = 1 - u * 0.7;
        ctx.drawImage(this.wipe, 0, 0);
        ctx.restore();
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = COL.wall;
        ctx.lineWidth = 3 * this.dpr;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }
}
