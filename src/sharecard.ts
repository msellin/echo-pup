// The poster behind Share: 1080x1350 (the tallest shape chat apps and Instagram show whole). Score, stars, the bat and
// our address. The cave on it is made up, so a poster never shows today's route. Drawing only.
import { STAR, starPath } from './finishview';
import { t } from './i18n';
import { LAMPS, WINTER, drawSnow, drawTree, hat, lamps, season } from './season';
import { batShape } from './render';

export interface CardInfo {
  head: string; // "I got out!", "Daily cave", "Endless"
  score: string;
  stars: number | null; // null: a mode without stars
  out: boolean;
  by: string; // "Margus · Wed 23 Dec"
  site: string; // '' on portals
}

const W = 1080;
const H = 1350;
const CYAN = '#00F5FF';

export function drawShareCard(c: CardInfo): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d')!;
  const wave = (px: number, k: number) => 26 * Math.sin(px / 150 + k) + 13 * Math.sin(px / 57 + k * 2.3);
  const band = (at: (px: number) => number, edge: number) => {
    const p = new Path2D();
    p.moveTo(-20, edge);
    for (let i = -20; i <= W + 20; i += 10) p.lineTo(i, at(i));
    p.lineTo(W + 20, edge);
    p.closePath();
    return p;
  };
  const text = (s: string, y: number, size: number, color: string, glow = 0, maxW = W - 120) => {
    x.font = `700 ${size}px "Chakra Petch", system-ui, sans-serif`;
    const w = x.measureText(s).width;
    if (w > maxW) x.font = `700 ${Math.floor((size * maxW) / w)}px "Chakra Petch", system-ui, sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.shadowColor = color;
    x.shadowBlur = glow;
    x.fillStyle = color;
    x.fillText(s, W / 2, y);
    x.shadowBlur = 0;
  };

  const snowLine = (p: Path2D) => {
    x.strokeStyle = WINTER.snow;
    x.lineWidth = 9;
    x.stroke(p);
  };
  const winter = season && lamps() > 0; // the scene with the player's tree is the hero, the score panel gets smaller
  const batY = winter ? 440 : 395;
  const batX = winter ? 340 : W / 2;
  if (c.out) {
    // Outside at last: the same evening sky as in the game.
    const sky = x.createLinearGradient(0, 0, 0, winter ? 860 : 760);
    for (const [at, col] of winter ? ([[0, '#0B2450'], [0.42, '#41548F'], [0.7, '#D98A72'], [0.88, '#F7C48C'], [1, '#F7C48C']] as const) : [[0, '#123A6E'], [0.42, '#6A7FB8'], [0.68, '#F0A079'], [0.9, '#FFDFA0'], [1, '#FFDFA0']] as const) sky.addColorStop(at, col);
    x.fillStyle = sky;
    x.fillRect(0, 0, W, H);
    x.fillStyle = season ? WINTER.far : '#7C6F86';
    const far = band((p) => (season ? 640 : 650) + 1.5 * wave(p, 1), H);
    x.fill(far);
    if (season) snowLine(far);
    x.fillStyle = season ? WINTER.near : '#2B4A55';
    const near = band((p) => (season ? 715 : 720) + 1.2 * wave(p, 4), H);
    x.fill(near);
    if (season) snowLine(near);
  } else {
    x.fillStyle = '#000';
    x.fillRect(0, 0, W, H);
    for (const [y, edge, k] of [[235, 0, 0.6], [640, H, 2.2]] as const) {
      const wall = band((p) => y + wave(p, k), edge);
      x.fillStyle = '#00333D';
      x.fill(wall);
      x.strokeStyle = CYAN;
      x.lineWidth = 6;
      x.shadowColor = CYAN;
      x.shadowBlur = 26;
      x.stroke(wall);
      x.shadowBlur = 0;
    }
  }
  // Sonar rings: what the game is about, also in daylight.
  for (const [r, a] of [[150, 0.9], [205, 0.45], [262, 0.2]]) {
    x.globalAlpha = a;
    x.strokeStyle = '#DFFFFF';
    x.lineWidth = 5;
    x.beginPath();
    x.arc(batX, batY, r, 0, 7);
    x.stroke();
  }
  x.globalAlpha = 1;
  x.save();
  x.translate(batX, batY + 20);
  x.rotate(-0.1);
  x.scale(8, 8);
  batShape(x, 1, false);
  hat(x);
  x.restore();

  if (winter) {
    drawTree(x, 790, 748, 455, lamps(), { night: !c.out });
    if (c.out) drawSnow(x, 0, 225, W, 530, 0, 50, 2.4);
  }

  // Everything to read sits on one dark panel, so it is clear on both backgrounds.
  const gold = c.out ? STAR : CYAN;
  x.fillStyle = 'rgba(0,10,16,.9)';
  x.strokeStyle = gold;
  x.lineWidth = 4;
  x.beginPath();
  x.roundRect(60, winter ? 775 : 590, W - 120, winter ? 385 : 560, 40);
  x.fill();
  x.stroke();
  text('ECHO PUP', 88, 112, CYAN, 40);
  text(t('Fly a bat through the dark. One button.'), 178, 42, '#FFFFFF');
  const top = winter ? 826 : c.stars === null ? 700 : 660;
  text(c.head, top, winter ? 50 : 64, gold);
  if (c.stars !== null)
    for (let i = 0; i < 3; i++) {
      x.save();
      x.translate(W / 2 + (i - 1) * (winter ? 92 : 130), winter ? 898 : 762);
      starPath(x, winter ? 36 : 50);
      x.lineJoin = 'round';
      x.lineWidth = 5;
      x.strokeStyle = i < c.stars ? STAR : 'rgba(255,255,255,.45)';
      x.fillStyle = STAR;
      if (i < c.stars) x.fill();
      x.stroke();
      x.restore();
    }
  text(c.score, winter ? 1024 : 915, winter ? 142 : 190, '#FFFFFF');
  if (c.by) text(c.by, winter ? 1122 : 1055, winter ? 36 : 44, '#C9FBFF', 0, W - 220);
  if (winter) text(t(lamps() >= LAMPS ? 'My tree is finished. Light yours!' : lamps() === 1 ? 'My tree: 1 lamp. Light yours!' : 'My tree: {n} lamps. Light yours!', { n: lamps() }), 1222, 58, '#FFE68A');
  else text(t('Can you beat it?'), c.site ? 1210 : 1250, 58, '#FFF04D');
  if (c.site) text(c.site, winter ? 1300 : 1290, 48, '#FFFFFF');
  return cv;
}
