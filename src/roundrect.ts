// Browsers from before 2022-2023 cannot draw rounded boxes (one player's did fail, 25 Dec 2026): the hat, the win sign and the share poster need them.
export function addRoundRect(proto: CanvasRenderingContext2D) {
  if (typeof proto.roundRect === 'function') return;
  // Only what the game uses: one radius for all corners.
  proto.roundRect = function (x: number, y: number, w: number, h: number, r = 0) {
    const q = Math.min(r as number, w / 2, h / 2);
    this.moveTo(x + q, y);
    this.arcTo(x + w, y, x + w, y + h, q);
    this.arcTo(x + w, y + h, x, y + h, q);
    this.arcTo(x, y + h, x, y, q);
    this.arcTo(x, y, x + w, y, q);
    this.closePath();
    this.moveTo(x, y); // the built-in one ends here too
  };
}
if (typeof CanvasRenderingContext2D !== 'undefined') addRoundRect(CanvasRenderingContext2D.prototype);
