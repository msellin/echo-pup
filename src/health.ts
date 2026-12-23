// How the game runs on real devices: the smoothness of each run (sent with its play stats, src/telemetry.ts) and errors.
// No names or ids go with an error, links are cut out of it, and the device is only a rough kind.
import { BUILD_ID } from './config';

const SLOW_MS = 40; // a frame longer than this (under 25 a second) is seen as a stutter
let frames = 0;
let ms = 0;
let slow = 0;
let worst = 0;
let url = '';
/** One drawn frame of a run, `d` ms after the one before. */
export function frameTook(d: number) {
  if (d <= 0 || d > 1000) return; // the page was in the background
  frames++;
  ms += d;
  if (d > SLOW_MS) slow++;
  if (d > worst) worst = d;
}

export interface Smooth {
  fps: number; // frames a second over the run
  slowPct: number; // share of frames over SLOW_MS
  worstMs: number;
  on: string; // deviceKind()
}
/** The run just ended: its smoothness, and start counting anew. */
export function takeSmooth(): Smooth | null {
  const r = frames < 30 ? null : { fps: Math.round((frames * 1000) / ms), slowPct: +((100 * slow) / frames).toFixed(1), worstMs: Math.round(worst), on: deviceKind() };
  frames = ms = slow = worst = 0;
  return r;
}

/** "android", "ios", "mac", "windows" or "other", with "-fb" in the Facebook or Instagram app's own browser. */
export function deviceKind(ua = navigator.userAgent, touch = navigator.maxTouchPoints): string {
  const os = /android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && touch > 1) ? 'ios' : /macintosh/i.test(ua) ? 'mac' : /windows/i.test(ua) ? 'windows' : 'other';
  return os + (/FBAN|FBAV|FB_IAB|Instagram/.test(ua) ? '-fb' : '');
}

/** Links out, one line, not too long: a link can hold a group code. */
export const cleanError = (s: string, max: number) => s.replace(/\b[a-z-]+:\/\/[^\s)]*?(:\d+:\d+)?(?=[\s),]|$)/gi, (_, at?: string) => `page${at ?? ''}`).replace(/\s+/g, ' ').trim().slice(0, max);

const sent = new Set<string>();
function report(message: string, stack: string) {
  const msg = cleanError(message, 160);
  // Nothing useful: errors of other scripts (browser add-ons, the Facebook app's own) arrive without details.
  if (!msg || /^script error/i.test(msg) || /(chrome|moz|safari-web)-extension:|iabjs:/i.test(stack)) return;
  if (sent.size >= 3 || sent.has(msg)) return; // the frame loop can repeat one error 60 times a second
  sent.add(msg);
  const place = cleanError(stack.split('\n').filter((l) => /:\d+:\d+/.test(l)).slice(0, 2).join(' < '), 160);
  void fetch(url, { method: 'POST', body: JSON.stringify({ msg, place, on: deviceKind(), build: BUILD_ID }), keepalive: true }).catch(() => {});
}
export function watchErrors(api: string) {
  url = `${api}/api/error`;
  addEventListener('error', (e) => e instanceof ErrorEvent && report(e.message, e.error?.stack ?? `at ${e.filename}:${e.lineno}:${e.colno}`));
  addEventListener('unhandledrejection', (e) => report(`promise: ${e.reason?.message ?? e.reason}`, String(e.reason?.stack ?? '')));
}
