// 我的家：妈妈和宝宝住的小房间。喂食、挠痒痒、抱抱/举高高、讲故事、一起跳舞；天黑后一起躺到大床上睡觉
import { THREE, V3, part, grp, eyes, cheeks, smile, SPH, CYL, CONE, BOX, TOR, M, GLOW, HIT, flat,
  back, clamp01, seeded, skyTexture, addLights, Particles, stepActor, act, Feeder, PI, TAU } from './core.js';
import { sfx, speak } from './audio.js';
import { baby, mom } from './family.js';

/* ---------- 主角 ---------- */
// moves：点一下做的动作，依次轮换。type 是 hug 时妈妈张开手臂，其余动作妈妈托腮、宝宝挥手（见 family.js）
const PEOPLE = [
  { name: '宝宝', b: baby, x: 1.35, c: '#5bb8ff', food: '香蕉', focus: '这是宝宝！宝宝想吃香蕉。', yum: '香蕉真好吃！谢谢你！', tickle: '宝宝咯咯笑，好痒呀！',
    moves: [['wave', 1.8, '宝宝挥挥手，你好呀！'], ['jump', 1.1, '宝宝跳得好高呀！'], ['dance', 1.6, '宝宝扭一扭，真好看！'], ['spin', 1.2, '宝宝转圈圈！']] },
  { name: '妈妈', b: mom, x: -1.35, c: '#ff8fb8', food: '草莓', focus: '这是妈妈！妈妈想吃草莓。', yum: '草莓真甜！谢谢宝宝！', tickle: '哈哈，好痒呀！',
    moves: [['hug', 2, '宝宝快来，抱一抱！'], ['cheek', 2, '宝宝真可爱！妈妈最喜欢你！'], ['dance', 1.6, '跟妈妈一起，扭一扭！'], ['jump', 1.1, '妈妈也会跳高高！']] },
];
const FOODS = {
  香蕉: g => part(g, TOR(.3, .085, 2.2), 0xffd93b, [1, 1, 1], 0, [0, 0, -.6]),
  草莓: g => {
    part(g, SPH, 0xff4d5e, [.27, .25, .27], [0, .04, 0]); part(g, CONE, 0xff4d5e, [.24, .34, .24], [0, -.16, 0], [PI, 0, 0], { out: false });
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; part(g, SPH, 0xffe08a, [.022, .03, .015], [Math.sin(a) * .255, k % 2 ? .06 : -.05, Math.cos(a) * .255], [0, a, 0], flat); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; part(g, SPH, 0x5cc84a, [.13, .03, .06], [Math.cos(a) * .1, .28, Math.sin(a) * .1], [0, -a, 0], flat); }
  },
};
// 故事书里弹出来的小场景
const STORIES = [
  { line: '从前有一只小白兔，它最爱吃胡萝卜。', b: g => {
    part(g, SPH, 0xffffff, [.3, .28, .26], [-.2, .3, 0], 0, { t: .015 }); eyes(g, .1, .34, .24, .035).forEach(e => e.position.x -= .2);
    for (const s of [-1, 1]) { part(g, SPH, 0xffffff, [.075, .24, .05], [-.2 + s * .12, .7, 0], [0, 0, -s * .15], { t: .012 }); part(g, SPH, 0xffb3c6, [.035, .16, .02], [-.2 + s * .12, .7, .045], [0, 0, -s * .15], flat); }
    part(g, CONE, 0xff8c2a, [.12, .5, .12], [.42, .3, 0], [PI, 0, .2], { t: .015 }); part(g, SPH, 0x5cc84a, [.05, .15, .05], [.38, .62, 0], 0, flat);
  } },
  { line: '从前有一只小狮子，它交到了好多好朋友。', b: g => {
    part(g, SPH, 0xd9763a, [.42, .42, .14], [0, .42, -.06], 0, { t: .015 }); part(g, SPH, 0xffc35a, [.3, .28, .24], [0, .42, 0], 0, { t: .012 });
    const f = grp(g, 0, .42, 0); eyes(f, .11, .05, .21, .035); part(f, SPH, 0x6b3a22, [.045, .03, .03], [0, -.04, .24], 0, flat); smile(f, -.09, .21);
    for (const s of [-1, 1]) part(g, SPH, s < 0 ? 0xff8fb0 : 0x7cc7ff, [.13, .13, .13], [s * .62, .2, .05], 0, { t: .012 });
  } },
  { line: '月亮圆圆的，小星星一闪一闪，真好看！', b: g => {
    part(g, SPH, 0xffe27a, [.34, .34, .12], [0, .48, 0], 0, { t: .015 }); const f = grp(g, 0, .48, 0); eyes(f, .11, .04, .1, .03); smile(f, -.08, .11);
    for (const [x, y] of [[-.55, .7], [.55, .62], [-.5, .2], [.52, .15]]) part(g, SPH, 0xfff3b0, [.07, .07, .04], [x, y, 0], [0, 0, PI / 4], { t: .01 });
  } },
];

// 被子：把球面往方里撑，得到四角圆润的软垫形状
const QN = 4.4, PUFF = (() => {
  const g = new THREE.SphereGeometry(1, 32, 20), p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** (2 / QN);
  for (let k = 0; k < p.count; k++) p.setXYZ(k, f(p.getX(k)), f(p.getY(k)), f(p.getZ(k)));
  g.computeVertexNormals(); return g;
})();

