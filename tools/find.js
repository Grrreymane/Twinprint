// 按“配方”随机找关卡，再爬山改良。只用规则引擎自带的求解器，所以新机制都认识。
// 用法: node tools/find.js 配方名 [重启次数=200] [种子=1]
// 找到的只是候选，要不要用、怎么改，还是人来看。
const E = require('../src/engine.js');
let seed = +process.argv[4] || 1;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const ri = n => (rnd() * n) | 0, pick = a => a[ri(a.length)];

// 配方：W、H 尺寸；walls 墙的数量范围；items 要摆的东西（每个可以写成 'x' 或 ['x', 半场 0/1/-1 随机]）；
// len 最短解的步数范围；need 必需的条件（见 check）；min 解里至少出现几次 { morph, twin, brk, used, rev }
const RECIPES = {
  crack2: { W: 6, H: 2, walls: [2, 5], items: ['x', 'x', 'x', 's'], len: [8, 14], need: ['crack', 'mimic'], min: { brk: 2 } },
  crackBird: { W: 6, H: 2, walls: [2, 5], items: ['x', 'x', 'x', 'v', '~'], len: [8, 15], need: ['crack', 'mimic', 'bird'], min: { brk: 1 } },
  crackBall: { W: 6, H: 2, walls: [2, 5], items: ['x', 'x', 'x', 'x', 'o'], len: [7, 14], need: ['crack', 'mimic', 'ball'], min: { brk: 3 } },
  once2: { W: 6, H: 2, walls: [2, 5], items: ['S', 'O'], len: [9, 16], need: ['once', 'twin'], min: { used: 2 } },
  onceBird: { W: 6, H: 2, walls: [2, 5], items: ['V', '~', '~', '~'], len: [8, 16], need: ['once', 'bird'], min: { used: 1, twin: 1 } },
  onceStone: { W: 6, H: 2, walls: [2, 5], items: ['S', 'S', 'a', 'A'], len: [9, 16], need: ['once', 'twin'], min: { used: 2 } },
  rev2: { W: 7, H: 2, walls: [2, 6], items: ['r'], len: [8, 14], need: ['rev'], min: { rev: 3 } },
  revTwin: { W: 6, H: 2, walls: [2, 5], items: ['r', 's'], len: [9, 16], need: ['rev', 'twin'], min: { rev: 3, twin: 1 } },
  rev3: { W: 5, H: 3, walls: [2, 5], items: ['r'], len: [9, 15], need: ['rev'], min: { rev: 4 } },
  revPlate: { W: 6, H: 2, walls: [2, 5], items: ['r', 'a', 'A'], len: [9, 16], need: ['rev'], min: { rev: 3 } },
  revOnce: { W: 6, H: 2, walls: [2, 5], items: ['R', 's'], len: [9, 16], need: ['rev', 'once', 'twin'], min: { rev: 2, used: 1 } },
  // —— 两行的走道关（lane）——
  lRev: { W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['r'], len: [7, 12], need: ['rev'], min: { rev: 3 } },
  lRevS: { W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['r', 's'], len: [8, 14], need: ['rev', 'twin'], min: { rev: 2, twin: 1 } },
  lRevX: { W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['r', 'x', 'x'], len: [8, 14], need: ['rev', 'crack'], min: { rev: 2, brk: 1 } },
  lRevA: { W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['r', 'a', 'A'], len: [8, 14], need: ['rev'], min: { rev: 3 } },
  lOnce: { W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: [['S', 'lane'], ['O', 'lane'], '='], len: [8, 14], need: ['once', 'twin'], min: { used: 2 } },
  lOnceR: { W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: [['R', 'lane'], ['S', 'lane']], len: [8, 14], need: ['once', 'twin'], min: { used: 2, rev: 1 } },
  lOnceV: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: [['V', 'lane'], '~', '~', 'x'], len: [8, 14], need: ['once', 'bird'], min: { used: 1, twin: 1 } },
  lCrack: { W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['x', 'x', 'x', 's'], len: [8, 13], need: ['crack', 'mimic'], min: { brk: 2 } },
  lCrackO: { W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['x', 'x', 'x', 'o', '='], len: [7, 13], need: ['crack', 'ball'], min: { brk: 2 } },
  lFinal: { W: 8, H: 2, lane: 'mirror', walls: [0, 2], items: ['r', ['S', 'lane'], 'x', 'x', 'v', '~'], len: [12, 20], need: ['rev', 'once', 'crack', 'bird'], min: { rev: 2, brk: 1, used: 1, twin: 1 } },
  lRev9: { W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['r'], len: [7, 10], need: ['rev'], min: { rev: 2 } },
  lRevX2: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: ['r', 'x', 'x'], len: [7, 12], need: ['rev', 'crack'], min: { rev: 2, brk: 1 }, max: { morph: 3 } },
  lRevA2: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: ['r', 'a', 'A'], len: [7, 12], need: ['rev'], min: { rev: 2 }, max: { morph: 3 } },
  lRevT: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: ['r'], len: [7, 12], need: ['rev', 'twin'], min: { rev: 2, twin: 1 }, max: { morph: 4 } },
  lOnce2: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: [['S', 'lane'], ['O', 'lane'], '='], len: [8, 12], need: ['once', 'twin'], min: { used: 2 }, max: { twin: 2 } },
  lOnceX: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: [['S', 'lane'], 'x', 'x'], len: [8, 13], need: ['once', 'crack'], min: { used: 1, brk: 1 }, max: { twin: 2 } },
  lCrack2: { W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['x', 'x', 'x'], len: [8, 13], need: ['crack'], min: { brk: 2 } },
  lCrackS: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: ['x', 'x', 's'], len: [8, 13], need: ['crack', 'mimic'], min: { brk: 1 }, max: { morph: 3 } },
  room: { W: 5, H: 3, walls: [1, 3], items: [['x', 0], ['x', 0], ['x', 0], ['x', 0], ['x', 0], ['x', 0], ['x', 0]], len: [8, 13], need: ['crack'], min: { brk: 4 } },
  lFin2: { W: 8, H: 2, lane: 'mirror', walls: [0, 2], items: ['r', ['S', 'lane'], 'x', 'x'], len: [12, 17], need: ['rev', 'once', 'crack', 'twin'], min: { rev: 2, brk: 1, used: 1, twin: 1 }, max: { twin: 3, morph: 6 } },
  lFin3: { W: 8, H: 2, lane: 'mirror', walls: [0, 2], items: ['r', ['V', 'lane'], 'x', 'x', '~'], len: [12, 17], need: ['rev', 'once', 'crack', 'bird'], min: { rev: 2, brk: 1, used: 1 }, max: { twin: 3, morph: 6 } },
  lFin4: { W: 8, H: 2, lane: 'mirror', walls: [0, 2], items: ['r', ['O', 'lane'], 'x', 'x', '='], len: [12, 17], need: ['rev', 'once', 'crack', 'ball'], min: { rev: 2, brk: 1, used: 1 }, max: { twin: 3, morph: 6 } },
  lOnceA: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: [['S', 'lane'], 'a', 'A'], len: [9, 13], need: ['once', 'twin'], min: { used: 1, twin: 1 }, max: { twin: 3, morph: 4 } },
  lOnceXX: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: [['S', 'lane'], 'x', 'x'], len: [9, 14], need: ['once', 'twin'], min: { used: 1, brk: 1 }, max: { twin: 2, morph: 3 }, hard: ['crack'] },
  lOnceOO: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: [['O', 'lane'], '=', 'x'], len: [9, 14], need: ['once', 'twin'], min: { used: 1, brk: 1 }, max: { twin: 2, morph: 3 }, hard: ['crack'] },
  // —— v0.13：把机制做透 ——
  tw2: { W: 6, H: 2, lane: 'mirror', walls: [0, 2], items: ['s'], len: [7, 12], need: ['twin'], min: { twin: 4 }, max: { morph: 6 } },
  tw2b: { W: 6, H: 2, lane: 'mirror', walls: [0, 2], items: ['s', 's'], len: [7, 12], need: ['twin'], min: { twin: 4 }, max: { morph: 6 } },
  ballDoor: { W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['o', 'a', 'A'], len: [6, 11], need: ['ball'], min: {}, max: { morph: 3 } },
  ballDoorF: { W: 6, H: 2, lane: 'far', walls: [0, 1], items: ['o', 'a', 'A'], len: [6, 11], need: ['ball'], min: {}, max: { morph: 3 } },
  ballPlate: { W: 6, H: 2, lane: 'far', walls: [0, 1], items: ['o', ['a', 'lane'], 'A', 's'], len: [6, 12], need: ['ball'], min: {}, max: { morph: 3 }, hard: ['stone'] },
  ballTwin: { W: 6, H: 2, lane: 'mirror', walls: [0, 2], items: ['o', '='], len: [6, 11], need: ['ball', 'twin'], min: { twin: 2 }, max: { morph: 4 } },
  ballCopy: { W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['o', '=', '=', '='], len: [6, 12], need: ['ball', 'twin'], min: { twin: 1 }, max: { morph: 4 } },
  birdLand: { W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['v', 's', '~', '~'], len: [7, 12], need: ['bird', 'stone'], min: {}, max: { morph: 4 } },
  crackBallX: { W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['o', 'x', 'x', 'x'], len: [6, 11], need: ['ball', 'crack'], min: { brk: 2 }, max: { morph: 3 } },
  crackBirdX: { W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['v', 'x', 'x', '~'], len: [6, 11], need: ['bird', 'crack'], min: { brk: 1 }, max: { morph: 3 } },
  onceShare: { W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['S', '=', 'o'], len: [7, 12], need: ['once', 'twin'], min: { used: 1, twin: 2 }, max: { morph: 5 } },
  revTwin2: { W: 7, H: 2, lane: 'mirror', walls: [0, 1], items: ['r', 's'], len: [7, 12], need: ['rev', 'twin'], min: { twin: 2, rev: 2 }, max: { morph: 5 } },
  revDoor: { W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['r', 'a', 'A'], len: [7, 12], need: ['rev'], min: { rev: 2 }, max: { morph: 3 } },
  revCrack: { W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['r', 'x', 'x'], len: [7, 12], need: ['rev', 'crack'], min: { rev: 2, brk: 1 }, max: { morph: 3 } },
  // clean：偏好唯一解、死路少、状态少的关（读得懂）
  cBirdDoor: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['v', 'a', 'A', '~'], len: [6, 12], need: ['bird', 'twin'], min: { twin: 2 }, max: { morph: 4 } },
  cCrackTwin: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['s', 'x', 'x'], len: [6, 12], need: ['crack', 'twin'], min: { twin: 2, brk: 1 }, max: { morph: 4 } },
  cCrackBall: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['o', 'x', 'x', 'x', '='], len: [5, 11], need: ['crack', 'ball'], min: { brk: 2 }, max: { morph: 3 } },
  cOnceBird: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['V', '~', '~'], len: [6, 12], need: ['once', 'bird'], min: { used: 1 }, max: { morph: 4 } },
  cRevTwin: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['r', 's'], len: [6, 12], need: ['rev', 'twin'], min: { twin: 2, rev: 2 }, max: { morph: 4 } },
  cRevDoor: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['r', 'a', 'A'], len: [6, 12], need: ['rev'], min: { rev: 2 }, max: { morph: 3 } },
  cRevCrack: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['r', 'x', 'x'], len: [6, 12], need: ['rev', 'crack'], min: { rev: 2, brk: 1 }, max: { morph: 3 } },
  cRevBall: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['r', 'o', '='], len: [6, 12], need: ['rev', 'ball'], min: { rev: 1 }, max: { morph: 4 } },
  cBirdBall: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['v', 'o', '~', '='], len: [6, 12], need: ['bird', 'ball'], min: {}, max: { morph: 4 } },
  cOnceCrack: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: [['S', 'lane'], 'x', 'x'], len: [6, 12], need: ['once', 'crack'], min: { used: 1, brk: 1 }, max: { morph: 4 } },
  cRevOnce: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['R', 's'], len: [6, 12], need: ['rev', 'once', 'twin'], min: { used: 1, rev: 1 }, max: { morph: 5 } },
  cBirdRev: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['v', 'r', '~'], len: [6, 12], need: ['bird', 'rev'], min: { rev: 1 }, max: { morph: 4 } },
  cStoneTwin: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [1, 3], items: ['s'], len: [6, 12], need: ['twin'], min: { twin: 4 }, max: { morph: 6 } },
  cBallDoorTwin: { clean: 1, W: 6, H: 2, lane: 'mirror', walls: [0, 1], items: ['o', 'a', 'A', '='], len: [6, 12], need: ['ball', 'twin'], min: { twin: 2 }, max: { morph: 4 } },
  fA: { clean: 1, W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: [['O', 'lane'], '=', '=', 'r'], len: [11, 18], need: ['once', 'ball', 'rev', 'twin'], min: { twin: 1, used: 1 }, max: { morph: 6 } },
  fB: { clean: 1, W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['O', '=', 'x', 'x'], len: [10, 18], need: ['once', 'ball', 'crack', 'twin'], min: { used: 1, brk: 1 }, max: { morph: 6 } },
  fC: { clean: 1, W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['V', '~', '~', 'x', 'x'], len: [10, 18], need: ['once', 'bird', 'crack', 'twin'], min: { used: 1, brk: 1 }, max: { morph: 6 } },
  fD: { clean: 1, W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: [['S', 'lane'], 'r', 'x', 'x'], len: [11, 18], need: ['once', 'rev', 'crack', 'twin'], min: { used: 1, brk: 1 }, max: { morph: 6 } },
  fE: { clean: 1, W: 7, H: 2, lane: 'mirror', walls: [0, 2], items: ['O', '=', 'r', 'x', 'x'], len: [11, 18], need: ['once', 'ball', 'rev', 'crack'], min: { used: 1, brk: 1 }, max: { morph: 6 } },
  // —— v0.15：把重复的关做成三行的小房间，路线有分岔（vert 奖励解里的上下移动）——
  rAgain: { clean: 1, vert: 0.4, W: 5, H: 3, walls: [2, 6], items: ['s'], len: [7, 13], need: ['stone'], min: { revert: 1 }, max: { morph: 4 } },
  rHot: { clean: 1, vert: 0.4, W: 5, H: 3, walls: [2, 6], items: ['S'], len: [8, 14], need: ['once', 'twin'], min: { used: 1, twin: 2 }, max: { morph: 4 } },
  rFerry: { clean: 1, vert: 0.4, W: 5, H: 3, walls: [2, 6], items: ['v', '~', '~'], len: [8, 14], need: ['bird', 'twin'], min: { twin: 2 }, max: { morph: 4 } },
  rCopyV: { clean: 1, vert: 0.4, W: 5, H: 3, walls: [2, 6], items: ['v', '~', '~', '~'], len: [7, 14], need: ['bird', 'twin'], min: { copy: 1 }, max: { morph: 5 } },
  rBite: { clean: 1, vert: 0.4, W: 5, H: 3, walls: [2, 6], items: ['O', '=', '='], len: [6, 12], need: ['once', 'ball'], min: { used: 1 }, max: { morph: 3 } },
  rX3: { clean: 1, vert: 0.4, W: 6, H: 3, walls: [3, 8], items: ['o', 's', 'a', 'A', '='], len: [9, 16], need: ['ball', 'stone', 'twin'], min: { twin: 2 }, max: { morph: 6 } },
  rCrackRev: { clean: 1, vert: 0.4, W: 5, H: 3, walls: [2, 6], items: ['r', 'x', 'x', 'x'], len: [8, 14], need: ['rev', 'crack'], min: { brk: 1, rev: 2 }, max: { morph: 4 } },
  rCrackStone: { clean: 1, vert: 0.4, W: 5, H: 3, walls: [2, 6], items: ['s', 'x', 'x', 'a', 'A'], len: [8, 14], need: ['crack', 'stone'], min: { brk: 1 }, max: { morph: 4 } },
  rRevDoor: { clean: 1, vert: 0.4, W: 5, H: 3, walls: [2, 6], items: ['r', 'a', 'A'], len: [8, 14], need: ['rev'], min: { rev: 2 }, max: { morph: 4 } },
  rX3b: { clean: 1, vert: 0.4, sym: 1, W: 6, H: 3, walls: [3, 8], items: ['o', 's', 'a', 'A', '='], len: [9, 16], need: ['ball', 'stone', 'twin', 'door'], min: { twin: 2 }, max: { morph: 6 } },
  rRevDoorB: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['r', 'a', 'A'], len: [8, 14], need: ['rev', 'door'], min: { rev: 2 }, max: { morph: 4 } },
  rCrackRevB: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['r', 'x', 'x', 'x'], len: [8, 13], need: ['rev', 'crack'], min: { brk: 1, rev: 2 }, max: { morph: 4 } },
  rAgainS: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['s'], len: [7, 13], need: ['stone'], min: { revert: 1 }, max: { morph: 4 } },
  rHotS: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['S'], len: [8, 14], need: ['once', 'twin'], min: { used: 1, twin: 2 }, max: { morph: 4 } },
  rFerryS: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', '~', '~'], len: [8, 14], need: ['bird', 'twin'], min: { twin: 2 }, max: { morph: 4 } },
  rCopyS: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', '~', '~', '~'], len: [7, 14], need: ['bird', 'twin'], min: { copy: 1 }, max: { morph: 5 } },
  rBiteS: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: [['O', -1], '=', '='], len: [6, 12], need: ['once', 'ball'], min: { used: 1 }, max: { morph: 3 } },
  // —— v0.16：多做房间关，每章都有由浅到深的房间，后面的章节把前面的机制带回来 ——
  rMirrorE: { clean: 1, vert: 0.6, sym: 1, W: 5, H: 3, walls: [3, 7], items: [], len: [5, 9], need: [], min: { vert: 2 }, max: { morph: 0 } },
  rStoneE: { clean: 1, vert: 0.5, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['s'], len: [6, 10], need: ['stone'], min: { vert: 1 }, max: { morph: 2 } },
  rSwapE: { clean: 1, vert: 0.5, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['s'], len: [6, 11], need: ['stone', 'twin'], min: { twin: 2, vert: 1 }, max: { morph: 3 } },
  rSwap2: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['s', 's'], len: [9, 15], need: ['twin'], min: { twin: 4 }, max: { morph: 6 } },
  rDoorE: { clean: 1, vert: 0.5, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['s', 'a', 'A'], len: [7, 12], need: ['stone', 'door'], min: { vert: 1 }, max: { morph: 3 } },
  rDoor2: { clean: 1, vert: 0.4, sym: 1, W: 6, H: 3, walls: [3, 8], items: ['s', 'a', 'A', 'b', 'B'], len: [10, 16], need: ['stone', 'door'], min: { revert: 1, vert: 1 }, max: { morph: 5 } },
  rBallE: { clean: 1, vert: 0.5, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['o', '='], len: [6, 11], need: ['ball'], min: { vert: 1 }, max: { morph: 2 } },
  rBallSw: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['o', '=', '='], len: [8, 14], need: ['ball', 'twin'], min: { twin: 2 }, max: { morph: 4 } },
  rBallDoorR: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['o', 'a', 'A'], len: [8, 14], need: ['ball', 'door'], min: {}, max: { morph: 3 } },
  rBirdDoorR: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', '~', 'a', 'A'], len: [8, 14], need: ['bird', 'door'], min: {}, max: { morph: 4 } },
  rBirdBallR: { clean: 1, vert: 0.4, sym: 1, W: 6, H: 3, walls: [3, 8], items: ['v', 'o', '~', '='], len: [10, 16], need: ['bird', 'ball'], min: {}, max: { morph: 5 } },
  rCrackS: { clean: 1, vert: 0.5, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['x', 'x', 'x', 's'], len: [7, 12], need: ['crack', 'stone'], min: { brk: 1 }, max: { morph: 3 } },
  rCrackBallR: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['o', 'x', 'x', 'x', '='], len: [8, 14], need: ['crack', 'ball'], min: { brk: 2 }, max: { morph: 4 } },
  rCrackBirdR: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', '~', 'x', 'x', 'x'], len: [8, 14], need: ['crack', 'bird'], min: { brk: 1 }, max: { morph: 4 } },
  rOncePocketR: { clean: 1, vert: 0.5, sym: 1, W: 5, H: 3, walls: [2, 6], items: [['V', -1], '~', '~'], len: [8, 14], need: ['once', 'bird'], min: { used: 1, vert: 2 }, max: { morph: 4 } },
  rOnceCopyR: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['O', '=', '='], len: [8, 14], need: ['once', 'ball', 'twin'], min: { used: 1, copy: 1 }, max: { morph: 5 } },
  rOnceCrackR: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['S', 'x', 'x'], len: [8, 14], need: ['once', 'crack'], min: { used: 1, brk: 1 }, max: { morph: 4 } },
  rRevE: { clean: 1, vert: 0.5, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['r'], len: [6, 11], need: ['rev'], min: { vert: 1, rev: 2 }, max: { morph: 2 } },
  rRevBallR: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['r', 'o', '='], len: [9, 15], need: ['rev', 'ball'], min: { rev: 2 }, max: { morph: 4 } },
  rRevDoorR: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['r', 'a', 'A'], len: [8, 14], need: ['rev', 'door'], min: { rev: 2 }, max: { morph: 3 } },
  rRevBirdR: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['r', 'v', '~'], len: [8, 14], need: ['rev', 'bird'], min: { rev: 2 }, max: { morph: 4 } },
  xBallCrackDoor: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, W: 6, H: 3, walls: [3, 8], items: ['o', 'x', 'x', 'a', 'A', '='], len: [12, 20], need: ['ball', 'crack', 'door'], min: { brk: 1 }, max: { morph: 6 } },
  xRevOnceSwap: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, W: 6, H: 3, walls: [3, 8], items: ['r', 'S', 'x', 'x'], len: [12, 20], need: ['rev', 'once', 'twin'], min: { used: 1, twin: 2 }, max: { morph: 6 } },
  xBirdBallCopy: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, W: 6, H: 3, walls: [3, 8], items: ['v', 'o', '~', '=', '~'], len: [12, 20], need: ['bird', 'ball', 'twin'], min: { copy: 1 }, max: { morph: 7 } },
  xStoneBirdDoor: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, W: 6, H: 3, walls: [3, 8], items: ['s', 'v', '~', 'a', 'A'], len: [12, 20], need: ['stone', 'bird', 'door'], min: { twin: 2 }, max: { morph: 7 } },
  xRevBallCrack: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, W: 6, H: 3, walls: [3, 8], items: ['r', 'o', '=', 'x', 'x'], len: [12, 20], need: ['rev', 'ball', 'crack'], min: { brk: 1 }, max: { morph: 6 } },
  xOnceBirdDoor: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, W: 6, H: 3, walls: [3, 8], items: ['V', '~', '~', 'a', 'A', 's'], len: [12, 20], need: ['once', 'bird', 'door'], min: { used: 1 }, max: { morph: 7 } },
  rSwap2b: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [1, 6], items: ['s'], len: [8, 16], need: ['twin', 'stone'], min: { twin: 4 }, max: { morph: 6 } },
  rSwap2c: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [1, 6], items: ['s', 'o', '='], len: [9, 16], need: ['twin', 'stone', 'ball'], min: { twin: 4 }, max: { morph: 7 } },
  // v0.18：门在头顶关上（lock 要用，前面没教过）；鸟轻反而是好处；会碎的样本先别打碎
  rOccl: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['a', 'A'], len: [6, 12], need: ['door', 'occl'], min: { occl: 1 }, max: {} },
  rOccl4: { clean: 1, vert: 0.4, sym: 1, W: 4, H: 3, walls: [1, 5], items: ['a', 'A'], len: [5, 10], need: ['door', 'occl'], min: { occl: 1 }, max: {} },
  rOcclH: { clean: 1, vert: 0.4, sym: 1, hard: ['occl'], W: 4, H: 3, walls: [1, 5], items: ['a', 'A'], len: [5, 11], need: ['door', 'occl'], min: { occl: 1 }, max: {} },
  rOcclH5: { clean: 1, vert: 0.4, sym: 1, hard: ['occl'], W: 5, H: 3, walls: [2, 6], items: ['a', 'A'], len: [6, 12], need: ['door', 'occl'], min: { occl: 1 }, max: {} },
  rOcclS: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['s', 'a', 'A'], len: [7, 13], need: ['stone', 'door', 'occl'], min: { occl: 1 }, max: { morph: 3 } },
  rLight: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', 'a', 'A'], len: [7, 14], need: ['bird', 'door', 'light'], min: { birdPlate: 1 }, max: { morph: 3 } },
  rLight2: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', '~', 'a', 'A'], len: [8, 15], need: ['bird', 'door', 'light'], min: { birdPlate: 1 }, max: { morph: 4 } },
  rLight3: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', '~', 'o', 'a', 'A'], len: [8, 16], need: ['bird', 'ball', 'door', 'light'], min: { birdPlate: 2 }, max: { morph: 5 } },
  rLight4: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', '~', 's', 'a', 'A'], len: [8, 16], need: ['bird', 'door', 'light'], min: { birdPlate: 2 }, max: { morph: 5 } },
  rLight5: { clean: 1, vert: 0.4, sym: 1, W: 6, H: 3, walls: [3, 8], items: ['v', '~', '~', 'a', 'A'], len: [8, 16], need: ['bird', 'door', 'light'], min: { birdPlate: 2 }, max: { morph: 4 } },
  rLight6: { clean: 1, doorWall: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', '~', 'a', 'A'], len: [7, 14], need: ['bird', 'door', 'light'], min: { birdPlate: 2 }, max: { morph: 3 } },
  rLight7: { clean: 1, doorWall: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', 'a', 'A'], len: [7, 14], need: ['bird', 'door', 'light'], min: { birdPlate: 2 }, max: { morph: 3 } },
  rLight8: { clean: 1, doorWall: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['v', '~', 'o', 'a', 'A'], len: [8, 15], need: ['bird', 'ball', 'door', 'light'], min: { birdPlate: 1 }, max: { morph: 4 } },
  rTrapS: { clean: 1, vert: 0.4, sym: 1, trap: 1, W: 5, H: 3, walls: [2, 6], items: ['S', 'a', 'A'], len: [8, 14], need: ['once', 'stone', 'door'], min: { used: 1 }, max: { morph: 4 } },
  rTrapO: { clean: 1, vert: 0.4, sym: 1, trap: 1, W: 5, H: 3, walls: [2, 6], items: ['O', '='], len: [7, 14], need: ['once', 'ball'], min: { used: 1 }, max: { morph: 4 } },
  rTrapV: { clean: 1, vert: 0.4, sym: 1, trap: 1, W: 5, H: 3, walls: [2, 6], items: ['V', '~', '~'], len: [7, 14], need: ['once', 'bird'], min: { used: 1 }, max: { morph: 4 } },
  rDoor2b: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['s', 'a', 'A', 'b', 'B'], len: [9, 16], need: ['stone', 'door'], min: { morph: 2 }, max: { morph: 6 } },
  rDoorSlam: { clean: 1, vert: 0.4, sym: 1, W: 5, H: 3, walls: [2, 6], items: ['s', 's', 'a', 'A'], len: [9, 15], need: ['stone', 'door'], min: { morph: 2 }, max: { morph: 5 } },
  rCrackE: { clean: 1, vert: 0.5, sym: 1, maxDead: 12, W: 5, H: 3, walls: [2, 6], items: ['x', 'x', 'x', 'x'], len: [6, 11], need: ['crack'], min: { brk: 2 }, max: { morph: 0 } },
  rCrackS2: { clean: 1, vert: 0.5, sym: 1, maxDead: 12, W: 5, H: 3, walls: [2, 6], items: ['x', 'x', 'x', 's'], len: [7, 12], need: ['crack', 'stone'], min: { brk: 1 }, max: { morph: 3 } },
  rCrackDoorR: { clean: 1, vert: 0.4, sym: 1, maxDead: 12, W: 5, H: 3, walls: [2, 6], items: ['x', 'x', 'x', 'a', 'A'], len: [8, 14], need: ['crack', 'door'], min: { brk: 1 }, max: { morph: 2 } },
  rOnceCrackR2: { clean: 1, vert: 0.4, sym: 1, maxDead: 12, W: 5, H: 3, walls: [2, 6], items: ['S', 'x', 'x', 'x'], len: [8, 14], need: ['once', 'crack'], min: { used: 1, brk: 1 }, max: { morph: 4 } },
  xStoneBirdDoor2: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, maxDead: 10, W: 6, H: 3, walls: [3, 8], items: ['s', 'v', '~', 'a', 'A'], len: [11, 20], need: ['stone', 'bird', 'door'], min: {}, max: { morph: 7 } },
  xRevBallCrack2: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, maxDead: 15, W: 6, H: 3, walls: [3, 8], items: ['r', 'o', '=', 'x', 'x'], len: [12, 20], need: ['rev', 'ball', 'crack'], min: { brk: 1 }, max: { morph: 6 } },
  xBallCrackDoor2: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, maxDead: 15, W: 6, H: 3, walls: [3, 8], items: ['o', 'x', 'x', 'a', 'A', '='], len: [12, 20], need: ['ball', 'crack', 'door'], min: { brk: 1 }, max: { morph: 6 } },
  xCopyOnceRev: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, maxDead: 10, W: 6, H: 3, walls: [3, 8], items: ['O', '=', '=', 'r'], len: [12, 20], need: ['once', 'ball', 'rev', 'twin'], min: { used: 1 }, max: { morph: 7 } },
  xBirdCrackSwap: { clean: 1, vert: 0.3, sym: 1, stw: 0.004, maxDead: 10, W: 6, H: 3, walls: [3, 8], items: ['v', '~', 'x', 'x', 's'], len: [12, 20], need: ['bird', 'crack', 'twin'], min: { twin: 2, brk: 1 }, max: { morph: 7 } },
  finR: { clean: 1, vert: 0.3, sym: 1, stw: 0.002, maxDead: 10, W: 6, H: 4, walls: [4, 10], items: ['O', '=', '=', 'r', 'x', 'x'], len: [16, 26], need: ['once', 'ball', 'rev', 'twin', 'crack'], min: { used: 1, brk: 1 }, max: { morph: 8 } },
  finR2: { clean: 1, vert: 0.3, sym: 1, stw: 0.002, maxDead: 10, W: 6, H: 3, walls: [3, 8], items: ['O', '=', '=', 'r'], len: [16, 26], need: ['once', 'ball', 'rev', 'twin'], min: { used: 1, twin: 4 }, max: { morph: 9 } },
  finR3: { clean: 1, vert: 0.3, sym: 1, stw: 0.002, maxDead: 10, W: 6, H: 3, walls: [3, 8], items: ['O', '=', 'r', 'x', 'x'], len: [16, 26], need: ['once', 'ball', 'rev', 'twin', 'crack'], min: { used: 1, twin: 2, brk: 1 }, max: { morph: 9 } },
  finR4: { clean: 1, vert: 0.3, sym: 1, stw: 0.002, maxDead: 10, W: 6, H: 3, walls: [3, 8], items: ['V', '~', '~', 'o', '=', 's'], len: [16, 26], need: ['once', 'ball', 'bird', 'twin'], min: { used: 1, twin: 4 }, max: { morph: 9 } },
  rBirdE: { clean: 1, vert: 0.5, sym: 1, stw: 0.02, W: 5, H: 3, walls: [2, 6], items: ['v', '~', '~'], len: [6, 10], need: ['bird'], min: { vert: 1 }, max: { morph: 2 } },
  rOnceE: { clean: 1, vert: 0.5, sym: 1, stw: 0.02, W: 5, H: 3, walls: [2, 6], items: [['O', -1], '='], len: [6, 10], need: ['once', 'ball'], min: { used: 1, vert: 1 }, max: { morph: 2 } },
  rOnceE2: { clean: 1, vert: 0.5, sym: 1, stw: 0.02, W: 5, H: 3, walls: [2, 6], items: [['S', -1]], len: [6, 10], need: ['once', 'stone'], min: { used: 1, vert: 1 }, max: { morph: 2 } },
  rRevE2: { clean: 1, vert: 0.5, sym: 1, stw: 0.02, W: 5, H: 3, walls: [2, 6], items: ['r'], len: [5, 9], need: ['rev'], min: { vert: 1, rev: 2 }, max: { morph: 1 } },
  final: { W: 7, H: 2, walls: [3, 6], items: ['r', 'V', 'x', 'x', '~', '~'], len: [12, 22], need: ['rev', 'bird', 'crack'], min: { rev: 2, brk: 1, twin: 1 } },
  final2: { W: 6, H: 3, walls: [4, 8], items: ['r', 'S', 'x', 'x', 'a', 'A'], len: [12, 22], need: ['rev', 'once', 'crack'], min: { rev: 2, brk: 1, used: 1 } },
};

