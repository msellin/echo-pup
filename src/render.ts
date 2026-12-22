import { CFG, clamp } from './config';
import { Seg, distPS } from './cave';
import { Game } from './game';

// Palette and timings: docs/design.md
const COL = {
  wall: '#00F5FF',
  player: '#FFF04D',
  ring: '#FFFFFF',
  death: '#FF2D55',
  hud: '#FFFFFF',
  hud2: '#9AA4AD',
  green: '#39FF14',
};
const LEVELS = 10;
const FONT = (px: number) => `700 ${px}px system-ui, -apple-system, Segoe UI, sans-serif`;

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  dpr = 1;
  cssW = 0;
  cssH = 0;
  scale = 1;
  viewW = 0;
  offY = 0;
  safeTop = 0;
  safeRight = 0;
  private buckets: Seg[][] = Array.from({ length: LEVELS + 1 }, () => []);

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
    this.scale = Math.min(this.cssH / CFG.worldH, this.cssW / CFG.minViewW);
    this.viewW = this.cssW / this.scale;
    this.offY = (this.cssH - CFG.worldH * this.scale) / 2;
    const cs = getComputedStyle(document.documentElement);
    this.safeTop = parseFloat(cs.getPropertyValue('--sat')) || 0;
    this.safeRight = parseFloat(cs.getPropertyValue('--sar')) || 0;
  }

  private brightness(g: Game, s: Seg): number {
    if (g.phase === 'dead') return 1; // show what killed you
    let b = 0;
    if (s.revealedAt >= 0) {
      const age = g.time - s.revealedAt;
      b = age < CFG.fullBrightS ? 1 : 1 - (1 - CFG.memory) * Math.min(1, (age - CFG.fullBrightS) / CFG.fadeS);
    }
    const lit = CFG.ambientR;
    if (s.maxX > g.px - lit && s.minX < g.px + lit) {
      const d = distPS(g.px, g.py, s);
      if (d < lit) b = Math.max(b, clamp((lit - d) / 10, 0, 1));
    }
    return b;
  }

  draw(g: Game) {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const sc = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const camX = g.px - this.viewW * CFG.playerScreenFrac;
    let shake = 0;
    const since = g.time - g.deadAt;
    if (g.phase === 'dead' && since < 0.15) shake = 6 * (1 - since / 0.15);
    const sx = shake ? (Math.random() * 2 - 1) * shake : 0;
    const sy = shake ? (Math.random() * 2 - 1) * shake : 0;
    const k = dpr * sc;
    ctx.setTransform(k, 0, 0, k, (-camX * sc + sx) * dpr, (this.offY + sy) * dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Walls, batched by brightness level: wide faint glow, then thin bright core.
    for (const b of this.buckets) b.length = 0;
    const x0 = camX - 20;
    const x1 = camX + this.viewW + 20;
    for (const s of g.cave.segs) {
      if (s.maxX < x0 || s.minX > x1 || s === g.hitSeg) continue;
      const b = this.brightness(g, s);
      if (b < 0.02) continue;
      this.buckets[Math.min(LEVELS, Math.ceil(b * LEVELS))].push(s);
    }
    ctx.strokeStyle = COL.wall;
    for (let lvl = 1; lvl <= LEVELS; lvl++) {
      const list = this.buckets[lvl];
      if (!list.length) continue;
      const a = lvl / LEVELS;
      ctx.beginPath();
      for (const s of list) {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      }
      const glow = (0.25 * (a - CFG.memory)) / (1 - CFG.memory);
      if (glow > 0.01) {
        ctx.globalAlpha = glow;
        ctx.lineWidth = 9 / sc;
        ctx.stroke();
      }
      ctx.globalAlpha = a;
      ctx.lineWidth = 3 / sc;
      ctx.stroke();
    }
    if (g.hitSeg) {
      const s = g.hitSeg;
      ctx.strokeStyle = COL.death;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 12 / sc;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 4 / sc;
      ctx.stroke();
    }

    // Rings: leading edge only, fading out toward max radius.
    const R = CFG.pingRadius;
    ctx.strokeStyle = COL.ring;
    for (const ring of g.rings) {
      if (ring.r > R) continue;
      const f = ring.r / R;
      const r = Math.max(14, ring.r); // drawn where it reveals
      const a = f < 0.6 ? 1 : 1 - (f - 0.6) / 0.4;
      ctx.beginPath();
      ctx.arc(ring.cx, ring.cy, r, 0, Math.PI * 2);
      ctx.globalAlpha = a * 0.18;
      ctx.lineWidth = 12 / sc;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.lineWidth = (4 - 2 * f) / sc;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    this.drawPlayer(g);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawHud(g);
  }

  private drawPlayer(g: Game) {
    const ctx = this.ctx;
    const sc = this.scale;
    if (g.phase === 'dead') {
      const t = g.time - g.deadAt;
      if (t > 0.25) return;
      ctx.strokeStyle = COL.death;
      ctx.lineWidth = 3 / sc;
      ctx.globalAlpha = 1 - t / 0.25;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.3;
        const d = 220 * t + 4;
        const cx = g.px + Math.cos(a) * d;
        const cy = g.py + Math.sin(a) * d;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(a) * 4, cy - Math.sin(a) * 4);
        ctx.lineTo(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }

    // Faint always-lit disc
    ctx.fillStyle = COL.player;
    ctx.globalAlpha = 0.06;
    ctx.beginPath();
    ctx.arc(g.px, g.py, CFG.ambientR, 0, Math.PI * 2);
    ctx.fill();

    // Charge ring: grows with multiplier, green from x3
    const breathe = 0.2 + 0.15 * (0.5 + 0.5 * Math.sin((g.time * Math.PI * 2) / 1.2));
    ctx.globalAlpha = breathe;
    ctx.strokeStyle = g.mult >= 3 ? COL.green : COL.player;
    ctx.lineWidth = 6 / sc;
    ctx.beginPath();
    ctx.arc(g.px, g.py, 16 + 2 * (g.mult - 1), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const sincePing = g.time - g.lastPingAt;
    const pop = g.lastPingAt >= 0 && sincePing < 0.14 ? 1 + 0.35 * (1 - sincePing / 0.14) ** 2 : 1;
    const tilt = (clamp(g.vy / 600, -1, 1) * 25 * Math.PI) / 180;
    ctx.save();
    ctx.translate(g.px, g.py);
    ctx.rotate(tilt);
    ctx.scale(pop, pop);
    ctx.fillStyle = g.lastPingAt >= 0 && sincePing < 0.06 ? '#FFFFFF' : COL.player;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-9, -8);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-9, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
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

  private drawHud(g: Game) {
    const W = this.cssW;
    const H = this.cssH;
    const portrait = H > W;
    const m = 16;
    const top = m + this.safeTop;
    const right = W - m - this.safeRight;

    if (g.phase === 'ready') {
      if (g.firstRunOfSession) {
        const a = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(g.time * Math.PI * 2));
        this.text('TAP TO PING', W / 2, H / 2 + 60, 18, COL.hud, 'center', a);
      }
      if (g.best.score > 0) this.text(`BEST ${g.best.score}`, right, top, 14, COL.hud2, 'right');
      if (g.paused) this.text('PAUSED · TAP', W / 2, H / 2 - 90, 18, COL.hud);
      return;
    }

    const score = Math.floor(g.score);
    const beating = g.best.score > 0 && score > g.best.score;
    this.text(String(score), W / 2, top, 32, COL.hud);
    this.text(`BEST ${Math.max(g.best.score, score)}`, right, top, 14, beating ? COL.green : COL.hud2, 'right');
    if (g.newBestAt >= 0 && g.time - g.newBestAt < 0.9 && g.phase === 'run') this.text('NEW BEST', W / 2, top + 38, 14, COL.green);

    // Multiplier + silence meter
    const mx = portrait ? W / 2 - 32 : m;
    const my = portrait ? top + 42 : top;
    const since = g.time - g.multChangedAt;
    const popS = g.multUp && since < 0.15 ? 1 + 0.4 * (1 - since / 0.15) : 1;
    const flash = !g.multUp && since < 0.1;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(popS, popS);
    this.text(`x${g.mult}`, 0, 0, 24, flash ? COL.hud : COL.green, 'left');
    ctx.restore();
    let fill = g.mult >= CFG.maxMult ? 1 : g.silentAcc / CFG.silenceStepS;
    let a = 1;
    if (g.mult >= CFG.maxMult) a = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(g.time * Math.PI * 4));
    if (g.phase === 'dead') fill = 0;
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = COL.green;
    ctx.fillRect(mx, my + 30, 64, 6);
    ctx.globalAlpha = a;
    ctx.fillRect(mx, my + 30, 64 * clamp(fill, 0, 1), 6);
    ctx.globalAlpha = 1;

    if (g.phase === 'dead') {
      const t = g.time - g.deadAt;
      if (t >= CFG.deathLockS) {
        const isBest = g.lastRunNewBest;
        const sc = isBest ? 1 + 0.3 * Math.max(0, 1 - (t - CFG.deathLockS) / 0.2) : 1;
        ctx.save();
        ctx.translate(W / 2, H / 2 - 70);
        ctx.scale(sc, sc);
        this.text(String(score), 0, 0, 48, isBest ? COL.green : COL.hud);
        ctx.restore();
        this.text(isBest ? 'NEW BEST' : `BEST ${g.best.score}`, W / 2, H / 2 - 12, 14, isBest ? COL.green : COL.hud2);
        this.text(`longest silence ${g.longestSilence.toFixed(1)}s`, W / 2, H / 2 + 10, 14, COL.hud2);
        this.text('TAP', W / 2, H / 2 + 40, 16, COL.hud2);
      }
    }
    if (g.paused) this.text('PAUSED · TAP', W / 2, H / 2 - 90, 18, COL.hud);
  }
}
