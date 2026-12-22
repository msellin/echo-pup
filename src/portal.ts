// Portal SDK hooks (only in portal builds: PING_PORTAL=crazygames). Everything here is best-effort: if the SDK is
// missing, blocked or "disabled" (any non-CrazyGames domain), the game runs exactly as on our own site.
// CrazyGames docs (2026-12): SDK v3 script in <head>, `await SDK.init()`, gameplayStart/Stop, respect
// `game.settings.muteAudio`, midgame ads only between runs with all three callbacks, mute only once the ad starts.
import { setForcedMute } from './audio';

declare const __PORTAL__: string;
export const PORTAL = __PORTAL__;

type Sdk = {
  environment: string;
  init(): Promise<void>;
  game: {
    gameplayStart(): void;
    gameplayStop(): void;
    settings?: { muteAudio?: boolean };
    addSettingsChangeListener?(fn: (s: { muteAudio?: boolean }) => void): void;
  };
  ad: { requestAd(kind: 'midgame' | 'rewarded', cb: { adStarted(): void; adFinished(): void; adError(e: unknown): void }): void };
};
let sdk: Sdk | null = null;
let adOn = false;
let adReq = 0; // which ad request a failsafe timer belongs to
let adPending = false; // requested, not yet finished: input stays blocked so a run can't start under an incoming ad
let wantPlaying = false; // the game's own state, kept even before the SDK is ready
let portalMute = false;
let playing = false;
let runsSinceAd = 0;

const applyMute = () => setForcedMute(adOn || portalMute);

export async function initPortal() {
  if (PORTAL !== 'crazygames') return;
  const cg = (window as unknown as { CrazyGames?: { SDK?: Sdk } }).CrazyGames?.SDK;
  if (!cg) return;
  try {
    await cg.init();
    if (cg.environment === 'disabled') return;
    sdk = cg;
    portalMute = !!cg.game.settings?.muteAudio;
    applyMute();
    cg.game.addSettingsChangeListener?.((s) => {
      portalMute = !!s.muteAudio;
      applyMute();
    });
    if (wantPlaying) startNow(); // a run began before init finished: send the start CrazyGames missed
  } catch {
    sdk = null;
  }
}

/** True while an ad is on screen: the game ignores input then. */
export const adPlaying = () => adOn || adPending;

export function portalRunStart() {
  wantPlaying = true;
  startNow();
}

function startNow() {
  if (!sdk || playing) return;
  playing = true;
  try {
    sdk.game.gameplayStart();
  } catch {
    /* ignore */
  }
}

/** A run ended. Every few runs, ask for a midgame ad on the death screen (CrazyGames decides the real frequency). */
export function portalRunEnd() {
  wantPlaying = false;
  if (!sdk || !playing) return;
  playing = false;
  try {
    sdk.game.gameplayStop();
  } catch {
    /* ignore */
  }
  if (++runsSinceAd < 3) return; // let a new player get some play in before any ad
  const done = () => {
    adOn = false;
    adPending = false;
    applyMute();
  };
  adPending = true;
  const req = ++adReq;
  setTimeout(() => {
    if (req === adReq && !adOn) adPending = false; // failsafe for THIS request only: the SDK never answered
  }, 15000);
  try {
    sdk.ad.requestAd('midgame', {
      adStarted: () => {
        adOn = true;
        runsSinceAd = 0;
        applyMute();
      },
      adFinished: done,
      adError: done,
    });
  } catch {
    done();
  }
}