const key = g => g.top.join('/') + '|' + g.bot.join('/');
// lane 模式（R.lane = 'mirror' 或 'far'，只用于两行的图）：每边一行是走道、一行是墙，样本嵌在墙那一行里，和前面的关卡同一种摆法。
// 'mirror' 走道贴着镜面（能隔镜交换），'far' 走道在远的那一行（交换不了）。item 写成 ['S', 'lane'] 表示这个样本放在走道上挡路。
const laneRow = (R, h) => R.lane === 'mirror' ? (h === 0 ? R.H - 1 : 0) : (h === 0 ? 0 : R.H - 1);
const rowOf = (R, i) => (i / R.W) | 0, isSample = ch => /[sovrSOVR]/.test(ch);
function build(R) {
  const { W, H } = R, g = [[], []];
  if (R.lane) {
    for (let h = 0; h < 2; h++) for (let i = 0; i < W * H; i++) g[h].push(rowOf(R, i) === laneRow(R, h) ? '.' : '#');
    const nw = R.walls[0] + ri(R.walls[1] - R.walls[0] + 1);
    for (let k = 0; k < nw; k++) { const x = ri(W), h = ri(2); g[h][laneRow(R, h) * W + x] = '#'; }
    const put = (h, ch, lane) => { const row = lane ? laneRow(R, h) : 1 - laneRow(R, h); for (let t = 0; t < 40; t++) { const i = row * W + ri(W); if (g[h][i] === (lane ? '.' : '#')) { g[h][i] = ch; return i; } } return -1; };
    for (let h = 0; h < 2; h++) { put(h, 'P', true); put(h, 'E', true); }
    for (const it of R.items) { const ch = Array.isArray(it) ? it[0] : it, lane = Array.isArray(it) ? it[1] === 'lane' : !isSample(ch); put(ri(2), ch, lane); }
    return g;
  }
  for (let h = 0; h < 2; h++) for (let i = 0; i < W * H; i++) g[h].push('.');
  const nw = R.walls[0] + ri(R.walls[1] - R.walls[0] + 1);
  for (let k = 0; k < nw; k++) { const i = ri(W * H); g[0][i] = g[1][i] = '#'; }
  const put = (h, ch) => { for (let t = 0; t < 40; t++) { const i = ri(W * H); if (g[h][i] === '.') { g[h][i] = ch; return i; } } return -1; };
  for (let h = 0; h < 2; h++) { put(h, 'P'); put(h, 'E'); }
  for (const it of R.items) { const ch = Array.isArray(it) ? it[0] : it, hh = Array.isArray(it) && it[1] >= 0 ? it[1] : ri(2); const i = put(hh, ch);
    if (i >= 0 && isSample(ch) && g[1 - hh][i] === '.' && rnd() < 0.7) g[1 - hh][i] = '#'; }
  return g;
}
const toDef = (R, g) => { const { W, H } = R, rows = h => { const r = []; for (let y = 0; y < H; y++) r.push(g[h].slice(y * W, y * W + W).join('')); return r; }; return { id: 'c', top: rows(0), bot: rows(1) }; };
function mutate(R, g0) {
  const g = [g0[0].slice(), g0[1].slice()], N = R.W * R.H, W = R.W, h = ri(2), t = rnd();
  if (R.lane) {
    const row = rnd() < 0.75 ? laneRow(R, h) : 1 - laneRow(R, h), i = row * W + ri(W), j = row * W + ri(W);
    if (t < 0.6) [g[h][i], g[h][j]] = [g[h][j], g[h][i]];   /* 同一行里挪一样东西 */
    else if (t < 0.8) { const k = row * W + ri(W), k2 = (R.H - 1 - row) * W + ri(W); if (!/[PE]/.test(g[h][k]) && !/[PE]/.test(g[1 - h][k2])) [g[h][k], g[1 - h][k2]] = [g[1 - h][k2], g[h][k]]; }   /* 换到另一边的同一种行 */
    else { const k = laneRow(R, h) * W + ri(W); if (g[h][k] === '.') g[h][k] = '#'; else if (g[h][k] === '#') g[h][k] = '.'; }   /* 走道上加减一堵墙 */
    return g;
  }
  if (t < 0.45) { const i = ri(N), j = ri(N); [g[h][i], g[h][j]] = [g[h][j], g[h][i]]; }   // 挪一样东西
  else if (t < 0.6) { const i = ri(N); if (g[0][i] === '.' && g[1][i] === '.') g[0][i] = g[1][i] = '#'; else if (g[0][i] === '#' && g[1][i] === '#') g[0][i] = g[1][i] = '.'; }   // 两边一起加减墙
  else if (t < 0.75) { const i = ri(N); if (g[h][i] === '.') g[h][i] = '#'; else if (g[h][i] === '#') g[h][i] = '.'; }   // 单边加减墙
  else if (t < 0.9) { const i = ri(N), j = ri(N); if (!/[PE]/.test(g[h][i]) && !/[PE]/.test(g[1 - h][j])) [g[h][i], g[1 - h][j]] = [g[1 - h][j], g[h][i]]; }   // 把一样东西换到另一边
  else { const i = ri(N); if (/[x~]/.test(g[h][i])) g[h][i] = '.'; else if (g[h][i] === '.') g[h][i] = pick(R.items.map(x => Array.isArray(x) ? x[0] : x).filter(c => /[x~]/.test(c)).concat(['.'])); }
  return g;
}
const variant = (def, f) => ({ id: def.id, top: def.top.map(f), bot: def.bot.map(f) });
function evaluate(R, g) {
  const def = toDef(R, g); let L; try { L = E.parse(def); } catch (e) { return null; }
  const r = E.solve(L, null, { limit: 150000 }); if (!r.path) return null;
  const n = r.path.length; if (n < R.len[0] || n > R.len[1]) return { score: -100 + n - Math.max(0, n - R.len[1]) * 3, def, path: r.path };
  const c = { morph: 0, twin: 0, brk: 0, used: 0, rev: 0, revert: 0, copy: 0, vert: 0, occl: 0, birdPlate: 0 }; let s = E.initial(L);
  for (const a of r.path) { if (a === 'A' || a === 'T') c.vert++; const x = E.step(L, s, a); x.ev.forEach((e, h) => { if (e.k === 'morph') { c.morph++; if (e.near.via === 'twin') c.twin++; else if (e.to === 0) c.revert++; if (e.used != null) c.used++; } if (e.brk) c.brk += e.brk.length; if (e.k === 'move' && s.f[h] === E.REV && e.dx) c.rev++; if (e.k === 'deny') c.copy++; }); s = x.s; if (E.occl(L, s)) c.occl++; for (let h = 0; h < 2; h++) if (s.f[h] === E.BIRD && L.t[h][s.p[h]] === E.PLATE) c.birdPlate++; }
  for (const k in R.min || {}) if (c[k] < R.min[k]) return { score: -50 + n, def, path: r.path };
  for (const k in R.max || {}) if (c[k] > R.max[k]) return { score: -40 + n, def, path: r.path };
  const sol = (d, o) => { const x = E.solve(E.parse(d), null, Object.assign({ limit: 150000 }, o)).path; return x == null ? 99 : x.length; };
  const gain = { mimic: () => sol(def, { noMimic: true }), twin: () => sol(def, { noTwin: true }), rev: () => sol(def, { ban: [4] }), bird: () => sol(def, { ban: [3] }), ball: () => sol(def, { ban: [2] }), stone: () => sol(def, { ban: [1] }),
    occl: () => sol(def, { noOccl: true }), light: () => { E.CFG.birdPress = true; try { return sol(def); } finally { E.CFG.birdPress = false; } },
    once: () => sol(variant(def, r => r.replace(/[SOVR]/g, ch => ch.toLowerCase()))), door: () => sol(variant(def, r => r.replace(/[AB]/g, '.'))), crack: () => sol(variant(def, r => r.replace(/x/g, '.'))) };
  let bonus = 0;
  for (const k of R.hard || []) if (gain[k]() !== 99) return { score: -30 + n, def, path: r.path };
  if (R.trap) { const t = E.step(L, E.initial(L), 'M'); if (!t.changed || !t.ev.some(e => e.k === 'morph' && e.used != null) || E.solve(L, t.s, { limit: 300000 }).path != null) return { score: -30 + n, def, path: r.path }; }   // 先别打碎：开局就能吃会碎的样本，但一吃就死
  for (const k of R.need) { const v = gain[k](); if ((k === 'occl' || k === 'light') && v <= n) return { score: -30 + n, def, path: r.path }; if (k === 'occl' || k === 'light') { bonus += v === 99 ? 3 : Math.min(3, v - n); continue; } if (k === 'once' || k === 'crack' || k === 'door') { if (v === n) return { score: -30 + n, def, path: r.path }; bonus += v === 99 ? 3 : Math.min(3, Math.abs(v - n)); } else { if (v !== 99) return { score: -30 + n, def, path: r.path }; bonus += 2; } }
  const turns = [...r.path].filter((a, i) => i && a !== r.path[i - 1]).length;
  const walls = g[0].filter(ch => ch === '#').length + g[1].filter(ch => ch === '#').length, diff = g[0].filter((ch, i) => (ch === '#') !== (g[1][i] === '#')).length;
  let score = n + bonus + Math.min(turns, 8) * 0.5 + c.twin * 1.5 + c.revert - walls * 0.15 - diff * (R.sym || 0.4);
  if (R.vert) score += [...r.path].filter(a => a === 'A' || a === 'T').length * R.vert;
  if (R.clean) { const lab = require('./lab.js'), k = lab.count(L), rc = require('./design.js').reach(L), u = lab.unused(L, r.path);
    if (u.sample || u.plate || (u.door && !R.doorWall)) return { score: -20 + n, def, path: r.path };   // doorWall：门一直关着当墙也行（鸟站在压板上门不开，这是点子本身）
    score -= (k - 1) * 2 + rc.dead * 0.15 + rc.states * (R.stw || 0.01) + u.gap * 2 + u.crack * 1 + u.pit * 0.3;
    if (R.maxStates && rc.states > R.maxStates) score -= (rc.states - R.maxStates) * 0.02;
    if (R.maxDead != null && rc.dead > R.maxDead) return { score: -15 + n, def, path: r.path }; }
  return { score, def, path: r.path, c, turns };
}
function run(name, restarts) {
  const R = RECIPES[name], best = new Map();
  for (let r = 0; r < restarts; r++) {
    let g = build(R), ev = evaluate(R, g); if (!ev) continue;
    for (let it = 0; it < 220; it++) { const g2 = mutate(R, g), e2 = evaluate(R, g2); if (e2 && e2.score >= ev.score) { g = g2; ev = e2; } }
    if (ev.score > 0 && ev.c) best.set(key(ev.def), ev);
  }
  const out = [...best.values()].sort((a, b) => b.score - a.score).slice(0, +process.env.TOP || 8);
  const cnt = require('./lab.js').count;
  for (const e of out) console.log(`${e.score.toFixed(1)}  ${e.path.length} ${e.path}  解${cnt(E.parse(e.def))}条  换向${e.turns} ${JSON.stringify(e.c)}\n   top ${JSON.stringify(e.def.top)}\n   bot ${JSON.stringify(e.def.bot)}`);
  if (!out.length) console.log('没找到');
}
if (require.main === module) run(process.argv[2], +process.argv[3] || 200);
module.exports = { RECIPES, evaluate };
