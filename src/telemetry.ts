// Anonymous playtest stats: each finished run's log (src/stats.ts RunLog, no taps, no device details) goes to
// /api/run, so testers don't have to copy anything. Each run is sent once at death; it is sent again when the next run
// starts (now with the restart delay) and, if the player leaves instead, on page hide (restart delay stays empty = quit).
// Off in portal builds (PING_TELEMETRY=off): portals have their own analytics and consent rules.
import { RunLog, deviceId, loadRuns } from './stats';
import { API, getName, playerId } from './net';

declare const __TELEMETRY__: string;
export const telemetryOn = API !== null && __TELEMETRY__ !== 'off';

function send(log: RunLog | undefined, beacon = false) {
  if (!telemetryOn || !log) return;
  const body = JSON.stringify({ player: playerId, name: getName() || null, log: { ...log, dev: deviceId() } });
  const url = `${API}/api/run`;
  try {
    // text/plain keeps it a "simple" cross-origin request: no preflight, and sendBeacon accepts it.
    const blob = new Blob([body], { type: 'text/plain' });
    if (beacon && navigator.sendBeacon) navigator.sendBeacon(url, blob);
    else void fetch(url, { method: 'POST', body: blob, keepalive: true }).catch(() => {});
  } catch {
    /* stats are best-effort */
  }
}
let ran = false;
function count(path: string) {
  if (!telemetryOn) return;
  try {
    const url = `${API}/api/visit${path}`;
    if (navigator.sendBeacon) navigator.sendBeacon(url);
    else void fetch(url, { method: 'POST', keepalive: true }).catch(() => {});
  } catch {
    /* stats are best-effort */
  }
}
/** Page visits and how many of them had a run: two daily counters on the server, nothing about who. */
export const visit = {
  open: () => count(''),
  run() {
    if (!ran) count('?ran=1');
    ran = true;
  },
};
const last = () => loadRuns().slice(-1)[0];
let unsentRestart = false;

export const telemetry = {
  /** A run just ended (its log is already saved locally). */
  onDeath() {
    send(last());
    unsentRestart = true;
  },
  /** The player tapped retry: re-send the previous run, now with its restart delay. */
  onRestart() {
    if (unsentRestart) send(last());
    unsentRestart = false;
  },
  /** Page hidden or closed: make sure the last run is in (beacon survives unload). */
  onHide() {
    if (unsentRestart) send(last(), true);
  },
};
