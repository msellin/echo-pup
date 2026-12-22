# PING — Prototype Test Plan

Targets: desktop (Chrome, Safari, Firefox), iOS Safari, Android Chrome. Single HTML file.

## Input
- [ ] Click, spacebar and touch each emit exactly one ping per press; holding space (key repeat) does not auto-ping
- [ ] One tap on a phone = one ping (no touch + emulated mouse double-fire); count pings and recoil
- [ ] Mobile: no scroll, pull-to-refresh, pinch/double-tap zoom, text selection or long-press callout during rapid tapping
- [ ] Space does not scroll the page; toggling and dragging debug sliders does not ping or restart
- [ ] Audio starts on the first tap/key in iOS Safari (with silent switch noted) and Android; no console errors; still works after backgrounding or a phone call

## Core rules
- [ ] Ring stays anchored at the world emit point, expands ~900 px/s, caps at ~50% screen width
- [ ] Walls: full bright 0.4 s, fade over 1.5 s to 12%, stay until off-screen; ~40 px lit zone always visible
- [ ] Each ping gives upward recoil; gravity pulls down
- [ ] Hitbox 3 px smaller than drawn and walls collide 2 px inside outline: grazes survive, clear contact with walls/spikes kills (also at max fall speed, no tunnelling)
- [ ] Score = distance x multiplier: +1 step per second silent, -1 per ping, clamped x1..x5
- [ ] Debug panel: key toggles it; radius, memory and anchor mode sliders apply live; hidden by default

## Fairness (run generator headless over 10,000+ seeds / long distances)
- [ ] Every hazard is revealable ≥700 ms before contact. Checked geometrically by `npm run fairness` (10,000 generated caves): for each obstacle, the best ping from any reachable position (any x before it, any y in the open gap) must light it ≥ `reactionS` before the player could first touch it, using the real speed ramp, world-anchored ring and hit radius. Exits non-zero on any violation. (Replaces the old closed-form formula.)
- [ ] Portrait: obstacles scroll on screen ≥0.7 s before contact (visible lead ≈ 0.82 × 400 units at ≤270 units/s ≈ 1.2 s).
- [ ] Re-check on narrowest portrait phone, widest desktop, after rotation and at max speed
- [ ] No gap smaller than player diameter + margin; every gap reachable with the real gravity/recoil/fall speed (autopilot bot survives all seeds)
- [ ] First seconds of a run are safe to learn in; nothing hazardous at spawn

## Restart and persistence
- [ ] Input lockout after death ≤300 ms (a panic-tap does not skip the death screen); then next input restarts within 250 ms
- [ ] The restarting input does not also cost a ping/multiplier step unexpectedly; no state leaks into the new run (walls, rings, velocity, timers)
- [ ] Best score and longest silence survive reload; a worse run does not overwrite them
- [ ] localStorage blocked, full, private mode or corrupt value: game still runs, no uncaught errors

## Display, timing, lifecycle
- [ ] Resize and orientation change mid-run: no crash, unfair death, stretched canvas or misaligned input
- [ ] High-DPI (DPR 2 and 3): crisp outlines; game speed and difficulty unchanged by DPR
- [ ] Safe areas / iOS toolbar collapse do not cover the player or HUD
- [ ] 60 Hz vs 120 Hz (and throttled 30 fps): same seed + input timestamps give the same trajectory, ring radius, fades and score
- [ ] Hide tab / lock phone / switch apps mid-run: pauses, dt clamped, no death or score jump on return; resuming keeps the exact velocity (pausing must never change physics: it would be a free move on the leaderboard)

## Performance and size
- [ ] Stable 60 fps on a mid-range phone with several rings and many faded walls
- [ ] 15-minute session: heap flat after GC; off-screen walls, rings and audio nodes are released
- [ ] 50 quick restarts: no extra animation loops, listeners or speed-up
- [ ] Single file loads with no external requests; size recorded (goal <200 KB); playable <2 s on 4G

## Playtest-day smoke test (5 minutes before handing to friends)
- [ ] Open the exact shared link/file on an iPhone and an Android phone: it loads and sound plays after first tap
- [ ] Play 3 runs by touch: one ping per tap, no zoom/scroll, restart works
- [ ] Same on a laptop with spacebar and mouse
- [ ] Switch away and back mid-run: no instant death
- [ ] Beat your best, reload: score kept; debug panel is hidden and friends cannot open it by tapping