export default function createHome(ctx) {
  const scene = new THREE.Scene(), fx = new Particles(scene), picks = [], rnd = seeded(23);
  const daySky = skyTexture([[0, '#7fd0ff'], [.6, '#c9efff'], [1, '#fff6e0']]), nightSky = skyTexture([[0, '#0b1240'], [.6, '#233a7a'], [1, '#4a5fa0']]);
  scene.background = daySky;
  const L = addLights(scene, { ground: 0xffe2c0, hemi: 1.75, sun: 2.1, sunPos: [9, 22, 18], size: 13 });
  const prop = (kind, x, y, z, ry = 0) => { const g = grp(scene, x, y, z); g.rotation.y = ry; g.userData = { kind, t: 0 }; picks.push(g); return g; };
  const inert = { shadow: false };

  /* ---------- 房间：地板、三面墙、窗户（正面敞开，像娃娃屋） ---------- */
  const W = 8, B = -5.2, F = 5.4, H = 6.2;
  const lawn = part(scene, CYL, 0x9adf7c, [60, 1, 60], [0, -.95, 0], 0, flat); lawn.receiveShadow = true;
  const base = part(scene, BOX, 0xd9a877, [W * 2 + .5, .44, F - B + .5], [0, -.23, (F + B) / 2]); base.receiveShadow = true;
  for (let k = 0; k < 10; k++) { const z = B + (k + .5) * (F - B) / 10, m = part(scene, BOX, k % 2 ? 0xf0c896 : 0xe9bd88, [W * 2, .02, (F - B) / 10], [0, .002, z], 0, flat); m.receiveShadow = true; }
  part(scene, BOX, 0xffe9d2, [W * 2 + .5, H, .25], [0, H / 2, B - .12], 0, inert).receiveShadow = true;
  for (const s of [-1, 1]) part(scene, BOX, 0xffdfc6, [.25, H, F - B - 3.6], [s * (W + .12), H / 2, (F + B) / 2 - 1.8], 0, inert).receiveShadow = true;
  part(scene, BOX, 0xffffff, [W * 2, .32, .08], [0, .16, B + .05], 0, flat);
  for (const s of [-1, 1]) part(scene, BOX, 0xffffff, [.08, .32, F - B - 3.6], [s * (W - .04), .16, (F + B) / 2 - 1.8], 0, flat);
  // 墙纸上的小爱心圆点
  for (let k = 0; k < 34; k++) part(scene, SPH, [0xffc9b0, 0xffd9a0, 0xf9c4d4][k % 3], [.09, .09, .02], [-W + .7 + (k % 12) * 1.33 + ((k / 12 | 0) % 2) * .66, 1.4 + (k / 12 | 0) * 1.75, B + .03], 0, flat);
  // 窗户：白天有太阳和云，晚上有月亮和星星
  const win = prop('window', 1.6, 3.75, B + .06);
  part(win, BOX, 0xffffff, [3.3, 2.5, .14]); const pane = part(win, BOX, 0x9fdcff, [2.95, 2.15, .06], [0, 0, .07], 0, { ...flat, mat: GLOW(0xa9e2ff) });
  const winDay = grp(win, 0, 0, .12), winNight = grp(win, 0, 0, .12);
  const wsun = part(winDay, SPH, 0xffd23f, [.36, .36, .04], [.8, .5, 0], 0, { ...flat, mat: GLOW(0xffd65a) });
  for (const [x, y, r] of [[-.75, .1, .3], [-.42, .16, .36], [-.1, .08, .26]]) part(winDay, SPH, 0xffffff, [r, r * .7, .03], [x, y, .01], 0, { ...flat, mat: GLOW(0xffffff) });
  part(winNight, SPH, 0xfff3b0, [.4, .4, .04], [.7, .4, 0], 0, { ...flat, mat: GLOW(0xfff0a8) });
  for (const [x, y] of [[-1.1, .7], [-.5, .3], [-.9, -.4], [0, .8], [.2, -.2], [1.15, -.5]]) part(winNight, SPH, 0xffffff, [.05, .05, .02], [x, y, 0], 0, { ...flat, mat: GLOW(0xffffff) });
  winNight.visible = false;
  part(win, BOX, 0xffffff, [.12, 2.2, .08], [0, 0, .15], 0, flat); part(win, BOX, 0xffffff, [3, .12, .08], [0, 0, .15], 0, flat); part(win, BOX, 0xffffff, [3.6, .16, .4], [0, -1.32, .16]);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) part(win, CYL, 0xff9fb5, [.17, 2.8, .12], [s * (1.55 + k * .26), -.02, .22], 0, { t: .02 });
  part(win, CYL, 0xc98a55, [.06, 4.9, .06], [0, 1.46, .25], [0, 0, PI / 2]);
  // 挂钟、相框（一大一小两颗爱心：妈妈和宝宝）
  const clock = prop('clock', -1.7, 4.55, B + .08);
  part(clock, CYL, 0xffb04a, [.62, .16, .62], 0, [PI / 2, 0, 0]); part(clock, CYL, 0xffffff, [.5, .02, .5], [0, 0, .09], [PI / 2, 0, 0], flat);
  const hands = [[.32, .05], [.22, .07]].map(([l, w], k) => { const h = grp(clock, 0, 0, .12); part(h, BOX, k ? 0xff6f6f : 0x4a3b3b, [w, l, .02], [0, l / 2, 0], 0, flat); return h; });
  const frame = grp(scene, -5.6, 4.35, B + .06); part(frame, BOX, 0xd9925a, [2.1, 1.6, .12]); part(frame, BOX, 0xfffaf0, [1.8, 1.3, .04], [0, 0, .06], 0, flat);
  for (const [x, y, s, c] of [[-.32, .03, 1, 0xff7b9c], [.45, -.12, .65, 0x6cc0ff]]) { for (const k of [-1, 1]) part(frame, SPH, c, [.2 * s, .2 * s, .03], [x + k * .14 * s, y + .1 * s, .1], 0, flat); part(frame, CONE, c, [.31 * s, .46 * s, .03], [x, y - .17 * s, .1], [PI, 0, 0], flat); }

  /* ---------- 家具和玩具（都能点） ---------- */
  const rug = part(scene, CYL, 0xffb7a8, [3.15, .05, 3.15], [0, .04, 1], 0, { t: .04, shadow: false }); rug.receiveShadow = true;
  for (const [r, c, y] of [[2.6, 0xfff3df, .072], [2.1, 0x9ed8ff, .078], [1.55, 0xfff3df, .084]]) part(scene, CYL, c, [r, .012, r], [0, y, 1], 0, flat).receiveShadow = true;
  rug.userData.kind = 'rug'; picks.push(rug);

  // 大床：晚上妈妈和宝宝睡在这里
  const BED = { x: -5.55, z: -2.75 };
  const bed = prop('bed', BED.x, 0, BED.z);
  part(bed, BOX, 0xc98a55, [4.2, .5, 4.5], [0, .42, 0]); part(bed, BOX, 0xfffaf0, [4, .42, 4.3], [0, .85, 0]);
  part(bed, BOX, 0xb87642, [4.3, 2.2, .24], [0, 1.25, -2.3]); for (const s of [-1, 1]) { part(bed, SPH, 0xb87642, [.2, .2, .2], [s * 2, 2.42, -2.3]); part(bed, CYL, 0xb87642, [.14, .4, .14], [s * 1.9, .15, 2.1]); }
  for (const s of [-1, 1]) part(bed, SPH, s < 0 ? 0xffd9e4 : 0xd6ecff, [.86, .26, .5], [s * .95, 1.2, -1.72], [.35, 0, 0]);
  const quilt = grp(bed, 0, 0, 0);   // 被子：白天铺平，晚上盖在身上鼓起来
  const quiltTop = part(quilt, PUFF, 0x8fc9f2, [2.12, .26, 1.4], [0, 1, .84]);
  const dots = [...Array(9)].map((_, k) => part(quilt, SPH, k % 2 ? 0xffe08a : 0xffffff, [.15, .05, .15], [((k % 3) - 1) * 1.15, 1.28, .04 + (k / 3 | 0) * .8], 0, flat));

  // 沙发
  const sofa = prop('sofa', 1.6, 0, -4);
  part(sofa, BOX, 0x7ccba2, [4, .7, 1.5], [0, .5, 0]); part(sofa, BOX, 0x7ccba2, [4, 1.5, .5], [0, 1.15, -.65]); for (const s of [-1, 1]) part(sofa, SPH, 0x6bbd93, [.36, .62, .85], [s * 2.05, .85, .05]);
  const cushions = [[-1, 0xffd36b], [0, 0xff9fb5], [1, 0xffd36b]].map(([x, c]) => part(sofa, SPH, c, [.46, .42, .2], [x * 1.12, 1.22, -.18], [-.25, 0, 0]));

  // 小钢琴：点一下弹一个音
  const piano = prop('piano', 6.4, 0, -1.1, -PI / 2 + .25);
  part(piano, BOX, 0xff7f7f, [2.4, 1.5, .7], [0, .95, -.2]); part(piano, BOX, 0xff9a9a, [2.5, .16, 1], [0, 1.02, .3]); for (const s of [-1, 1]) part(piano, CYL, 0xd96565, [.09, 1, .09], [s * 1.05, .5, .65]);
  const keys = [...Array(8)].map((_, k) => part(piano, BOX, [0xffffff, 0xfff0c2][k % 2], [.24, .1, .6], [-.95 + k * .27, 1.16, .46], 0, { t: .012 }));

  // 落地灯
  const lamp = prop('lamp', 5.1, 0, -4.2);
  part(lamp, CYL, 0x8a6a52, [.42, .12, .42], [0, .06, 0]); part(lamp, CYL, 0x8a6a52, [.06, 3.4, .06], [0, 1.75, 0]);
  const shade = part(lamp, CONE, 0xffe2a0, [.8, 1, .8], [0, 3.65, 0]); const bulb = part(lamp, SPH, 0xfff6cc, [.26, .26, .26], [0, 3.2, 0], 0, flat);
  const glow = new THREE.PointLight(0xffc877, 0, 16, 1.4); glow.position.set(0, 3.1, .6); lamp.add(glow);

  // 玩具熊
  const bear = prop('bear', -5.4, 0, 2.3, .5), bA = grp(bear);
  part(bA, SPH, 0xc68b58, [.55, .58, .48], [0, .58, 0]); part(bA, SPH, 0xf0d1a8, [.34, .38, .12], [0, .56, .4], 0, flat);
  for (const s of [-1, 1]) { part(bA, SPH, 0xc68b58, [.19, .19, .32], [s * .36, .2, .4]); part(bA, SPH, 0xc68b58, [.15, .32, .16], [s * .6, .72, .1], [0, 0, s * .7]); }
  const bH = grp(bA, 0, 1.42, .05); part(bH, SPH, 0xc68b58, [.5, .46, .44]); part(bH, SPH, 0xf0d1a8, [.23, .17, .14], [0, -.1, .37], 0, flat); part(bH, SPH, 0x4a2d20, [.07, .05, .05], [0, -.03, .5], 0, flat);
  for (const s of [-1, 1]) part(bH, SPH, 0xc68b58, [.17, .17, .1], [s * .38, .36, 0]); eyes(bH, .17, .07, .4, .055); smile(bH, -.15, .5); cheeks(bH, .31, -.06, .33);
  part(bA, SPH, 0xff6f7d, [.2, .1, .08], [0, 1, .44], 0, { t: .015 });

  // 积木：点一下倒掉，过一会儿自己搭回来
  const blocks = prop('blocks', 5.4, 0, 2.7, -.3);
  const cubes = [[-.55, .35, 0, 0xff7b7b], [.2, .35, .05, 0x6cc0ff], [.95, .35, 0, 0xffd257], [-.18, 1.05, 0, 0x7ed491], [.57, 1.05, .03, 0xc79bff], [.2, 1.75, 0, 0xff9f5a]].map(([x, y, z, c], k) => {
    const m = part(blocks, BOX, c, [.66, .66, .66], [x, y, z], [0, (rnd() - .5) * .3, 0]);
    return { m, p0: m.position.clone(), r0: m.rotation.y, to: new V3(x * 1.7 + (rnd() - .5) * .6, .35, (rnd() - .2) * 1.7), spin: (rnd() - .5) * 5, k };
  });

  // 皮球
  const toy = prop('toyball', -3.7, .45, 3.9); part(toy, SPH, 0xff6b6b, [.45, .45, .45]); part(toy, SPH, 0xffffff, [.453, .453, .14], 0, 0, flat); part(toy, SPH, 0x55aaff, [.14, .453, .453], 0, 0, flat);
  const toyV = { y: 0, x: 0 };

  // 绕着地毯开的小火车
  const TR = 3.75, train = grp(scene, 0, 0, 1); train.userData = { kind: 'train', boost: 0 }; picks.push(train);
  part(scene, TOR(TR, .05), 0xb98a62, [1, 1, .5], [0, .05, 1], [PI / 2, 0, 0], flat); part(scene, TOR(TR + .34, .05), 0xb98a62, [1, 1, .5], [0, .05, 1], [PI / 2, 0, 0], flat);
  const cars = [0xff6b6b, 0xffc94d, 0x66c98f].map((c, k) => {
    const g = grp(train); part(g, BOX, c, [.4, .34, .66], [0, .36, 0], 0, { t: .02 });
    if (!k) { part(g, CYL, c, [.17, .42, .17], [0, .46, .4], [PI / 2, 0, 0], { t: .02 }); part(g, CYL, 0x4a4b55, [.07, .24, .07], [0, .7, .45], 0, { t: .015 }); part(g, BOX, 0x7cc7ff, [.36, .26, .28], [0, .64, -.14], 0, { t: .015 }); }
    else part(g, SPH, k === 1 ? 0xb07cff : 0x7cc7ff, [.17, .17, .17], [0, .6, 0], 0, { t: .015 });
    for (const x of [-.2, .2]) for (const z of [-.2, .2]) part(g, CYL, 0x4a4b55, [.11, .06, .11], [x, .15, z], [0, 0, PI / 2], flat);
    const hit = new THREE.Mesh(SPH, HIT); hit.scale.setScalar(.6); hit.position.y = .45; g.add(hit); return g;
  });
  let trainA = 0;

  // 盆栽
  const plant = prop('plant', 7, 0, -4.3); part(plant, CYL, 0xf08a5d, [.42, .7, .42], [0, .36, 0]);
  const leaves = grp(plant, 0, .7, 0); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; part(leaves, SPH, k % 2 ? 0x5cbf4a : 0x72d35c, [.2, .62, .1], [Math.sin(a) * .3, .5, Math.cos(a) * .3], [Math.cos(a) * .55, 0, -Math.sin(a) * .55], { t: .02 }); }

  // 屋外的小树、小花
  for (let k = 0; k < 16; k++) {
    const a = PI * .62 + k / 15 * PI * .76 + PI * .0, r = 15 + rnd() * 9, g = grp(scene, Math.sin(a) * r, -.45, Math.cos(a) * r), s = 1 + rnd() * .6; g.scale.setScalar(s);
    part(g, CYL, 0x9c6b3c, [.28, 2, .28], [0, 1, 0]); part(g, SPH, 0x5cbf4a, [1.4, 1.3, 1.4], [0, 2.8, 0]); part(g, SPH, 0x72d35c, [.95, .9, .95], [.5, 3.6, .2]);
  }

  /* ---------- 妈妈和宝宝 ---------- */
  const HOME_Z = 1.1, FLOOR = .09;
  const actors = PEOPLE.map((d, i) => {
    const root = grp(scene, d.x, FLOOR, HOME_Z); root.userData = { kind: 'actor', i }; picks.push(root);
    const a = grp(root), r = d.b(a), inner = r.extra;
    r.extra = (T, A, u) => inner(T, A && { type: A.type === 'hug' ? 'spin' : A.type }, u);   // family.js 里 spin 对应张开手臂
    if (r.extra && d.name === '宝宝') r.extra = (T, A, u) => inner(T, A && { type: 'wave' }, u);
    return { ...d, ...r, i, root, a, dir: new V3(0, 0, 1), pd: 4.3, pokes: 0, tk: 0, tkCool: 0, tkSay: 0, zt: 1 + i, to: new V3(d.x, FLOOR, HOME_Z), ry: 0, rx: 0 };
  });
  const [kid, ma] = actors;
  let candy = null; kid.root.traverse(o => { if (o.material?.color?.getHex() === 0xff8916) candy = o.parent; });   // 棒棒糖：睡觉时收起来
  const feeder = new Feeder(scene, fx, picks);
  let night = false, duo = null, duoN = 0, storyN = 0, keyN = 0;
  const headPos = an => an.head.getWorldPosition(new V3()).add(new V3(0, .95, 0));
  const place = (an, x, y, z, ry = 0, rx = 0) => { an.to.set(x, y, z); an.ry = ry; an.rx = rx; };
  function goPlaces() {   // 白天站在地毯上，晚上躺在床上
    if (night) { place(kid, BED.x + .95, 1.2, -2.4, 0, -1.33); place(ma, BED.x - .92, 1.2, -1.62, 0, -1.33); }
    else for (const an of actors) place(an, an.x, FLOOR, HOME_Z);
  }

  /* ---------- 双人互动：抱抱 / 举高高 / 讲故事 / 跳舞 ---------- */
  const book = grp(scene, 0, 1.05, 2.35); book.rotation.x = -.5; book.visible = false;
  for (const s of [-1, 1]) { const p = grp(book); p.rotation.z = s * .16; part(p, BOX, 0x4f8fe0, [1.06, .06, 1.3], [s * .54, -.04, 0], 0, { t: .02 }); part(p, BOX, 0xfffdf5, [.98, .06, 1.18], [s * .52, .02, 0], 0, { t: .01 }); for (let k = 0; k < 3; k++) part(p, BOX, 0xd8cdbd, [.6, .01, .05], [s * .52, .055, .12 + k * .16], 0, flat); }
  const pageG = grp(book, 0, .06, 0); part(pageG, BOX, 0xffffff, [.96, .015, 1.14], [.48, 0, 0], 0, { t: .008 });
  const pops = STORIES.map(s => { const g = grp(book, 0, .08, -.15); g.rotation.x = .5; s.b(g); g.visible = false; return g; });
  function start(kind) {
    if (duo) return;
    feeder.drop(); for (const an of actors) an.act = null;
    if (kind === 'hug') {
      const lift = duoN++ % 2 === 1; duo = { kind: lift ? 'lift' : 'hug', t: 0, d: lift ? 5.2 : 4.2 };
      place(ma, -.72, FLOOR, HOME_Z, .75); place(kid, .72, FLOOR, HOME_Z + .1, -.75); sfx.chime(); speak(lift ? '举高高，飞起来啦！' : '宝宝抱抱！妈妈爱你！');
    } else if (kind === 'story') {
      const n = storyN++ % STORIES.length; duo = { kind, t: 0, d: 7.5, n };
      place(ma, -.95, FLOOR, HOME_Z - .1, .3); place(kid, .95, FLOOR, HOME_Z, -.3); book.visible = true; pops.forEach((p, k) => p.visible = k === n); sfx.whoosh(); speak('妈妈讲故事啦！'); speak(STORIES[n].line, { queue: true });
    } else { duo = { kind: 'dance', t: 0, d: 6 }; place(ma, -1.2, FLOOR, HOME_Z); place(kid, 1.2, FLOOR, HOME_Z); sfx.tada(); speak('音乐响起来，一起跳舞吧！'); }
  }
  function stopDuo() { if (!duo) return; duo = null; book.visible = false; for (const an of actors) an.act = null; goPlaces(); }
  function stepDuo(dt, T) {
    const D = duo, t = (D.t += dt), every = s => Math.floor(t / s) !== Math.floor((t - dt) / s);
    if (D.kind === 'hug' || D.kind === 'lift') {
      if (t > .45 && !D.on) { D.on = 1; act(ma, 'hug', D.d - 1, true); act(kid, 'cuddle', D.d - 1, true); sfx.giggle(); }
      if (D.kind === 'lift') {   // 举三次，一次比一次高
        const v = clamp01((t - .7) / 3.6), n = Math.min(2, v * 3 | 0); kid.to.y = FLOOR + (v < 1 ? Math.sin((v * 3 - n) * PI) * (.8 + n * .35) : 0);
        if (n !== D.n && v > 0 && v < 1) { D.n = n; sfx.boing(); fx.burst(headPos(kid), 'star', 6, .7); }
      }
      if (t > .6 && t < D.d - .6 && every(.35)) fx.burst(new V3((Math.random() - .5) * 1.4, 3.1 + Math.random() * .5, HOME_Z + .6), 'heart', 1, .5);
    } else if (D.kind === 'story') {
      book.scale.setScalar(Math.max(.01, t < D.d - .4 ? back(clamp01(t * 2.2)) : (D.d - t) / .4));
      const g = pops[D.n], v = clamp01((t - 1.2) * 1.8); g.scale.setScalar(Math.max(.01, back(v))); g.rotation.z = Math.sin(T * 2.4) * .08; g.position.y = .08 + Math.abs(Math.sin(T * 2.4)) * .06;
      pageG.rotation.z = PI * clamp01((t - .7) * 1.8); if (t > 1.2 && t - dt <= 1.2) { sfx.pop(); fx.burst(book.getWorldPosition(new V3()).add(new V3(0, .8, 0)), 'star', 10, .8); }
      if (every(1.1) && t > 1.5) fx.burst(book.getWorldPosition(new V3()).add(new V3((Math.random() - .5) * 1.4, .7, 0)), 'spark', 2, .4);
    } else {
      for (const an of actors) if (!an.act) act(an, (D.k = (D.k || 0) + 1) % 5 === 0 ? 'spin' : 'dance', 1.5);
      if (every(.4)) fx.burst(headPos(actors[Math.random() * 2 | 0]).add(new V3((Math.random() - .5) * 1.6, 0, 0)), 'note', 1, .6);
    }
    if (t >= D.d) stopDuo();
  }

  // 通用动作（jump/spin/dance/eat）在 core.js；这里补身体姿势，并让两个人平滑走到位置上
  function stepPerson(an, dt, T) {
    const k = 1 - Math.exp(-dt * 7), p = an.root.position, far = Math.hypot(an.to.x - p.x, an.to.z - p.z);
    p.lerp(an.to, k); an.root.rotation.y += (an.ry - an.root.rotation.y) * k; an.root.rotation.x += (an.rx - an.root.rotation.x) * k;
    an.sleep = night; stepActor(an, dt, T);
    if (!night && far > .08) an.a.position.y += Math.abs(Math.sin(T * 13)) * .16;   // 走过去时一颠一颠
    const A = an.act, u = A ? Math.min(1, A.t / A.dur) : 0, e = Math.sin(u * PI); an.a.rotation.x = 0;
    if (A?.type !== 'eat') an.head.rotation.x = 0;
    if (night) an.head.rotation.z *= .4;
    else if (A?.type === 'hug') an.a.rotation.x = Math.min(1, e * 2) * .1;
    else if (A?.type === 'cuddle') an.a.rotation.z = Math.sin(T * 5) * .06;
    else if (A?.type === 'wave' || A?.type === 'cheek') an.a.rotation.z = Math.sin(u * PI * 4) * .06;
    else if (A?.type === 'wiggle') { an.a.rotation.z = Math.sin(u * PI * 6) * .12; an.a.position.y += Math.abs(Math.sin(u * PI * 6)) * .08; }
    else if (A?.type === 'laugh') { an.a.rotation.z = Math.sin(T * 17) * .1; an.a.rotation.x = -.16 * Math.min(1, e * 3); an.a.position.y += Math.abs(Math.sin(T * 17)) * .14; if (Math.random() < dt * 6) fx.burst(headPos(an), Math.random() < .5 ? 'heart' : 'note', 1, .7); }
    if (duo?.kind === 'story') { an.head.rotation.x = .2; an.head.rotation.z = Math.sin(T * 1.5 + an.i * 2) * .06; }
    an.tk = Math.max(0, an.tk - dt * 220); an.tkCool -= dt; an.tkSay -= dt;
    if (night && far < .3 && (an.zt -= dt) < 0) { an.zt = 2.2 + Math.random(); fx.burst(an.head.getWorldPosition(new V3()).add(new V3(0, .8, .3)), 'zzz', 1, .3); }
  }
  const hush = () => { sfx.yawn(); speak('嘘，妈妈和宝宝睡着啦，晚安！'); };

  const S = {
    id: 'home', name: '我的家', music: 'park', hello: '回到家啦！妈妈和宝宝在等你！',
    sayNight: '天黑啦，宝宝和妈妈睡觉啦，晚安！', sayDay: '天亮啦！宝宝起床啦！',
    scene, fx, picks, actors,
    cam(mode, theta, i, por, pos, look) {
      S.theta = Math.max(-.62, Math.min(.62, S.theta));   // 房间只有正面敞开，左右转动限制在一定范围
      if (mode === 'overview') { const r = por ? 25 : 16.5, h = por ? 12 : 7.6; pos.set(Math.sin(theta) * r, h, .4 + Math.cos(theta) * r); look.set(0, por ? 3 : 1.9, 0); return; }
      const an = actors[i];
      if (night) { const D = por ? 8.6 : 6.2; pos.set(BED.x + (por ? .6 : 1.4), 3.4 + D * .45, BED.z + D); look.set(BED.x, 1.5, BED.z - .4); return; }
      if (duo) { const D = por ? 10.5 : 7.6; pos.set(0, 2.9, HOME_Z + D); look.set(0, 1.95, HOME_Z); return; }
      const D = (por ? 6 : 4.4) + an.h * .75; pos.set(an.x * .9, an.h * .55 + 1.1, HOME_Z + D); look.set(an.x * .9, an.h * .5, HOME_Z);
    },
    homeTheta: () => 0,
    onFocus(i) {
      const an = actors[i]; stopDuo(); feeder.reset(1.2);
      if (night) { hush(); return; }
      sfx.giggle(); speak(an.focus); setTimeout(() => { if (!duo && !night) act(an, i ? 'hug' : 'wave', 1.6); }, 300);
    },
    onHome() { feeder.drop(); stopDuo(); },
    poke(i) {
      const an = actors[i]; if (night) { hush(); return; } if (duo) return;
      const [type, dur, line] = an.moves[an.pokes % an.moves.length]; if (!act(an, type, dur)) return; an.pokes++;
      sfx[type === 'jump' ? 'boing' : type === 'spin' ? 'whoosh' : 'giggle'](); speak(line); fx.burst(headPos(an), type === 'dance' ? 'note' : an.pokes % 2 ? 'heart' : 'star', 9, .8);
    },
    rub(i, dist, p) {
      const an = actors[i]; if (night || duo) return; an.tk += dist; if (an.act?.type === 'laugh') return;
      if (an.tk > 2600) { an.tk = 0; act(an, 'laugh', 2.8, true); sfx.laugh(); speak('哈哈哈哈，不要挠啦，笑死我啦！'); return; }
      if (an.tk > 120 && an.tkCool <= 0) { an.tkCool = .45; sfx.giggle(); fx.burst(p, 'heart', 1, .5); if (!an.act) act(an, 'wiggle', .6); if (an.tkSay <= 0) { an.tkSay = 5; speak(an.tickle); } }
    },
    tools: [
      { id: 'hug', name: '抱抱', c: '#ff6f91', svg: '<svg viewBox="0 0 24 24"><path d="M12 20S3.5 14.8 3.5 9A4.4 4.4 0 0112 7.2 4.4 4.4 0 0120.500 9C20.500 14.800 12 20 12 20z"/></svg>' },
      { id: 'story', name: '讲故事', c: '#4f9bff', svg: '<svg viewBox="0 0 24 24"><path d="M12 6.500C9.500 4.800 6 4.800 3 5.500v13c3-.7 6.500-.7 9 1 2.500-1.700 6-1.700 9-1v-13c-3-.7-6.500-.7-9 1zM12 6.500v13"/></svg>' },
      { id: 'dance', name: '一起跳舞', c: '#a874ff', svg: '<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/></svg>' },
    ],
    tool(id) { if (night) { hush(); return; } start(id); },
    onTap({ o, p, kind }) {
      const d = o.userData;
      if (kind === 'food') { if (feeder.feed()) sfx.pop(); }
      else if (kind === 'lamp') { d.on = !d.on; sfx.ding(); fx.burst(p, 'spark', 8, .8); }
      else if (kind === 'piano') { const k = [0, 2, 4, 5, 4, 2, 4, 7, 5, 4, 2, 0][keyN++ % 12]; sfx.key(k); keys[k].userData.t = 1; fx.burst(p, 'note', 2, .8); }
      else if (kind === 'bear') { if (d.t > 0) return; d.t = 1; sfx.squeak(); speak('小熊跳一跳，抱抱小熊！'); fx.burst(p, 'heart', 7, .8); }
      else if (kind === 'blocks') { if (d.t > 0) return; d.t = 4; sfx.thud(); sfx.bang(); speak('哗啦！积木倒啦，再搭一次吧！'); fx.burst(p, 'star', 8, 1); }
      else if (kind === 'toyball') { toyV.y = 6.5; toyV.x = o.position.x < -3.9 ? 1.4 : -1.4; sfx.boing(); }
      else if (kind === 'train') { d.boost = 3; sfx.toot(); speak('小火车，呜呜呜！'); fx.burst(cars[0].localToWorld(new V3(0, 1, .4)), 'puff', 3, .4); }
      else if (kind === 'clock') { d.t = 2; sfx.ding(); setTimeout(sfx.ding, 500); fx.burst(p, 'spark', 8, .8); }
      else if (kind === 'window') { sfx.chirp(); fx.burst(p, night ? 'spark' : 'note', 6, .8); d.t = 1; }
      else if (kind === 'bed') { if (night) { hush(); return; } d.t = 1; sfx.boing(); fx.burst(p, 'star', 6, .8); }
      else if (kind === 'sofa') { d.t = 1; sfx.boing(); fx.burst(p, 'star', 6, .8); }
      else if (kind === 'plant') { d.t = 1; sfx.pop(); fx.burst(p, 'spark', 7, .7); }
      else if (kind === 'rug') { sfx.pop(); fx.burst(p, 'star', 4, .5); }
    },
    attract() { if (!night && !duo) act(actors[Math.random() * 2 | 0], Math.random() < .5 ? 'jump' : 'dance', 1.3); },
    celebrate() { if (!night) start('dance'); },
    setNight(on) {
      if (on !== night) { night = on; stopDuo(); feeder.drop(); for (const an of actors) an.act = null; goPlaces(); }
      scene.background = on ? nightSky : daySky; if (candy) candy.visible = !on; winDay.visible = !on; winNight.visible = on; pane.material = GLOW(on ? 0x24367a : 0xa9e2ff);
      L.hemi.intensity = on ? .75 : 1.75; L.hemi.color.set(on ? 0x97a6ff : 0xffffff); L.sun.intensity = on ? .45 : 2.1; L.sun.color.set(on ? 0x9fb3ff : 0xfff2d8); lamp.userData.on = on;
    },
    update(dt, T, st) {
      if (duo) stepDuo(dt, T);
      for (const an of actors) stepPerson(an, dt, T);
      if (night || duo) feeder.drop();
      else feeder.update(dt, T, st, {
        build: i => FOODS[actors[i].food], mouthOf: i => actors[i].head.localToWorld(new V3(...actors[i].mouth)),
        eaten: i => { const an = actors[i]; act(an, 'eat', 1.6, true); sfx.chomp(); fx.burst(headPos(an), 'heart', 14, .9); setTimeout(() => speak(an.yum), 650); ctx.earn(i); },
      });
      // 被子：晚上盖住身体
      const q = 1 - Math.exp(-dt * 5); quiltTop.scale.y += ((night ? 1.02 : .26) - quiltTop.scale.y) * q; quiltTop.position.y += ((night ? 1.08 : 1) - quiltTop.position.y) * q;
      dots.forEach(m => { const v = 1 - Math.abs(m.position.x / 2.12) ** QN - Math.abs((m.position.z - .84) / 1.4) ** QN; m.position.y = quiltTop.position.y + quiltTop.scale.y * Math.max(.02, v) ** (1 / QN); });
      // 道具动画
      const dec = (g, sp = 1.4) => (g.userData.t = Math.max(0, g.userData.t - dt * sp));
      const sb = dec(sofa); cushions.forEach((c, k) => c.position.y = 1.22 + Math.abs(Math.sin(sb * PI * 2 + k * .6)) * sb * .7);
      const bb = dec(bed); quilt.position.y = Math.abs(Math.sin(bb * PI * 3)) * bb * .25;
      const be = dec(bear, .9); bA.position.y = Math.abs(Math.sin(be * PI * 3)) * .8 * Math.min(1, be * 2); bA.rotation.y = be > 0 ? (1 - be) * TAU : 0; bH.rotation.z = Math.sin(T * 1.6) * .08;
      const pl = dec(plant); leaves.rotation.z = Math.sin(T * 1.3) * .03 + Math.sin(pl * 20) * pl * .2;
      dec(win); wsun.scale.x = wsun.scale.y = .36 * (1 + Math.sin(win.userData.t * PI * 3) * .2);
      const ck = dec(clock, 1); hands[0].rotation.z = -T * .3 - ck * ck * 6; hands[1].rotation.z = -T * .025 - ck * ck; clock.rotation.z = Math.sin(ck * 24) * ck * .06;
      keys.forEach(m => { m.userData.t = Math.max(0, (m.userData.t || 0) - dt * 4); m.position.y = 1.16 - m.userData.t * .07; });
      const bt = dec(blocks, 1), fall = bt > 0 ? Math.min(1, (4 - bt) * 2.4) * Math.min(1, bt * 1.6) : 0;
      cubes.forEach(c => { c.m.position.lerpVectors(c.p0, c.to, fall); c.m.position.y += Math.sin(fall * PI) * .5; c.m.rotation.set(0, c.r0 + fall * c.spin, 0); });
      toyV.y -= 14 * dt; toy.position.y += toyV.y * dt; if (toy.position.y < .45) { toy.position.y = .45; toyV.y = toyV.y < -1.4 ? -toyV.y * .62 : 0; if (!toyV.y) toyV.x *= 1 - Math.min(1, dt * 3); }
      toy.position.x = Math.max(-6.8, Math.min(-3.3, toy.position.x + toyV.x * dt)); toy.rotation.z -= toyV.x * dt * 2;
      const lit = lamp.userData.on; glow.intensity += ((lit ? (night ? 34 : 14) : 0) - glow.intensity) * q; bulb.material = lit ? GLOW(0xfff0b0) : M(0xfff6cc); shade.material = lit ? GLOW(0xffdf94) : M(0xffe2a0);
      const tb = train.userData; tb.boost = Math.max(0, tb.boost - dt); if (!night) trainA += dt * (.22 + tb.boost * .35);
      cars.forEach((g, k) => { const a = trainA - k * .21; g.position.set(Math.sin(a) * (TR + .17), 0, Math.cos(a) * (TR + .17)); g.rotation.y = a + PI / 2; });
    },
  };
  return S;
}
