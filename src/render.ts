import { hm, t as tr } from './i18n';
import { loadRuns } from './stats';
import { CFG, ESCAPE, clamp } from './config';
import { Seg, distPS } from './cave';
import { Game } from './game';
import { controls, curveBack, curveTo, linkSegs } from './smooth';
import { placeBetween } from './places';
import { daylightM } from './escape';
import { caveLog } from './wayhome';
import { type DayLog, dayLog } from './days';
import { flightBegins, hat, season } from './season';
import { type View, drawBigStars, drawDaylight, drawMarks, drawOutside, drawStarCount, flownOut } from './finishview';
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
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches; // a mouse: "click", not "tap"
const NEWCOMER = loadRuns().length < 3; // the first visits say where to tap ("Do I press the lines?", owner's mom)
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

/** The bat's shape at the origin (world units). f: wing height factor (1 = held up, negative = pushed down). */
export function batShape(ctx: CanvasRenderingContext2D, f: number, flash: boolean) {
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
  calm = false; // prefers-reduced-motion: no shake, no pulsing, softer flashes
  private motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  private prevBest = 0; // best before the current run (g.best already includes the score once dead)
  private walls: Seg[][] = Array.from({ length: LEVELS + 1 }, () => []);
  private spikes: Seg[][] = Array.from({ length: LEVELS + 1 }, () => []);
  private flashes: Seg[] = [];
  private wallColors: string[] = [];
  private vignette: HTMLCanvasElement | null = null;
  // Light pools behind the walls: one per ping, oldest first. Objects and gradients are reused every frame.
  private pools = Array.from({ length: POOLS }, () => ({ x: 0, y: 0, t0: -Infinity }));
  private poolGrads: CanvasGradient[] = [];
  private endGrad: CanvasGradient | null = null; // clear -> black over one unit, for where the lit wall stops
  private poolsFor: unknown = null;
  private lastPoolId = 0;
  private wordmark: HTMLCanvasElement | null = null; // title wordmark (bat glyph + "ECHO PUP"), pre-rendered per resize
  private tall = () => this.cssH > 640;
  private wordShift = 0; // centres the letters, with the bat hanging out on the left
  private wordPad = 0; // glow padding around the wordmark's content box, CSS px
  private attract = false; // title screen: the bat flies a demo in the centre (render only)
  private fromTitle = false; // this run started from the title: no roost flip, the camera eases to the play position
  private fracNow = CFG.playerScreenFrac; // the bat's screen x this frame (frac, or the centre on the title)
  private trail: [number, number, number][] = []; // x, y, game time
  private motes: Mote[] = [];
  private motesFor: unknown = null;
  private digitW = 0;
  private before: Pick<DayLog, 'm' | 'out' | 'stars'> = dayLog(''); // this cave as it was when this run started
  private gateAt: number[] = []; // game time each star of this run was flown through
  /** Bottom of the challenge pill (CSS px, 0 when hidden): the title moves down to clear it. */
  titleTop = 0;
  /** Seconds left of the resume countdown after a paused tap (set by main). */
  resumeIn = 0;
  /** Today's challenge target from a friend's link (set by main from groups.ts), shown on the daily death panel. */
  /** Way home: whose score is next in this cave (src/way.ts). */
  toBeat: (cave: number) => { name: string; score: number } | null = () => null;
  challenge: () => { name: string; score: number } | null = () => null;
  /** First-run rescue is slowing the clock (set by main): show the prompt. */
  rescue = false;
  /** Game time when the first-run ceiling hint started (set by main), -1 when none. */
  ceilHintAt = -1;
  /** Top of the HTML bottom bar (CSS px, 0 when hidden): title text stays above it. */
  bottomTop = 0;
  statsNotice = false; // set by main.ts; the notice itself is in the HTML now
  ticketWait: () => boolean = () => false; // a ranked cave is being fetched
  // Player position interpolated between the last two physics steps (smooth on 144 Hz screens).
  private ix = 0;
  private iy = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.resize();
    addEventListener('resize', () => this.resize());
    void document.fonts?.ready.then(() => this.buildCaches()); // a web display font may load after the first frame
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
    // Title wordmark (polish review 2, item 3): the in-game bat at about 3x beside "ECHO PUP" in the display font,
    // cyan with an 18 px glow. Pre-rendered once per resize; drawHud scales it down to fit short screens.
    const px = clamp(this.cssW * 0.09, 44, 96) * this.dpr;
    const pad = 24 * this.dpr;
    const t = document.createElement('canvas');
    const tc = t.getContext('2d')!;
    tc.font = FONT(px, 800);
    const letters = 'ECHO PUP'.split('');
    const sp = px * 0.06;
    const widths = letters.map((ch) => tc.measureText(ch).width);
    const textW = widths.reduce((a, b) => a + b, 0) + sp * (letters.length - 1);
    const bs = px / 30; // bat glyph scale: about 3x the in-game bat at 96 px
    const batW = this.tall() ? 0 : 30 * bs; // tall screens: the demo bat flies below instead
    const gap = this.tall() ? 0 : px * 0.4;
    t.width = Math.ceil(pad * 2 + batW + gap + textW);
    t.height = Math.ceil(pad * 2 + px * 0.95);
    const base = pad + px * 0.83; // cap height of the type is about 0.72 em; the bat sits a little higher
    tc.font = FONT(px, 800);
    tc.textBaseline = 'alphabetic';
    tc.save();
    tc.translate(pad + batW * 0.55, base - px * 0.37);
    tc.rotate(-0.18);
    tc.scale(bs, bs);
    tc.shadowColor = 'rgba(255,159,28,0.55)';
    tc.shadowBlur = 14 * this.dpr;
    if (batW) {
      batShape(tc, 1, false);
      tc.shadowBlur = 0;
      hat(tc);
    }
    tc.restore();
    for (const pass of [0, 1]) {
      let x = pad + batW + gap;
      tc.shadowColor = pass === 0 ? 'rgba(0,245,255,0.9)' : 'transparent';
      tc.shadowBlur = pass === 0 ? 18 * this.dpr : 0;
      tc.fillStyle = COL.wall;
      letters.forEach((ch, i) => {
        tc.fillText(ch, x, base);
        x += widths[i] + sp;
      });
    }
    this.wordmark = t;
    this.wordPad = pad / this.dpr;
    this.wordShift = this.cssH > this.cssW ? 0 : (batW + gap) / 4 / this.dpr; // narrow screens: bat and letters centred together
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
    const finish = g.finishes();
    if (g.phase !== 'dead') this.before = g.mode === 'home' ? caveLog(g.caveNo) : finish ? dayLog(g.day) : dayLog('');
    if (this.gateAt.length > g.gates) this.gateAt = [];
    while (this.gateAt.length < g.gates) this.gateAt.push(g.time);
    if (g.escaped) {
      // Out: the bat flies on into the morning and settles above the result card.
      const t = g.time - g.deadAt;
      const high = (this.safeTop + (this.cssH > this.cssW ? this.cssH * 0.13 : this.cssH * 0.3) - this.offY) / this.scale;
      this.ix = g.px + flownOut(g);
      this.iy = g.py + (high - g.py) * (1 - Math.pow(1 - clamp(t / 1.8, 0, 1), 3)) + (this.calm ? 0 : 5 * Math.sin(t * 3.2) * Math.min(1, t));
    }
    this.beginTransitions(g);
    if (g.phase !== 'dead') this.prevBest = g.best.score;
    const ctx = this.ctx;
    const dpr = this.dpr;
    const sc = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Title: the bat flies in the screen centre; after the first tap the camera eases to the play position over
    // 300 ms (render only: the world and the physics are the same, only the view moves).
    this.attract = g.phase === 'ready' && !g.paused; // also after a mode switch: one start screen, not two
    if (g.phase === 'ready') this.fromTitle = this.attract;
    else if (g.phase === 'dead') this.fromTitle = false;
    const sinceStart = g.time - g.runStart;
    this.fracNow = this.frac;
    if (this.attract) this.fracNow = 0.5;
    else if (g.escaped && this.cssH > this.cssW) this.fracNow += (0.5 - this.frac) * (1 - Math.pow(1 - clamp((g.time - g.deadAt - 0.3) / 1.6, 0, 1), 3));
    else if (this.fromTitle && g.phase === 'run' && sinceStart < 0.3 && !this.calm)
      this.fracNow = 0.5 + (this.frac - 0.5) * (1 - Math.pow(1 - sinceStart / 0.3, 3));
    if (this.attract && !this.calm) this.iy += 4 * Math.sin((g.time * Math.PI * 2) / 1.6); // a slow hover bob
    const camX = this.ix - this.viewW * this.fracNow;
    this.camX = camX;
    // V10 shake: ±9 px over 180 ms, ease-out-cubic, after an 80 ms hit-stop.
    let shake = 0;
    const since = g.time - g.deadAt;
    if (!this.calm && g.phase === 'dead' && !g.escaped && since >= 0.08 && since < 0.26) shake = 9 * Math.pow(1 - clamp((since - 0.08) / 0.18, 0, 1), 3);
    const sx = shake ? (Math.random() * 2 - 1) * shake : 0;
    const sy = shake ? (Math.random() * 2 - 1) * shake : 0;
    const k = dpr * sc;
    ctx.setTransform(k, 0, 0, k, (-camX * sc + sx) * dpr, (this.offY + sy) * dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    this.drawDust(g, camX);

    linkSegs(g.cave.segs);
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
    const view: View | null = finish
      ? { ctx, scale: sc, x0: camX, x1: camX + this.viewW, y0: -this.offY / sc, y1: (this.cssH - this.offY) / sc, calm: this.calm }
      : null;
    if (view) drawDaylight(view, g);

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
      curveTo(ctx, s);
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
    if (view && g.phase !== 'ready') {
      drawOutside(view, g);
      drawMarks(view, g, this.before, this.gateAt);
    }
    this.drawTrail(g);
    this.drawPlayer(g);

    // V9 vignette over the world, under the HUD.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (this.vignette) ctx.drawImage(this.vignette, 0, 0);
    if (g.phase === 'dead' && !g.escaped && since < 0.38) {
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
      ctx.lineTo(s.x1, s.y1);
      curveTo(ctx, s);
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
      const x = dir > 0 ? last.maxX : first.minX;
      // The wall simply runs off the screen here: nothing ends, so nothing to soften.
      if (dir > 0 ? x >= this.camX + this.viewW : x <= this.camX) continue;
      // Darken the fill's own shape (it follows the wall), not a rectangle, so no step shows on a slope.
      ctx.beginPath();
      for (let lvl = 1; lvl <= LEVELS; lvl++)
        for (const s of this.walls[lvl]) {
          if (s.kind !== kind || (dir > 0 ? s.maxX < x - w : s.minX > x + w)) continue;
          ctx.moveTo(s.x1 - 1, s.y1);
          ctx.lineTo(s.x1, s.y1);
          curveTo(ctx, s);
          ctx.lineTo(s.x2 + 1, s.y2);
          ctx.lineTo(s.x2 + 1, edge);
          ctx.lineTo(s.x1 - 1, edge);
          ctx.closePath();
        }
      ctx.save();
      ctx.translate(x - dir * w, 0);
      ctx.scale(dir * w, 1);
      ctx.fill();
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
      curveTo(ctx, p);
      minY = Math.min(minY, p.y2);
      maxY = Math.max(maxY, p.y2);
    }
    const kind = f.top ? 'ceiling' : 'floor';
    // Rocks start and end on wall vertices, so the wall pieces under one fit exactly.
    const back = g.cave.segs.filter((w) => w.kind === kind && w.x1 >= x0 - 0.01 && w.x2 <= x1 + 0.01).sort((a, b) => b.x1 - a.x1);
    for (const w of back) {
      ctx.lineTo(w.x2, w.y2);
      curveBack(ctx, w);
      minY = Math.min(minY, w.y1);
      maxY = Math.max(maxY, w.y1);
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
      curveTo(ctx, s);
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
    const R = this.attract ? 95 : CFG.pingRadius; // start screen: the ring stays round the bat, clear of the title
    ctx.strokeStyle = COL.ring;
    const quiet = !this.attract ? 1 : this.tall() ? 0.2 : 0; // start screen: the demo ping stays behind the text
    for (const ring of g.rings) {
      if (ring.r > R) continue;
      const f = ring.r / R;
      const r = Math.max(14, ring.r);
      const a = f < 0.6 ? 1 : 1 - (f - 0.6) / 0.4;
      const age = g.time - ring.t0;
      if (age < 0.1 && !this.calm) {
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = quiet * (0.06 * (1 - age / 0.1));
        ctx.beginPath();
        ctx.arc(ring.cx, ring.cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(ring.cx, ring.cy, r, 0, Math.PI * 2);
      ctx.globalAlpha = quiet * (a * 0.18);
      ctx.lineWidth = 12 / sc;
      ctx.stroke();
      ctx.globalAlpha = quiet * (a);
      ctx.lineWidth = (4 - 2 * f) / sc;
      ctx.stroke();
      if (r > 50) {
        ctx.beginPath();
        ctx.arc(ring.cx, ring.cy, r - 36, 0, Math.PI * 2);
        ctx.globalAlpha = quiet * (a * 0.35);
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
    this.trail.push([this.ix, this.iy, g.time]);
    while (this.trail.length > 2 && g.time - this.trail[0][2] > 0.22) this.trail.shift(); // the same length on 60 and 120 Hz screens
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
    if (g.phase === 'dead' && !g.escaped) {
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

    // One bat on the start screen: tall screens show it flying, short ones only the one in the title.
    if (this.attract && !this.tall()) return;
    if (!this.attract && !g.escaped) {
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
    }

    const sincePing = g.time - g.lastPingAt;
    const pop = !this.calm && g.lastPingAt >= 0 && sincePing < 0.14 ? 1 + 0.35 * (1 - sincePing / 0.14) ** 2 : 1;
    const tilt = g.escaped ? -0.12 : (clamp(g.vy / 600, -1, 1) * 25 * Math.PI) / 180;
    ctx.save();
    ctx.translate(this.ix, this.iy);
    ctx.rotate(tilt);
    const big = this.attract ? (this.tall() ? 3.8 : 3) : g.escaped ? 1 + clamp((g.time - g.deadAt) / 1.4, 0, 1) * 1.2 : 1; // start screen: a bigger bat, no ring round it (it looked like a button)
    ctx.scale(pop * big, pop * big);
    if (!ARROW) {
      // Roost: on the ready screen the bat hangs upside down under a small ledge; the first tap flips it upright
      // within 160 ms. Visual only: the physics body is the same circle throughout.
      const sinceStart = g.time - g.runStart;
      const hang = g.phase === 'ready' && !this.attract ? 1 : g.phase === 'run' && sinceStart < 0.16 && !this.fromTitle ? 1 - sinceStart / 0.16 : 0;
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
    } else {
      if (g.daylight && !g.escaped) {
        // Yellow on a pale sky: a dark edge, the closer to the way out the stronger.
        const d = daylightM(g.finishM);
        ctx.shadowColor = `rgba(30,18,0,${clamp((this.ix / 20 - g.finishM + 0.75 * d) / (0.5 * d), 0, 1)})`;
        ctx.shadowBlur = 7 * sc * this.dpr;
        this.drawBat(g, sincePing, flash);
        this.drawBat(g, sincePing, flash);
      }
      this.drawBat(g, sincePing, flash);
    }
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
    } else if (this.attract) {
      // Title demo: a wing beat with each demo ping, a slow glide flutter between them.
      const last = g.rings[g.rings.length - 1];
      const s = last ? g.time - last.t0 : 9;
      if (this.calm) f = 1;
      else if (s < 0.18) f = s < 0.07 ? 1 - 1.7 * (s / 0.07) : -0.7 + 1.7 * ((s - 0.07) / 0.11);
      else f = 0.85 + 0.15 * Math.sin((g.time * Math.PI * 2) / 0.8);
    } else if (g.escaped) {
      f = this.calm ? 1 : 0.35 + 0.65 * Math.sin((g.time * Math.PI * 2) / 0.55);
    } else if (g.phase !== 'run') {
      f = g.phase === 'ready' ? 0.35 + 0.08 * Math.sin((g.time * Math.PI * 2) / 2.4) : 1 - 0.33 * (0.5 + 0.5 * Math.sin((g.time * Math.PI * 2) / 1.2)); // hanging: wing folded, slow breath
    }
    batShape(ctx, f, flash);
    if (this.attract || g.escaped) hat(ctx); // never in flight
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
  private number(n: number, cx: number, y: number, px: number, color: string, glow = false) {
    const ctx = this.ctx;
    ctx.font = FONT(px);
    const adv = this.ctx.measureText('0').width;
    const s = String(n);
    let x = cx - (adv * s.length) / 2 + adv / 2;
    if (glow) {
      ctx.shadowColor = 'rgba(255,255,255,0.35)';
      ctx.shadowBlur = 10 * this.dpr;
    }
    for (const ch of s) {
      this.text(ch, x, y, px, color);
      x += adv;
    }
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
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
    return tr('New cave in {t}', { t: hm(min) });
  }

  private noteText = '';
  private noteAt = -9;
  private noteX = 0; // the bat's position when places were last checked
  private warned = false; // "Walls are hard now" was shown this run
  /** One short line under the score: a named place, or the end of the soft walls (only for a player who touched them). */
  private noteGates = 0;
  private note(g: Game): string {
    if (g.px < this.noteX) {
      this.warned = false;
      this.noteAt = -9;
    }
    let s = placeBetween(this.noteX, g.px, g.mode === 'home' ? g.marks : []);
    if (g.bumps && !this.warned && g.px > g.cave.firstRockX - g.speed) {
      this.warned = true;
      s = tr('Walls are hard now');
    }
    // The finishable cave: its checkpoints, and the light ahead.
    if (g.gates !== this.noteGates) {
      this.noteGates = g.gates;
      if (g.gates && g.gates <= g.marks.length) s = tr('Checkpoint! {n} m', { n: g.marks[g.gates - 1] });
    }
    this.noteX = g.px;
    if (s) {
      this.noteText = s;
      this.noteAt = g.time;
    }
    if (g.daylight) return tr('Daylight ahead!'); // stays until the bat is out
    return g.time - this.noteAt < 1.6 ? this.noteText : '';
  }
  /** A soft wall was touched: the wall lights up around the bat, and two words say what to do. */
  private drawBump(g: Game, hudBottom: number) {
    const u = (g.time - g.bumpAt) / 0.9;
    if (u < 0 || u >= 1) return;
    const ctx = this.ctx;
    const sc = this.scale;
    const x = (this.ix - this.camX) * sc;
    const y = this.offY + g.bumpY * sc;
    ctx.strokeStyle = COL.hud;
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.globalAlpha = Math.max(0, 1 - u * 2.5) * (this.calm ? 0.5 : 0.9);
    ctx.beginPath();
    for (const s of g.cave.segs) {
      if (s.kind !== (g.bumpUp ? 'ceiling' : 'floor') || s.maxX < this.ix - 70 || s.minX > this.ix + 70) continue;
      ctx.moveTo((s.x1 - this.camX) * sc, this.offY + s.y1 * sc);
      ctx.lineTo((s.x2 - this.camX) * sc, this.offY + s.y2 * sc);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (this.rescue) return; // "TAP TO FLY UP" is already showing
    const line = tr(g.bumpUp ? 'Soft wall! Let it fall' : 'Soft wall! Tap to fly');
    ctx.font = FONT(20);
    const half = ctx.measureText(line).width / 2 + 12;
    const ty = g.bumpUp ? Math.max(y + 60, hudBottom + 12) : y - 80;
    this.text(line, clamp(x, half, this.cssW - half), ty, 20, COL.hud, 'center', Math.min(1, (1 - u) / 0.25));
  }

  private drawHud(g: Game) {
    const W = this.cssW;
    const H = this.cssH;
    const ctx = this.ctx;
    const portrait = H > W;
    const m = 16;
    const top = m + this.safeTop;
    const right = W - m - this.safeRight;

    // Daily mode: a small chip top right (not magenta: that is the rock colour). Under BEST when that shows there.
    const bestTopRight = g.phase !== 'run' && g.best.score > 0;
    const big = W >= 1000 && H >= 700 ? 1.4 : 1; // big screens: the multiplier and the line under it
    if (g.phase === 'run' && g.finishes() && this.camX + this.viewW > g.finishM * 20 - 100) {
      // Against the morning sky the numbers need a dark plate.
      ctx.fillStyle = 'rgba(0,8,12,.72)';
      const small = portrait || W < 600;
      if (small) this.rr(W / 2 - 92, top - 8, right + 8 - (W / 2 - 92), 98, 12); // one plate for the score and the stars
      else this.rr(W / 2 - 110 * big, top - 8, 220 * big, 54 + 56 * big, 12);
      ctx.fill();
      if (!small) {
        this.rr(right + 8 - 112 * big, top - 8, 112 * big, 64 * big, 12);
        ctx.fill();
      }
    }
    ctx.save(); // the corner grows with the multiplier on big screens
    ctx.translate(right, top);
    ctx.scale(big, big);
    ctx.translate(-right, -top);
    if (g.mode === 'daily' && g.phase === 'run') this.chip(tr('DAILY {d}', { d: g.day.slice(5) }), right, bestTopRight ? top + 22 : top);
    if (g.mode === 'home' && g.phase === 'run') this.chip(tr('CAVE {n}', { n: g.caveNo }), right, bestTopRight ? top + 22 : top);
    if (g.finishes() && g.phase === 'run') drawStarCount(ctx, right, top + 30, this.before.stars);
    if (g.mode === 'home' && g.phase === 'run' && g.time - g.runStart < 5) {
      const rival = this.toBeat(g.caveNo); // only over the rock-free start
      if (rival) this.chip(tr('Beat {name}: {n}', { name: rival.name, n: rival.score }), right, top + 72); // under the multiplier
    }
    ctx.restore();

    if (g.phase === 'ready') {
      if (this.attract && this.wordmark) this.drawTitle(g, top);
      else if (!g.paused) {
        this.text(tr('TAP TO GO'), W / 2, H / 2 + 60, 16, COL.hud, 'center', this.pulse(g.time) * 0.9);
        if (g.mode === 'daily') this.text(this.nextCave(), W / 2, H / 2 - 64, 14, COL.hud2);
        if (this.ticketWait()) this.text(tr('GETTING RANKED CAVE…'), W / 2, H / 2 + 84, 14, COL.hud2, 'center', 0.8);
      }
      if (g.best.score > 0) this.text(tr('BEST {n}', { n: g.best.score }), right, top, 14, COL.hud2, 'right');
      if (g.paused) this.drawPaused();
      return;
    }

    const score = Math.floor(g.score);
    // "New best" only means something against an earlier run, and not for a tiny score.
    const beating = this.prevBest > 0 && score > this.prevBest && score >= 100;
    // HUD as one unit (polish review 2, item 6): score, the multiplier pill under it, then a small BEST label.
    const sPx = portrait || W < 600 ? 34 : 40;
    const pillY = top + sPx + 6;
    let hudBottom = top;
    if (g.phase === 'run') {
      this.number(score, W / 2, top, sPx, COL.hud, true);
      ctx.save();
      ctx.translate(W / 2, pillY);
      ctx.scale(big, big);
      ctx.translate(-W / 2, -pillY);
      this.drawMultPill(g, W / 2, pillY);
      ctx.restore();
      hudBottom = pillY + 22 * big;
      let label = '';
      let col = '#B8C2CA';
      if (beating) {
        label = tr('NEW BEST');
        col = COL.green;
      } else if (this.prevBest > 0 && score >= this.prevBest * 0.75) label = tr('BEST {n} · {d} TO GO', { n: this.prevBest, d: this.prevBest - score });
      const note = this.note(g);
      if (note && note !== tr('Walls are hard now')) {
        label = note;
        col = COL.hud;
      }
      if (label) {
        ctx.save();
        ctx.translate(W / 2, hudBottom + 6);
        const size = big * (col === COL.hud ? 1.35 : 1); // checkpoints and daylight are news: larger
        ctx.scale(size, size);
        this.label(label, 0, 0, col);
        ctx.restore();
        hudBottom += 24 * size;
      }
      // A rise is also shown beside the bat, where the eyes are.
      const since = g.time - g.multChangedAt;
      if (!g.paused && g.multUp && g.multChangedAt >= 0 && since < 0.4) {
        const bx = this.viewW * this.fracNow * this.scale;
        this.text(`x${g.mult}`, bx + 22, this.offY + this.iy * this.scale - 30, 18, COL.green, 'left');
      }
    } else if (g.escaped) {
      // The words come first; the card takes them over.
      const t = g.time - g.deadAt;
      if (!this.deathBox) {
        const px = portrait || W < 700 ? 34 : 56;
        const y = H * (portrait ? (season ? 0.5 : 0.3) : 0.36); // winter: on the dark hills, below the bat; the summer sky is pale there
        this.text(tr('You made it out!'), W / 2, y, px, COL.hud, 'center', clamp((t - 0.1) / 0.2, 0, 1));
        if (g.stars) drawBigStars(ctx, W / 2, y + px * 2, px * 0.62, t, g.stars, this.calm); // none: three hollow ones would read as a failure
        if (g.mode !== 'home') this.text(`+${ESCAPE.bonus}`, W / 2, y + px * (g.stars ? 3.1 : 1.8), Math.round(px * 0.7), COL.hud, 'center', clamp((t - 0.7) / 0.2, 0, 1));
      }
    } else if (g.best.score > 0 && !this.deathBox) this.text(tr('BEST {n}', { n: Math.max(g.best.score, score) }), right, top, 14, beating ? COL.green : COL.hud2, 'right');

    if (g.phase === 'run' && !g.paused) {
      if (this.warned && this.noteAt >= 0 && g.time - this.noteAt < 1.6 && this.noteText === tr('Walls are hard now')) this.text(this.noteText, W / 2, hudBottom + 14, 22, COL.hud);
      else if (g.time - g.bumpAt < 0.9) this.drawBump(g, hudBottom);
      else this.drawCeilingHint(g, hudBottom);
    }
    if (this.rescue && g.phase === 'run') {
      const by = this.offY + this.iy * this.scale;
      this.text(tr('TAP TO FLY UP'), W / 2, Math.max(hudBottom + 16, by - 70), 22, COL.hud, 'center', this.pulse(g.time * 2));
    }
    if (g.phase === 'dead') this.drawDeathPanel(g, score, top, portrait);
    if (g.paused) this.drawPaused();
  }

  /** Rounded-rectangle path (CSS px). */
  private rr(x: number, y: number, w: number, h: number, r: number) {
    const ctx = this.ctx;
    r = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Letter spacing for small caps labels, where the browser supports it on canvas. */
  private spacing(v: string) {
    const c = this.ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    if ('letterSpacing' in c) c.letterSpacing = v;
  }

  /** 12 px caps label (600 weight, .08em spacing, never the dim grey at this size). */
  private label(s: string, cx: number, y: number, color: string, align: CanvasTextAlign = 'center') {
    const ctx = this.ctx;
    this.spacing('0.08em');
    ctx.font = FONT(12, 600);
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000';
    ctx.strokeText(s, cx, y);
    ctx.fillStyle = color;
    ctx.fillText(s, cx, y);
    this.spacing('0px');
  }

  /** Small outlined chip, right-aligned at x (DAILY 12-22). */
  private chip(s: string, x: number, y: number) {
    const ctx = this.ctx;
    this.spacing('0.08em');
    ctx.font = FONT(12, 600);
    const w = ctx.measureText(s).width + 16;
    this.spacing('0px');
    this.rr(x - w, y, w, 20, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    this.label(s, x - w / 2, y + 4, '#B8C2CA');
  }

  /** The multiplier pill under the score: "x3" and the silence pips, one step brighter per level. A ping that costs a
   *  level flashes it white for 100 ms and shakes it 3 px for 150 ms (no red: red is the crash colour). */
  private drawMultPill(g: Game, cx: number, y: number) {
    const ctx = this.ctx;
    const h = 22;
    const n = CFG.maxMult - 1;
    const pipsW = n * 14 + (n - 1) * 4;
    ctx.font = FONT(15, 800);
    const lw = ctx.measureText(`x${CFG.maxMult}`).width;
    const w = 12 + lw + 8 + pipsW + 12;
    const since = g.time - g.multChangedAt;
    const lost = !g.multUp && g.multChangedAt >= 0 && since < 0.15;
    const flash = lost && since < 0.1;
    const shake = lost && !this.calm ? 3 * Math.sin(since * Math.PI * 2 * 20) * (1 - since / 0.15) : 0;
    const u = clamp(since / 0.15, 0, 1);
    const back = 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2); // ease-out-back
    const pop = !this.calm && g.multUp && since < 0.15 ? 1.25 - 0.25 * back : 1;
    const level = g.mult >= 3 ? 1 : g.mult === 2 ? 0.7 : 0.55;
    ctx.save();
    ctx.translate(cx + shake, y + h / 2);
    ctx.scale(pop, pop);
    const x0 = -w / 2;
    const y0 = -h / 2;
    this.rr(x0, y0, w, h, h / 2);
    if (g.mult >= 3) {
      ctx.globalAlpha = 0.25; // soft glow from x3
      ctx.strokeStyle = COL.green;
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = flash ? 'rgba(255,255,255,0.3)' : `rgba(57,255,20,${0.12 * (0.5 + level / 2)})`;
    ctx.fill();
    ctx.globalAlpha = flash ? 1 : level;
    ctx.strokeStyle = flash ? COL.hud : 'rgba(57,255,20,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = flash ? COL.hud : COL.green;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`x${g.mult}`, x0 + 12, 1);
    const charge = clamp(g.silentAcc / CFG.silenceStepS, 0, 1);
    const pulse = !this.calm && g.mult >= CFG.maxMult ? 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(g.time * Math.PI * 4)) : 1;
    for (let i = 0; i < n; i++) {
      const px = x0 + 12 + lw + 8 + i * 18;
      ctx.globalAlpha = 0.25 * level + 0.1;
      this.rr(px, -2, 14, 4, 2);
      ctx.fill();
      const full = i < g.mult - 1;
      const filling = i === g.mult - 1 && g.mult < CFG.maxMult;
      if ((full || filling) && (full || charge > 0)) {
        ctx.globalAlpha = (full ? pulse : 0.8) * Math.max(level, 0.7);
        this.rr(px, -2, full ? 14 : Math.max(4, 14 * charge), 4, 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /** Screen y of the lowest ceiling point and the highest floor point (rocks included) over a screen-x span. */
  private wallBounds(g: Game, x0: number, x1: number): [number, number] {
    const sc = this.scale;
    const wx0 = this.camX + x0 / sc;
    const wx1 = this.camX + x1 / sc;
    let ceil = -Infinity;
    let floor = Infinity;
    for (const s of g.cave.segs) {
      if (s.maxX < wx0 || s.minX > wx1) continue;
      const up = s.kind === 'ceiling' || (s.kind === 'spike' && (s.y1 + s.y2) / 2 < g.py);
      if (up) ceil = Math.max(ceil, s.y1, s.y2);
      else floor = Math.min(floor, s.y1, s.y2);
    }
    return [this.offY + (ceil === -Infinity ? 0 : ceil) * sc, this.offY + (floor === Infinity ? CFG.worldH : floor) * sc];
  }

  /** Title screen (polish review 2, item 3): wordmark + tagline above the bat, which flies its demo in the centre, and
   *  one "TAP TO PLAY" pill below it. Keep-out rule: no title text within 12 px of a wall line. Each block goes in the
   *  open cave between the wall and the bat, else beyond the wall line, else smaller; if nothing fits it gets a 70%
   *  black backing plate. */
  private drawTitle(g: Game, top: number) {
    const W = this.cssW;
    const H = this.cssH;
    const ctx = this.ctx;
    // The cave fades out above the bottom block, so no wall line runs into the cards.
    const fadeTo = (this.bottomTop || H - 64) - 2;
    const dark = ctx.createLinearGradient(0, fadeTo - 28, 0, fadeTo);
    dark.addColorStop(0, 'rgba(0,0,0,0)');
    dark.addColorStop(1, '#000');
    ctx.fillStyle = dark;
    ctx.fillRect(0, fadeTo - 28, W, H - fadeTo + 28);
    const portrait = H > W;
    const wm = this.wordmark!;
    const K = this.tall() ? 18 : 12; // keep-out from wall lines
    const sc = this.scale;
    const batY = this.offY + g.py * sc;
    const batR = Math.max(22, 44 * sc); // the big bat of the start screen
    const topLimit = Math.max(top + (W < 700 ? 48 : 0), this.titleTop + 8); // clear of mute and a challenge pill
    const botLimit = (this.bottomTop || H - 64) - 8;
    const span = Math.min(W - 24, Math.max(wm.width / this.dpr, 320));
    const [ceil, floor] = this.wallBounds(g, W / 2 - span / 2, W / 2 + span / 2);

    // Upper block: wordmark, then the tagline.
    const tagPx = W < 360 ? 15 : W >= 900 && H >= 700 ? 22 : 17;
    const lines = NEWCOMER ? [FINE ? 'Each click lifts you and lights the cave.' : 'Each tap lifts you and lights the cave.', "Don't hit the walls."] : [TAGLINES[TAGLINE]];
    const tag = lines.flatMap((l) => this.wrap(tr(l), W - 40, tagPx));
    const pad = this.wordPad;
    const wmW = wm.width / this.dpr - 2 * pad;
    const wmH = wm.height / this.dpr - 2 * pad;
    const tagH = tag.length * (tagPx + 4);
    type Box = { y: number; h: number; plate: boolean };
    const fitIn = (h: number, a: number, b: number): Box | null => (b - a >= h ? { y: (a + b) / 2 - h / 2, h, plate: false } : null);
    const corridorUp: [number, number] = [ceil + K, this.tall() ? batY - batR - K : botLimit]; // short screens have no bat below the title
    const aboveCeil: [number, number] = [topLimit, ceil - K];
    let s = 1;
    let wBox: Box | null = null;
    let tBox: Box | null = null;
    for (const k of [1, 0.85, 0.7, 0.6]) {
      s = Math.min(k, (W * (H <= 640 ? 0.8 : 0.9)) / wmW);
      const hw = wmH * s;
      const whole = hw + 14 + tagH;
      const inC = fitIn(whole, ...corridorUp) ?? fitIn(whole, ...aboveCeil);
      if (inC) {
        wBox = { y: inC.y, h: hw, plate: false };
        tBox = { y: inC.y + hw + 14, h: tagH, plate: false };
        break;
      }
      const w1 = fitIn(hw, ...aboveCeil);
      const t1 = fitIn(tagH, ...corridorUp);
      if (w1 && t1) {
        wBox = w1;
        tBox = t1;
        break;
      }
    }
    if (!wBox || !tBox) {
      // Nothing fits: top-align in the cave with a backing plate.
      const y = Math.max(topLimit, Math.min(corridorUp[0], batY - batR - K - wmH * s - 8 - tagH));
      wBox = { y, h: wmH * s, plate: true };
      tBox = { y: y + wmH * s + 8, h: tagH, plate: true };
    }

    // The play button, the mode cards and the countdown are page elements in the bottom block (index.html #bottom).
    const rotate = ROTATE_HINT && !NEWCOMER && portrait ? this.wrap(tr('↻ Turn your screen sideways to see further ahead'), W - 40, 14) : [];
    const rBox = rotate.length ? fitIn(rotate.length * 18, batY + batR + K, botLimit) : null;

    const plate = (b: Box, w: number) => {
      if (!b.plate) return;
      this.rr(W / 2 - w / 2 - 10, b.y - 8, w + 20, b.h + 16, 12);
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fill();
    };
    plate(wBox, wmW * s);
    plate(tBox, W - 40);
    const dw = (wm.width / this.dpr) * s;
    const dh = (wm.height / this.dpr) * s;
    ctx.drawImage(wm, W / 2 - dw / 2 - this.wordShift * s, wBox.y - pad * s, dw, dh);
    let y = tBox.y;
    for (const line of tag) {
      this.text(line, W / 2, y, tagPx, COL.hud, 'center', 0.9);
      y += tagPx + 4;
    }
    if (rBox) {
      y = rBox.y;
      for (const line of rotate) {
        this.text(line, W / 2, y, 14, COL.hud2, 'center', 0.9);
        y += 18;
      }
    }
  }

  /** First-run ceiling hint (polish review 2, item 10; visual only, no slow-down): main sets ceilHintAt when the bat is
   *  rising into a seen ceiling. For 1 s: "EASY — LET IT FALL" by the bat, and the ceiling ahead in memory blue at 30%. */
  private drawCeilingHint(g: Game, hudBottom: number) {
    const t = g.time - this.ceilHintAt;
    if (this.ceilHintAt < 0 || t < 0 || t >= 1) return;
    const ctx = this.ctx;
    const sc = this.scale;
    const a = Math.min(1, t / 0.08, (1 - t) / 0.2);
    const sx = (x: number) => (x - this.camX) * sc;
    const sy = (y: number) => this.offY + y * sc;
    ctx.strokeStyle = COL.wallMemory;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.3 * a;
    ctx.beginPath();
    let ceilY = -Infinity;
    for (const s of g.cave.segs) {
      if (s.kind !== 'ceiling' || s.revealedAt < 0 || s.maxX < this.ix - 60 || s.minX > this.ix + 320) continue;
      ctx.moveTo(sx(s.x1), sy(s.y1));
      const c = controls(s);
      ctx.bezierCurveTo(sx(c[0]), sy(c[1]), sx(c[2]), sy(c[3]), sx(s.x2), sy(s.y2));
      if (s.minX <= this.ix + 40 && s.maxX >= this.ix - 40) ceilY = Math.max(ceilY, sy(Math.max(s.y1, s.y2)));
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    const bx = sx(this.ix);
    const by = sy(this.iy);
    // Above the bat when there is room under the ceiling line (and under the HUD), else below it.
    const clear = Math.max(30, 24 * sc) + 10; // clear of the bat and its charge ring
    const above = by - clear - 20;
    const y = above >= Math.max(ceilY + 12, hudBottom + 8) ? above : by + clear;
    ctx.font = FONT(20);
    const half = ctx.measureText(tr('EASY — LET IT FALL')).width / 2 + 12;
    this.text(tr('EASY — LET IT FALL'), clamp(bx, half, this.cssW - half), y, 20, COL.hud, 'center', a);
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
    else this.text(tr('PAUSED · TAP TO RESUME'), this.cssW / 2, this.cssH / 2 - 90, 18, COL.hud);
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
    if (!box || g.time - g.deadAt < g.endLockS()) return;
    const W = this.cssW;
    const H = this.cssH;
    const pw = Math.min(box.w, W - 16);
    const ph = box.h;
    const hit = g.hitSeg;
    const lowest = H - this.safeBottom - 12;
    const highest = portrait ? top + 56 : 8 + this.safeTop; // portrait: under the mute button and the BEST label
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
      // Tall phones: a little lower, nearer the thumb, unless that would cover what the bat hit.
      const down = Math.min(70, Math.max(0, lowest - ph - y) * 0.5);
      if (y >= y1 || y0 >= y + ph + down) y += down;
    } else {
      // Landscape: the middle, then sideways off the rock, then above / below it.
      const ysTry = [y, clampY(y0 - 8 - ph), clampY(y1 + 8)];
      const cxTry = [W / 2, Math.max(W / 2, x1 + pw / 2), Math.min(W / 2, x0 - pw / 2)].filter((c) => c - pw / 2 >= 8 + this.safeLeft && c + pw / 2 <= W - 8 - this.safeRight);
      let clear = false;
      search: for (const yy of ysTry)
        for (const c of cxTry)
          if (!covers(c, yy)) {
            [cx, y] = [c, yy];
            clear = true;
            break search;
          }
      // No clear spot: push it as far right as it goes, so as much of the rock as possible shows.
      if (!clear) cx = Math.max(W / 2, W - 8 - this.safeRight - pw / 2);
    }
    if (!portrait && g.finishes()) y = Math.max(y, Math.min(60 + this.safeTop, lowest - ph)); // clear of the sound button
    if (g.escaped) {
      // Nothing was hit: the card leaves the bat its sky.
      cx = portrait ? W / 2 : Math.min(W - 8 - this.safeRight - pw / 2, Math.max(W / 2, W * 0.6));
      y = portrait ? lowest - ph : Math.min(lowest - ph, Math.max((H - ph) / 2, 60 + this.safeTop)); // clear of the sound button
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
    if (g.phase === 'run' && was !== 'run') flightBegins();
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
