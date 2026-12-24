// The ten caves of "Way home", easiest first. Chosen by sim/wayhome.ts (docs/sim-wayhome.md); these seeds are public.
// `m` is the length in metres, `best` the highest flying score found (no finish bonus). Change the generator or physics
// and every cave here has to be chosen again.
export const CAVES: { seed: number; m: number; best: number }[] = [
  { seed: 3719283345, m: 250, best: 974 }, // 1
  { seed: 3778627821, m: 270, best: 1066 }, // 2
  { seed: 2449871804, m: 300, best: 1196 }, // 3
  { seed: 1429614700, m: 300, best: 1197 }, // 4
  { seed: 706449884, m: 330, best: 1328 }, // 5
  { seed: 194846890, m: 370, best: 1497 }, // 6
  { seed: 2267771850, m: 380, best: 1541 }, // 7
  { seed: 3969777069, m: 420, best: 1707 }, // 8
  { seed: 3227495695, m: 460, best: 1876 }, // 9
  { seed: 3611873254, m: 500, best: 2055 }, // 10
];
