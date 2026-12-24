// The 30 caves of "Way home", a ladder: 1-10 for weak players to climb, 11-20 for middle ones, 21-30 for strong ones.
// Chosen by sim/wayhome.ts (docs/sim-wayhome.md); these seeds are public. `m` is the length in metres, `best` the
// highest flying score found (no finish bonus). Change the generator or physics and every cave has to be chosen again.
export const CAVES: { seed: number; m: number; best: number }[] = [
  { seed: 90864356, m: 120, best: 420 }, // 1
  { seed: 3756356887, m: 130, best: 462 }, // 2
  { seed: 352843349, m: 150, best: 547 }, // 3
  { seed: 1022765304, m: 160, best: 593 }, // 4
  { seed: 451941547, m: 180, best: 681 }, // 5
  { seed: 1892076630, m: 200, best: 764 }, // 6
  { seed: 988662946, m: 220, best: 853 }, // 7
  { seed: 755932176, m: 240, best: 938 }, // 8
  { seed: 3621888665, m: 300, best: 1197 }, // 9
  { seed: 3320414196, m: 270, best: 1068 }, // 10
  { seed: 586812135, m: 290, best: 1155 }, // 11
  { seed: 1893417393, m: 340, best: 1368 }, // 12
  { seed: 1878224886, m: 320, best: 1281 }, // 13
  { seed: 3979013232, m: 360, best: 1451 }, // 14
  { seed: 3218799838, m: 380, best: 1535 }, // 15
  { seed: 4023179709, m: 400, best: 1622 }, // 16
  { seed: 1562943619, m: 420, best: 1712 }, // 17
  { seed: 1225146126, m: 450, best: 1841 }, // 18
  { seed: 3242818638, m: 470, best: 1925 }, // 19
  { seed: 3108876562, m: 500, best: 2048 }, // 20
  { seed: 3951640878, m: 600, best: 2481 }, // 21
  { seed: 3204556821, m: 500, best: 2055 }, // 22
  { seed: 1157774931, m: 550, best: 2271 }, // 23
  { seed: 79727835, m: 640, best: 2654 }, // 24
  { seed: 382893120, m: 760, best: 3167 }, // 25
  { seed: 653356472, m: 800, best: 3343 }, // 26
  { seed: 2819365224, m: 750, best: 3126 }, // 27
  { seed: 47797339, m: 900, best: 3766 }, // 28
  { seed: 2224855971, m: 1010, best: 4245 }, // 29
  { seed: 1888289620, m: 1170, best: 4924 }, // 30
];
