// 农场场景：7 个主角（喂食认识“谁爱吃什么”）；谷仓、风车、拖拉机、菜地、苹果树、向日葵、池塘、小鸡蛋、小青蛙、昼夜
import { THREE, V3, PI, TAU, part, grp, eyes, cheeks, smile, SPH, CYL, CONE, BOX, TOR, GLOW, HIT, flat,
  ease, back, clamp01, seeded, skyTexture, addLights, Particles, stepActor, act, Feeder } from './core.js';
import { sfx, speak } from './audio.js';

const R = 10.5, N = 7;
// 半球（蛋壳上下两半用），全模块只建一次
const HALF = new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, PI / 2);
const _v = new V3(), _hp = new V3(), _mo = new V3();

/* ---------- 七个主角（都面朝 +z） ---------- */
function cow(g) {
  const W = 0xfdfdf8, K = 0x3a3a46, Pk = 0xffb3c1;
  for (const [x, z] of [[-.32, .45], [.32, .45], [-.32, -.45], [.32, -.45]]) { part(g, CYL, W, [.14, .55, .14], [x, .3, z]); part(g, SPH, K, [.15, .08, .15], [x, .04, z], 0, flat); }
  part(g, SPH, W, [.62, .55, .85], [0, .95, 0]);
  // 黑色花斑（贴在身体两侧和背上）
  for (const s of [-1, 1]) for (const [y, z, r] of [[1.05, .22, .2], [.85, -.38, .17]]) {
    const x = .62 * Math.sqrt(Math.max(0, 1 - (z / .85) ** 2 - ((y - .95) / .55) ** 2));
    part(g, SPH, K, [.03, r * .8, r], [s * x, y, z], 0, flat);
  }
  part(g, SPH, K, [.28, .04, .22], [0, 1.49, -.15], 0, flat);
  part(g, SPH, Pk, [.18, .12, .16], [0, .45, -.25], 0, { t: .02 });
  part(g, SPH, 0xffd23f, [.1, .1, .1], [0, 1.0, .9], 0, { t: .02 }); // 小铃铛
  const tail = grp(g, 0, 1.15, -.8);
  part(tail, CYL, W, [.035, .6, .035], [0, -.28, -.05], [.15, 0, 0]); part(tail, SPH, K, [.08, .13, .08], [0, -.6, -.1]);
  const h = grp(g, 0, 1.4, .78);
  part(h, SPH, W, [.42, .4, .4]);
  part(h, SPH, Pk, [.34, .22, .2], [0, -.16, .3], 0, { t: .02 });
  part(h, SPH, K, [.16, .08, .14], [0, .37, .06], 0, flat);
  const ears = [];
  for (const s of [-1, 1]) {
    part(h, SPH, 0xc0607a, [.045, .035, .02], [s * .1, -.14, .49], 0, flat);
    part(h, CONE, 0xffe6a0, [.06, .2, .06], [s * .2, .4, -.05], [0, 0, -s * .35]);
    const e = grp(h, s * .4, .12, -.05); e.rotation.z = s * .3;
    part(e, SPH, K, [.2, .08, .11], [s * .06, 0, 0]); part(e, SPH, Pk, [.13, .05, .07], [s * .07, 0, .05], 0, flat);
    ears.push(e);
  }
  cheeks(h, .3, -.06, .28); smile(h, -.27, .47);
  return { head: h, eyes: eyes(h, .17, .1, .35, .085), tail, h: 2, mouth: [0, -.2, .5],
    extra: (T, a) => ears.forEach((e, k) => e.rotation.z = (k ? 1 : -1) * (.3 + (a ? Math.sin(T * 18) * .25 : Math.max(0, Math.sin(T * 1.7)) ** 12 * .4))) };
}
function pig(g) {
  const P = 0xffb6c8, D = 0xff8fab;
  for (const [x, z] of [[-.28, .32], [.28, .32], [-.28, -.32], [.28, -.32]]) { part(g, CYL, P, [.12, .3, .12], [x, .17, z]); part(g, SPH, 0xd9708c, [.13, .06, .13], [x, .03, z], 0, flat); }
  part(g, SPH, P, [.58, .52, .68], [0, .7, 0]);
  const tail = grp(g, 0, .8, -.66); part(tail, TOR(.09, .03, TAU * .75), D, [1, 1, 1], [0, 0, -.06], [0, PI / 2, 0]);
  const h = grp(g, 0, 1.08, .55); part(h, SPH, P, [.46, .42, .42]);
  part(h, CYL, D, [.17, .12, .13], [0, -.08, .42], [PI / 2, 0, 0], { t: .02 });
  const ears = [];
  for (const s of [-1, 1]) {
    part(h, SPH, 0x9a4a62, [.035, .05, .02], [s * .06, -.08, .485], 0, flat);
    ears.push(part(h, CONE, P, [.13, .22, .07], [s * .26, .38, 0], [.25, 0, -s * .45]));
  }
  cheeks(h, .3, -.1, .3); smile(h, -.25, .35);
  return { head: h, eyes: eyes(h, .17, .12, .36, .075), tail, h: 1.6, mouth: [0, -.15, .48],
    extra: (T, a) => { tail.rotation.z = T * (a ? 14 : 3); ears.forEach(e => e.rotation.x = .25 + (a ? Math.sin(T * 20) * .3 : 0)); } };
}
function sheep(g) {
  const Wl = 0xfbfbff, F = 0xffe0cc, K = 0x5a4a4a;
  for (const [x, z] of [[-.28, .32], [.28, .32], [-.28, -.32], [.28, -.32]]) part(g, CYL, K, [.09, .5, .09], [x, .25, z]);
  const wool = grp(g, 0, .85, 0); part(wool, SPH, Wl, [.6, .5, .68]);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; part(wool, SPH, Wl, [.26, .26, .26], [Math.cos(a) * .48, .22, Math.sin(a) * .55]); }
  part(wool, SPH, Wl, [.3, .26, .3], [0, .45, -.05]);
  const h = grp(g, 0, 1.22, .66); part(h, SPH, F, [.3, .34, .3]);
  part(h, SPH, Wl, [.24, .16, .22], [0, .3, -.02]);
  for (const s of [-1, 1]) { part(h, SPH, F, [.2, .07, .1], [s * .34, .08, -.04], [0, 0, s * .35]); part(h, SPH, 0xffb3c1, [.13, .04, .06], [s * .35, .08, .0], [0, 0, s * .35], flat); }
  part(h, SPH, 0xff9eb5, [.05, .035, .02], [0, -.1, .29], 0, flat);
  cheeks(h, .19, -.12, .21); smile(h, -.2, .245);
  return { head: h, eyes: eyes(h, .12, .06, .27, .07), h: 1.8, mouth: [0, -.2, .3], pd: 3,
    extra: (T, a) => wool.scale.setScalar(1 + Math.sin(T * 3) * .02 + (a ? Math.sin(T * 35) * .05 : 0)) };
}
function hen(g) {
  const W = 0xfffaf0, Rd = 0xff4b3e, O = 0xffa63a;
  for (const s of [-1, 1]) { part(g, CYL, O, [.04, .32, .04], [s * .15, .16, 0]); part(g, SPH, O, [.09, .03, .12], [s * .15, .02, .06], 0, flat); }
  part(g, SPH, W, [.45, .44, .52], [0, .72, 0]);
  const tail = grp(g, 0, .9, -.42);
  for (const k of [-1, 0, 1]) part(tail, SPH, W, [.12, .3, .08], [k * .12, .15, 0], [-.5, 0, k * .35]);
  const wings = [-1, 1].map(s => { const w = grp(g, s * .43, .75, 0); part(w, SPH, W, [.1, .26, .34]); return w; });
  const nk = grp(g, 0, .95, .3), h = grp(nk, 0, .3, 0);
  part(h, SPH, W, [.3, .3, .3]);
  for (const k of [-1, 0, 1]) part(h, SPH, Rd, [.07, .1, .08], [0, .3 + (k ? 0 : .04), k * .1]);
  part(h, CONE, O, [.08, .17, .08], [0, -.02, .34], [PI / 2, 0, 0], { t: .015 });
  part(h, SPH, Rd, [.05, .09, .04], [0, -.16, .27], 0, { t: .015 });
  cheeks(h, .2, -.06, .21);
  return { head: h, eyes: eyes(h, .13, .08, .25, .065), tail, h: 1.6, mouth: [0, -.05, .4], pd: 2.8,
    extra: (T, a) => {
      // 不做动作时：时不时低头啄地
      const p = a ? 0 : Math.max(0, Math.sin(T * 1.1)) ** 10;
      g.rotation.x = p * .45; nk.rotation.x = p * .8;
      wings.forEach((w, k) => w.rotation.z = (k ? 1 : -1) * (a ? .3 + Math.sin(T * 30) * .5 : .05));
    } };
}
function duck(g) {
  const Y = 0xffd93b, O = 0xff9a2e;
  part(g, SPH, Y, [.42, .36, .5], [0, .35, 0]);
  part(g, SPH, Y, [.14, .14, .2], [0, .5, -.48], [.6, 0, 0]);
  const wings = [-1, 1].map(s => { const w = grp(g, s * .38, .42, -.02); part(w, SPH, Y, [.1, .2, .3]); return w; });
  const h = grp(g, 0, .88, .26); part(h, SPH, Y, [.3, .29, .29]);
  part(h, SPH, Y, [.06, .12, .06], [0, .3, 0], [.3, 0, 0]);
  part(h, SPH, O, [.16, .05, .16], [0, -.06, .3], 0, { t: .02 });
  cheeks(h, .2, -.06, .2);
  return { head: h, eyes: eyes(h, .13, .07, .245, .07), h: 1.2, mouth: [0, -.06, .45], pd: 2.6,
    extra: (T, a) => {
      // 在池塘里慢慢漂
      g.position.x = Math.sin(T * .35) * .45; g.position.z = Math.sin(T * .27) * .35;
      g.rotation.y += Math.sin(T * .5) * .4; g.rotation.x = Math.sin(T * 1.7) * .05;
      wings.forEach((w, k) => w.rotation.z = (k ? 1 : -1) * (a ? .3 + Math.sin(T * 30) * .5 : .05));
    } };
}
function horse(g) {
  const B = 0xc9874a, D = 0x6b3f22, Mz = 0xf5d6ae;
  for (const [x, z] of [[-.28, .5], [.28, .5], [-.28, -.5], [.28, -.5]]) { part(g, CYL, B, [.12, .8, .12], [x, .42, z]); part(g, SPH, D, [.14, .08, .14], [x, .04, z], 0, flat); }
  part(g, SPH, B, [.5, .5, .85], [0, 1.2, 0]);
  part(g, CYL, B, [.22, .9, .22], [0, 1.65, .62], [.5, 0, 0]);
  for (const [y, z] of [[1.57, .35], [1.79, .47], [2.01, .59]]) part(g, SPH, D, [.09, .16, .12], [0, y, z], [.5, 0, 0]);
  const tail = grp(g, 0, 1.4, -.82); part(tail, SPH, D, [.12, .42, .12], [0, -.32, -.12], [.35, 0, 0]);
  const h = grp(g, 0, 2.12, .92); part(h, SPH, B, [.3, .32, .36]);
  part(h, SPH, Mz, [.24, .2, .22], [0, -.16, .28], 0, { t: .02 });
  part(h, SPH, D, [.12, .1, .1], [0, .3, .1], 0, flat);
  for (const s of [-1, 1]) { part(h, CONE, B, [.07, .2, .06], [s * .15, .36, -.08], [0, 0, -s * .25]); part(h, SPH, D, [.04, .03, .02], [s * .08, -.13, .49], 0, flat); }
  cheeks(h, .22, -.05, .24); smile(h, -.27, .46);
  return { head: h, eyes: eyes(h, .16, .1, .28, .08), tail, h: 2.5, mouth: [0, -.2, .5], pd: 3.4 };
}
function dog(g) {
  const Tn = 0xf0c080, W = 0xfff8ee, Br = 0x9a6236;
  for (const [x, z] of [[-.24, .32], [.24, .32], [-.24, -.32], [.24, -.32]]) { part(g, CYL, Tn, [.11, .38, .11], [x, .19, z]); part(g, SPH, W, [.12, .07, .14], [x, .04, z + .03], 0, flat); }
  part(g, SPH, Tn, [.42, .4, .58], [0, .66, 0]);
  part(g, SPH, W, [.28, .28, .12], [0, .7, .52], 0, flat);
  const tail = grp(g, 0, .85, -.54); part(tail, CYL, Tn, [.05, .42, .05], [0, .17, -.08], [-.5, 0, 0]); part(tail, SPH, W, [.07, .07, .07], [0, .36, -.18]);
  const h = grp(g, 0, 1.18, .46); part(h, SPH, Tn, [.42, .38, .38]);
  part(h, SPH, W, [.22, .15, .15], [0, -.13, .3], 0, { t: .02 });
  part(h, SPH, 0x2a2230, [.08, .06, .05], [0, -.06, .44], 0, { t: .015 });
  part(h, SPH, 0xff7b93, [.06, .06, .03], [0, -.27, .36], 0, flat);
  const ears = [-1, 1].map(s => { const e = grp(h, s * .33, .2, -.02); e.rotation.z = s * .35; part(e, SPH, Br, [.12, .27, .09], [0, -.2, 0]); return e; });
  cheeks(h, .27, -.08, .27); smile(h, -.2, .43);
  return { head: h, eyes: eyes(h, .15, .07, .34, .08), tail, h: 1.7, mouth: [0, -.2, .45],
    extra: (T, a) => { tail.rotation.y = Math.sin(T * (a ? 22 : 12)) * .6; ears.forEach((e, k) => e.rotation.z = (k ? 1 : -1) * (.35 + (a ? Math.sin(T * 20) * .25 : Math.sin(T * 2) * .04))); } };
}

/* ---------- 食物（顺序同主角） ---------- */
const FOOD = [
  // 青草捆
  g => { for (let k = 0; k < 6; k++) { const a = (k - 2.5) * .16; part(g, CONE, k % 2 ? 0x5cc84a : 0x7bd65a, [.07, .7, .07], [Math.sin(a) * .25, .08, (k % 2 - .5) * .08], [0, 0, -a], { t: .015 }); }
    part(g, CYL, 0xd9a050, [.15, .1, .15], [0, -.1, 0]); },
  // 玉米
  g => { const c = grp(g); c.rotation.z = -.5; part(c, SPH, 0xffd23f, [.16, .34, .16]);
    for (const s of [-1, 1]) part(c, SPH, 0x6fcf4a, [.1, .32, .06], [s * .12, -.08, .04], [0, 0, s * .35]);
    part(c, CYL, 0x6fcf4a, [.05, .12, .05], [0, -.38, 0]); },
  // 三叶草
  g => { part(g, CYL, 0x4f9a36, [.03, .5, .03], [0, -.25, 0], 0, flat);
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; part(g, SPH, 0x5cc84a, [.16, .15, .05], [Math.sin(a) * .15, .05 + Math.cos(a) * .15, 0], 0, { t: .015 }); }
    part(g, SPH, 0xffffff, [.07, .07, .07], [0, .05, .05], 0, flat); },
  // 一把谷粒
  g => { part(g, CYL, 0xc8915a, [.36, .06, .36], [0, -.05, 0], 0, { t: .02 });
    for (let k = 0; k < 13; k++) { const a = k * 2.4, r = Math.sqrt(k / 13) * .28; part(g, SPH, 0xffd23f, [.06, .055, .06], [Math.cos(a) * r, .14 - r * .45, Math.sin(a) * r], 0, { t: .012 }); } },
  // 面包片
  g => { part(g, BOX, 0xd08a3e, [.5, .42, .1], [0, -.05, 0]);
    for (const s of [-1, 1]) { part(g, SPH, 0xd08a3e, [.15, .15, .05], [s * .12, .17, 0]); part(g, SPH, 0xfff0c8, [.12, .12, .055], [s * .12, .17, 0], 0, flat); }
    part(g, BOX, 0xfff0c8, [.42, .34, .11], [0, -.05, 0], 0, flat); },
  // 胡萝卜
  g => { part(g, CONE, 0xff8c2a, [.13, .55, .13], 0, [PI, 0, 0]); for (const r of [-.35, 0, .35]) part(g, SPH, 0x5cc84a, [.04, .15, .04], [r * .25, .38, 0], [0, 0, r]); },
  // 骨头
  g => { part(g, CYL, 0xfff8ec, [.07, .5, .07], 0, [0, 0, PI / 2]); for (const x of [-.27, .27]) for (const y of [-.07, .07]) part(g, SPH, 0xfff8ec, [.1, .1, .1], [x, y, 0]); },
];

const DEFS = [
  { name: '小奶牛', c: '#5b5d70', cry: '哞哞哞', snd: 'moo', food: '青草', b: cow, pad: 0xc4ea96, fence: 0xd39a5c, trick: 'jump' },
  { name: '小猪', c: '#ff8fab', cry: '哼哼哼', snd: 'oink', food: '玉米', b: pig, pad: 0xdcbf8e, fence: 0xd39a5c, trick: 'spin' },
  { name: '小羊', c: '#a99be0', cry: '咩咩咩', snd: 'baa', food: '三叶草', b: sheep, pad: 0xbfe68c, fence: 0xfff1d6, trick: 'dance' },
  { name: '母鸡', c: '#ff5a4e', cry: '咯咯哒', snd: 'cluck', food: '谷粒', b: hen, pad: 0xf2d98f, fence: 0xfff1d6, trick: 'jump' },
  { name: '小鸭子', c: '#ffc21a', cry: '嘎嘎嘎', snd: 'quack', food: '面包', b: duck, pond: true, trick: 'spin' },
  { name: '小马', c: '#c9874a', cry: '咴咴咴', snd: 'neigh', food: '胡萝卜', b: horse, pad: 0xe4cf9a, fence: 0xd39a5c, trick: 'jump' },
  { name: '小狗', c: '#e8a85c', cry: '汪汪汪', snd: 'woof', food: '骨头', b: dog, pad: 0xc8eba0, fence: 0xfff1d6, trick: 'spin' },
];

/** 小房子：盒子墙 + 山墙 + 两片坡屋顶（谷仓、鸡舍、狗窝共用） */
function house(par, w, h, d, wall, roof) {
  part(par, BOX, wall, [w, h, d], [0, h / 2, 0]);
  const q = w / Math.SQRT2, th = Math.max(.1, w * .05), L = q + .3;
  part(par, BOX, wall, [q, q, d * .98], [0, h, 0], [0, 0, PI / 4]);
  for (const s of [-1, 1]) part(par, BOX, roof, [L, th, d + .3], [s * (w / 4 + th * .35), h + w / 4 + th * .35, 0], [0, 0, -s * PI / 4]);
}

export default function createFarm(ctx) {
  const scene = new THREE.Scene();
  const fx = new Particles(scene);
  const picks = [], actors = [];
  const rnd = seeded(23);
  const SKY_DAY = skyTexture([[0, '#4fc0ff'], [.55, '#9fe0ff'], [1, '#e6fbff']]);
  const SKY_NIGHT = skyTexture([[0, '#0a1240'], [.6, '#1d2a66'], [1, '#34457f']]);
  scene.background = SKY_DAY;
  scene.fog = new THREE.Fog(0xcdf1ff, 55, 130);
  const L = addLights(scene, { size: 30 });
  const HALO = new THREE.MeshBasicMaterial({ color: 0xffe680, transparent: true, opacity: .28, depthWrite: false });
  const mid = k => (k + .5) / N * TAU;                       // 两个主角之间的方向
  const at = (a, r, off = 0) => [Math.sin(a) * r + Math.cos(a) * off, Math.cos(a) * r - Math.sin(a) * off]; // off：切向偏移
  const pick = (o, kind, extra) => { o.userData = { kind, ...extra }; picks.push(o); return o; };

  // 夜里会亮的东西：白天原材质，夜里换 GLOW
  const glows = [];
  const glowPart = (par, geo, day, nightCol, s, p, r, o) => { const m = part(par, geo, day, s, p, r, o); glows.push({ m, day: m.material, night: GLOW(nightCol) }); return m; };
  const nightOnly = [];

  let night = false, wmBoost = 0, trBoost = 0, trA = 0, trPuff = 0, barnT = -1, barnNote = 0, ripT = -1;
  const eggs = [], carrots = [], cabbages = [], trees = [], sunflowers = [], hays = [], lamps = [];

  /* ---------- 地面 / 土路 ---------- */
  const ground = pick(part(scene, CYL, 0x8fd16a, [80, 1, 80], [0, -.5, 0], 0, { out: false, shadow: false }), 'ground');
  ground.receiveShadow = true;
  // 中间一圈土路（拖拉机在上面绕圈开）+ 中间小草坪
  const road = pick(part(scene, CYL, 0xdcb27a, [6.3, .06, 6.3], [0, .03, 0], 0, { out: false, shadow: false }), 'ground'); road.receiveShadow = true;
  const lawn = pick(part(scene, CYL, 0x9bd873, [4.5, .1, 4.5], [0, .05, 0], 0, { t: .05, shadow: false }), 'ground'); lawn.receiveShadow = true;

  /* ---------- 围栏 / 池塘 ---------- */
  function fence(root, r, c) {
    const n = 8, gap = .75, pts = [];
    for (let k = 0; k <= n; k++) { const f = gap + (TAU - 2 * gap) * k / n; pts.push([Math.sin(f) * r, Math.cos(f) * r]); }
    for (const [x, z] of pts) part(root, CYL, c, [.09, .8, .09], [x, .5, z]);
    for (let k = 0; k < n; k++) {
      const [x1, z1] = pts[k], [x2, z2] = pts[k + 1], g = grp(root, (x1 + x2) / 2, .62, (z1 + z2) / 2);
      g.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      part(g, CYL, c, [.055, Math.hypot(x2 - x1, z2 - z1), .055], 0, [PI / 2, 0, 0]);
    }
  }
  const WATER_Y = .19;
  function buildPond(root) {
    const w = part(root, CYL, 0x5ec8f0, [2.9, .1, 2.6], [0, .12, 0], 0, { t: .1, shadow: false });
    w.receiveShadow = true; w.userData.kind = 'pond';
    for (let k = 0; k < 7; k++) { const f = 1 + (TAU - 2) * k / 6; part(root, SPH, k % 2 ? 0xb9b2a6 : 0xcfc8bb, [.42, .24, .34], [Math.sin(f) * 2.95, .12, Math.cos(f) * 2.65], [0, f, 0]); }
    for (const [x, z, hh] of [[-1.9, -1.6, 1.1], [-1.5, -2.0, .9], [1.8, -1.7, 1.2]]) {
      part(root, CYL, 0x4f9a36, [.035, hh, .035], [x, hh / 2 + .1, z], 0, { t: .015 });
      part(root, SPH, 0x8a5a2b, [.08, .2, .08], [x, hh + .1, z], 0, { t: .015 });
    }
    part(root, CYL, 0x5cc84a, [.38, .03, .38], [1.3, WATER_Y - .01, -1.1], 0, flat);
    part(root, CYL, 0x5cc84a, [.3, .03, .3], [-1.5, WATER_Y - .01, .5], 0, flat);
    part(root, SPH, 0xff9ec4, [.12, .08, .12], [1.35, WATER_Y + .05, -1.05], 0, { t: .015 });
  }
  const ripple = part(scene, TOR(1, .04), 0xeefcff, [1, 1, 1], 0, [PI / 2, 0, 0], flat); ripple.visible = false;

  /* ---------- 母鸡窝：鸡舍 + 两个窝里的蛋（点了孵出小鸡） ---------- */
  function chick(par) {
    const g = grp(par, 0, .22, 0);
    part(g, SPH, 0xffe14d, [.17, .16, .18], [0, .17, 0], 0, { t: .02 });
    part(g, SPH, 0xffe14d, [.13, .13, .13], [0, .38, .06], 0, { t: .02 });
    part(g, CONE, 0xff9a2e, [.045, .09, .045], [0, .37, .21], [PI / 2, 0, 0], flat);
    for (const s of [-1, 1]) {
      part(g, SPH, 0x1d1d2b, [.025, .032, .02], [s * .055, .41, .17], 0, flat);
      part(g, SPH, 0xffd23f, [.04, .08, .11], [s * .16, .18, -.01], [0, 0, s * .3], flat);
    }
    return g;
  }
  function henPen(root) {
    const coop = grp(root, 0, .22, -2); house(coop, 1.4, .9, 1, 0xffd36b, 0xe0503f);
    part(coop, BOX, 0x6b4a3a, [.42, .5, .04], [0, .25, .51], 0, flat);
    glowPart(coop, SPH, 0x8fd3ff, 0xffe38a, [.14, .14, .03], [0, 1.15, .5], 0, flat);
    for (const s of [-1, 1]) {
      const x = s * 1.5, z = .6;
      part(root, TOR(.24, .08), 0xe0b860, [1, 1, 1], [x, .28, z], [PI / 2, 0, 0], { t: .02 });
      const g = grp(root, x, .46, z); g.userData = { kind: 'egg', n: eggs.length };
      part(g, HALF, 0xfff6e6, [.19, .2, .19], 0, [PI, 0, 0]);
      const top = grp(g); part(top, HALF, 0xfff6e6, [.19, .28, .19]);
      const hit = new THREE.Mesh(SPH, HIT); hit.scale.setScalar(.45); g.add(hit);
      const ch = chick(root); ch.visible = false;
      eggs.push({ g, top, ch, st: 'idle', t: 0, x, z, s, a0: Math.atan2(x, z), cp: 0 });
    }
  }
  const PEN = [
    root => { const t = grp(root, 0, .22, -2.1); part(t, BOX, 0xb07a48, [1.5, .45, .55], [0, .25, 0]); part(t, SPH, 0xf2c94c, [.65, .15, .22], [0, .5, 0]); },
    root => { part(root, CYL, 0x9a6a45, [1.1, .04, .8], [1.4, .24, -1], 0, flat); part(root, CYL, 0x9a6a45, [.6, .04, .45], [-1.6, .24, -1.3], 0, flat); },
    root => part(root, SPH, 0x5cbf4a, [.55, .45, .5], [-1.7, .5, -1.4]),
    henPen,
    null,
    root => { part(root, CYL, 0xf2c94c, [.45, .9, .45], [1.7, .67, -1.3], [0, 0, PI / 2]); part(root, TOR(.25, .04), 0xc99a2e, [1, 1, 1], [2.16, .67, -1.3], [0, PI / 2, 0], flat); },
    root => { const k = grp(root, 0, .22, -2); house(k, 1.3, .9, 1.1, 0xe85a4f, 0x4a7fd0);
      part(k, BOX, 0x3a2a2a, [.45, .5, .04], [0, .25, .56], 0, flat); part(k, SPH, 0x3a2a2a, [.225, .225, .04], [0, .5, .56], 0, flat); },
  ];

  /* ---------- 主角：圆周 R 上，面朝外 ---------- */
  DEFS.forEach((d, i) => {
    const ang = i / N * TAU, dir = new V3(Math.sin(ang), 0, Math.cos(ang));
    const root = grp(scene, dir.x * R, 0, dir.z * R); root.rotation.y = ang; pick(root, 'actor', { i });
    if (d.pond) buildPond(root);
    else { const pad = part(root, CYL, d.pad, [3.2, .24, 3.2], [0, .1, 0], 0, { t: .06, shadow: false }); pad.receiveShadow = true; fence(root, 3, d.fence); }
    PEN[i]?.(root);
    // 土路：从中间圆路通到每个围栏
    const path = pick(part(scene, BOX, 0xdcb27a, [1.5, .06, 2.2], [dir.x * 7.1, .03, dir.z * 7.1], [0, ang, 0], flat), 'ground'); path.receiveShadow = true;
    const a = grp(root, 0, d.pond ? 0 : .22, 0), r = d.b(a);
    actors.push({ ...d, ...r, i, ang, dir, root, a, wake: 0, zt: 1 + rnd() * 2, tk: 0 });
  });
  const HEN = actors[3], DUCK = actors[4];
  const headPos = an => { an.head.getWorldPosition(_hp); _hp.y += .45; return _hp; };

  /* ---------- 谷仓（主角 0 和 1 之间，远处） ---------- */
  const [bx, bz] = at(mid(0), 23);
  const barn = pick(grp(scene, bx, 0, bz), 'barn'); barn.rotation.y = mid(0) + PI;  // 正面朝向场地中心
  house(barn, 5, 3.4, 4.4, 0xe0503f, 0x8c3b2e);
  part(barn, BOX, 0x4a2a20, [2.3, 2.4, .04], [0, 1.2, 2.21], 0, flat);       // 门里面黑黑的
  part(barn, SPH, 0xf2c94c, [.8, .45, .06], [0, .25, 2.24], 0, flat);       // 门里的干草
  const doors = [-1, 1].map(s => {
    const d = grp(barn, s * 1.15, 0, 2.3), px = -s * .575;
    part(d, BOX, 0xc9402f, [1.15, 2.4, .1], [px, 1.2, 0]);
    for (const r of [-.45, .45]) part(d, BOX, 0xffffff, [.09, 2.3, .03], [px, 1.2, .06], [0, 0, r], flat);
    return d;
  });
  glowPart(barn, BOX, 0x8fd3ff, 0xffe38a, [.9, .9, .1], [0, 4.3, 2.17]);
  part(barn, BOX, 0xffffff, [.9, .08, .02], [0, 4.3, 2.23], 0, flat); part(barn, BOX, 0xffffff, [.08, .9, .02], [0, 4.3, 2.23], 0, flat);
  for (const s of [-1, 1]) glowPart(barn, BOX, 0x8fd3ff, 0xffe38a, [.08, .8, .9], [s * 2.5, 2.2, 0]);
  barn.updateMatrixWorld(true);
  const barnDoorP = barn.localToWorld(new V3(0, 1.5, 2.8)), barnFace = new V3(-Math.sin(mid(0)), 0, -Math.cos(mid(0)));
  const hayBits = [...Array(6)].map(() => { const m = part(scene, BOX, 0xf2c94c, [.28, .06, .1], 0, 0, flat); m.visible = false; m.userData = { v: new V3(), t: 0 }; return m; });

  /* ---------- 风车（主角 2 和 3 之间，远处） ---------- */
  const [wx, wz] = at(mid(2), 27);
  const wm = pick(grp(scene, wx, 0, wz), 'windmill'); wm.rotation.y = mid(2) + PI;
  part(wm, CYL, 0xfff3e0, [1.35, 3.2, 1.35], [0, 1.6, 0]); part(wm, CYL, 0xfff3e0, [1.1, 3, 1.1], [0, 4.6, 0]);
  part(wm, CONE, 0xe0503f, [1.45, 1.6, 1.45], [0, 6.9, 0]);
  part(wm, BOX, 0x6b4a3a, [.7, 1.2, .1], [0, .6, 1.32], 0, flat);
  glowPart(wm, SPH, 0x8fd3ff, 0xffe38a, [.28, .28, .06], [0, 4.4, 1.08], 0, flat);
  part(wm, CYL, 0x8c5a3a, [.1, .7, .1], [0, 5.6, 1.35], [PI / 2, 0, 0]);
  const rotor = grp(wm, 0, 5.6, 1.7); part(rotor, SPH, 0x8c5a3a, [.32, .32, .32]);
  for (let k = 0; k < 4; k++) { const b = grp(rotor); b.rotation.z = k * PI / 2; part(b, BOX, 0xfff8ea, [.55, 3, .08], [0, 1.85, 0]); part(b, BOX, k % 2 ? 0x5ec8f0 : 0xff8fab, [.62, .7, .1], [0, 3, 0]); }
  wm.updateMatrixWorld(true);
  const wmHub = wm.localToWorld(new V3(0, 5.6, 2));

  /* ---------- 拖拉机：中间圆路上绕圈（比镜头更内圈） ---------- */
  const TR_R = 5.4;
  const tractor = pick(grp(scene), 'tractor'), tb = grp(tractor);
  part(tb, BOX, 0xe8453c, [.85, .55, 1.7], [0, .72, .15]);
  part(tb, BOX, 0x8fd3ff, [.8, .7, .75], [0, 1.35, -.3]);
  part(tb, BOX, 0xffd23f, [1, .12, .95], [0, 1.76, -.3]);
  part(tb, CYL, 0x55555f, [.07, .55, .07], [.25, 1.25, .65]);
  eyes(tb, .2, .82, 1.01, .09, true); smile(tb, .6, 1.01); cheeks(tb, .32, .64, 1.0);
  for (const s of [-1, 1]) {
    part(tractor, CYL, 0x3a3a46, [.55, .3, .55], [s * .6, .55, -.35], [0, 0, PI / 2]); part(tractor, CYL, 0xffd23f, [.25, .32, .25], [s * .6, .55, -.35], [0, 0, PI / 2], flat);
    part(tractor, CYL, 0x3a3a46, [.3, .22, .3], [s * .48, .3, .72], [0, 0, PI / 2]); part(tractor, CYL, 0xffd23f, [.13, .24, .13], [s * .48, .3, .72], [0, 0, PI / 2], flat);
  }
  { const h = new THREE.Mesh(SPH, HIT); h.scale.setScalar(1.3); h.position.y = .9; tractor.add(h); }

  /* ---------- 苹果树（中心一棵大的 + 主角之间远处几棵） ---------- */
  function tree(x, z, s, n = 5) {
    const g = pick(grp(scene, x, 0, z), 'tree', { shake: 0 }); g.scale.setScalar(s); trees.push(g);
    part(g, CYL, 0x9c6b3c, [.28, 2, .28], [0, 1, 0]);
    part(g, SPH, 0x5cbf4a, [1.4, 1.2, 1.4], [0, 2.6, 0]); part(g, SPH, 0x72d35c, [1, .9, 1], [.5, 3.4, .2]); part(g, SPH, 0x4fae45, [.9, .8, .9], [-.5, 3.3, -.3]);
    for (let k = 0; k < n; k++) { const a = k / n * TAU + .4; part(g, SPH, 0xff4d4d, [.17, .16, .17], [Math.sin(a) * 1.25, 2.3 + (k % 2) * .6, Math.cos(a) * 1.25], 0, flat); }
    return g;
  }
  tree(0, 0, 1.15, 6);
  for (const [k, r] of [[1, 26], [3, 24], [5, 24], [6, 24]]) tree(...at(mid(k), r), .95 + rnd() * .25, 4);
  const apples = [...Array(6)].map(() => {
    const m = grp(scene); part(m, SPH, 0xff4d4d, [.24, .22, .24]); part(m, CYL, 0x7a4b2a, [.025, .14, .025], [0, .26, 0], 0, flat); part(m, SPH, 0x5bc24a, [.1, .03, .06], [.08, .3, 0], [0, 0, .5], flat);
    m.visible = false; m.userData = { vy: 0, t: -1 }; return m;
  });
  let appleIdx = 0;
  function dropApple(tr) {
    const m = apples[appleIdx++ % apples.length], a = Math.random() * TAU, r = .6 + Math.random() * .6;
    tr.localToWorld(m.position.set(Math.sin(a) * r, 2.2, Math.cos(a) * r));
    m.visible = true; m.scale.setScalar(1); m.userData.vy = 0; m.userData.t = 0;
  }

  /* ---------- 菜地（主角 1 和 2 之间）：两排胡萝卜 + 一排白菜 ---------- */
  const garden = pick(grp(scene, ...[at(mid(1), 17)].map(([x, z]) => [x, 0, z])[0]), 'garden'); garden.rotation.y = mid(1);
  for (const z of [-1.3, 0, 1.3]) { const b = part(garden, BOX, 0x9a6a3f, [5.2, .22, .9], [0, .11, z], 0, { t: .03 }); b.receiveShadow = true; }
  for (const z of [1.3, -1.3]) for (let k = 0; k < 4; k++) {
    const c = grp(garden, -1.95 + k * 1.3, .22, z), body = grp(c);
    part(body, CONE, 0xff8c2a, [.13, .45, .13], [0, -.12, 0], [PI, 0, 0]);
    part(body, SPH, 0x4cc84a, [.05, .2, .05], [-.05, .3, 0], [0, 0, .35], flat); part(body, SPH, 0x4cc84a, [.05, .22, .05], [.05, .32, 0], [0, 0, -.35], flat);
    const hit = new THREE.Mesh(SPH, HIT); hit.scale.setScalar(.45); hit.position.y = .25; c.add(hit);
    c.userData = { kind: 'carrot', st: 0, t: 0, body }; carrots.push(c);
  }
  for (let k = 0; k < 4; k++) {
    const cb = grp(garden, -1.95 + k * 1.3, .22, 0); cb.userData = { kind: 'cabbage', t: -1 };
    part(cb, SPH, 0x8fd86a, [.34, .26, .34], [0, .18, 0]); part(cb, SPH, 0xc8f59a, [.2, .17, .2], [0, .3, 0], 0, { t: .02 });
    cabbages.push(cb);
  }

  /* ---------- 干草垛 ---------- */
  function hayStack(x, z, ry, layout) {
    const g = pick(grp(scene, x, 0, z), 'hay', { t: -1 }); g.rotation.y = ry; hays.push(g);
    for (const [px, py] of layout) {
      part(g, CYL, 0xf2c94c, [.62, 1.2, .62], [px, py + .62, 0], [0, 0, PI / 2]);
      for (const s of [-1, 1]) part(g, TOR(.32, .04), 0xc99a2e, [1, 1, 1], [px + s * .61, py + .62, 0], [0, PI / 2, 0], flat);
    }
  }
  hayStack(...at(mid(2), 14.5), mid(2) + .4, [[-.7, 0], [.7, 0]]);
  hayStack(...at(mid(6), 14.5), mid(6) - .3, [[0, 0]]);
  hayStack(...at(mid(4), 21), mid(4), [[-.7, 0], [.7, 0], [0, 1.15]]);

  /* ---------- 向日葵（有笑脸） ---------- */
  function sunflower(x, z, ry, s) {
    const sf = pick(grp(scene, x, 0, z), 'sunflower', { t: -1, ry, ph: rnd() * 6 }); sf.rotation.y = ry; sf.scale.setScalar(s);
    part(sf, CYL, 0x4caf50, [.06, 1.9, .06], [0, .95, 0], 0, { t: .02 });
    for (const q of [-1, 1]) part(sf, SPH, 0x5cc84a, [.24, .05, .11], [q * .2, q > 0 ? 1.05 : .8, 0], [0, 0, q * .4], flat);
    const hd = grp(sf, 0, 1.95, .05);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; part(hd, SPH, 0xffd23f, [.13, .22, .05], [Math.sin(a) * .3, Math.cos(a) * .3, -.02], [0, 0, -a], flat); }
    part(hd, SPH, 0x9a5b2a, [.24, .24, .08], [0, 0, .02], 0, { t: .02 });
    eyes(hd, .08, .05, .09, .04); smile(hd, -.06, .1);
    sf.userData.hd = hd; sunflowers.push(sf);
  }
  for (const k of [3, 4, 5]) { sunflower(...at(mid(k), 13.5, -.6), mid(k), 1); sunflower(...at(mid(k), 13.7, .65), mid(k), .85); }

  /* ---------- 路灯（中间圆路外侧，主角之间） ---------- */
  for (const k of [0, 2, 4, 6]) {
    const lp = pick(grp(scene, ...[at(mid(k), 8.1)].map(([x, z]) => [x, 0, z])[0]), 'lamp');
    part(lp, CYL, 0x4a4a5a, [.08, 2.6, .08], [0, 1.3, 0]);
    const b = glowPart(lp, SPH, 0xfff7d6, 0xffe066, [.24, .24, .24], [0, 2.78, 0]);
    part(lp, CONE, 0x4a4a5a, [.32, .25, .32], [0, 3.08, 0]);
    const halo = part(lp, SPH, 0, [.7, .7, .7], [0, 2.78, 0], 0, { out: false, shadow: false, mat: HALO }); halo.visible = false; nightOnly.push(halo);
    lamps.push(b);
  }

  /* ---------- 远山 / 云 / 小花 ---------- */
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + rnd() * .3, r = 66 + rnd() * 8; part(scene, SPH, k % 2 ? 0x7cc46a : 0x8ccf72, [16 + rnd() * 6, 7 + rnd() * 6, 14], [Math.sin(a) * r, 0, Math.cos(a) * r], 0, flat); }
  const clouds = [...Array(5)].map((_, k) => {
    const g = pick(grp(scene), 'cloud', { a: k / 5 * TAU + .3, r: 48 + rnd() * 10, h: 11 + rnd() * 5, puff: 0 });
    for (const [x, y, z, r] of [[0, 0, 0, 1.6], [1.4, -.2, 0, 1.1], [-1.4, -.25, 0, 1.15], [.5, .6, .2, 1.1]]) part(g, SPH, 0xffffff, [r, r * .85, r], [x, y, z], 0, { shadow: false, t: .06 });
    g.scale.setScalar(2.6); return g;
  });
  const PET = [0xff6f91, 0xffc93c, 0xffffff, 0xb388ff, 0x6ec6ff];
  for (let k = 0; k < 24; k++) {
    const a = rnd() * TAU, r = 14 + rnd() * 22, f = (a / TAU * N) % 1;
    if (Math.min(f, 1 - f) < .2 && r < 24) continue;   // 主角正前方（镜头那边）不放
    const [x, z] = at(a, r);
    part(scene, SPH, PET[k % 5], [.18, .06, .18], [x, .05, z], 0, flat); part(scene, SPH, 0xffd23f, [.07, .05, .07], [x, .09, z], 0, flat);
  }
  // 点草地冒出来的小花（循环复用）
  const flowers = [...Array(8)].map((_, k) => {
    const g = grp(scene); g.visible = false; g.userData = { t: -1 };
    part(g, CYL, 0x4caf50, [.03, .4, .03], [0, .2, 0], 0, flat);
    for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; part(g, SPH, PET[k % 5], [.1, .05, .1], [Math.cos(a) * .11, .42, Math.sin(a) * .11], 0, flat); }
    part(g, SPH, 0xffd23f, [.07, .06, .07], [0, .44, 0], 0, flat); return g;
  });
  let flowerIdx = 0;
  // 小青蛙
  const frog = grp(scene); frog.visible = false; frog.userData = { t: -1, a: 0, x0: 0, z0: 0, k: -1 };
  const fb = grp(frog);
  part(fb, SPH, 0x6fd36a, [.32, .24, .34], [0, .24, 0]);
  for (const s of [-1, 1]) {
    part(fb, SPH, 0x6fd36a, [.12, .12, .12], [s * .15, .45, .12]);
    part(fb, SPH, 0xffffff, [.08, .08, .05], [s * .15, .47, .22], 0, flat); part(fb, SPH, 0x1d1d2b, [.045, .05, .03], [s * .15, .47, .26], 0, flat);
    part(fb, SPH, 0x5cbf4a, [.12, .1, .2], [s * .28, .12, -.12]);
  }
  smile(fb, .25, .34);

  /* ---------- 夜晚：萤火虫、月亮 ---------- */
  const flies = [...Array(16)].map(() => {
    const m = part(scene, SPH, 0, [.08, .08, .08], 0, 0, { out: false, shadow: false, mat: GLOW(0xf4ff8a) });
    m.visible = false; m.userData = { a: rnd() * TAU, r: 7 + rnd() * 7, h: .6 + rnd() * 2, ph: rnd() * 6, sp: (rnd() - .5) * .3 }; return m;
  });
  const moon = part(scene, SPH, 0, [2.5, 2.5, 2.5], [-28, 30, -42], 0, { out: false, shadow: false, mat: GLOW(0xfff6c8) });
  moon.visible = false; nightOnly.push(moon);

  /* ---------- 喂食 ---------- */
  const feeder = new Feeder(scene, fx, picks);
  const FEED = {
    build: i => FOOD[i],
    mouthOf: i => actors[i].head.localToWorld(_mo.set(...actors[i].mouth)),
    eaten: i => {
      const an = actors[i]; if (night) an.wake = Math.max(an.wake, 6);
      act(an, 'eat', 1.6, true); sfx.chomp(); fx.burst(headPos(an), 'heart', 14, .8);
      setTimeout(() => speak(`${an.food}真好吃！谢谢你！`), 650);
      ctx.earn(i);
    },
  };

  /* ---------- 点击各种东西 ---------- */
  const sparkle = p => { fx.burst(p, 'star', 4, .5); sfx.pop(); };
  function pullCarrot(c) {
    const d = c.userData; if (d.st !== 0) return false;
    d.st = 1; d.t = 0; sfx.pop(); fx.burst(c.localToWorld(_v.set(0, .4, 0)), 'star', 5, .6); return true;
  }
  function crackEgg(e) {
    if (e.st !== 'idle') return false;
    e.st = 'crack'; e.t = 0; sfx.drip(); return true;
  }
  function tapGround(p) {
    if (Math.random() < .35 && frog.userData.t < 0) {
      const d = frog.userData; d.t = 0; d.k = -1; d.a = Math.random() * TAU; d.x0 = p.x; d.z0 = p.z;
      frog.position.set(p.x, 0, p.z); frog.rotation.y = d.a; frog.scale.setScalar(.01); frog.visible = true;
      sfx.ribbit(); speak('小青蛙！呱呱呱！');
    } else {
      const f = flowers[flowerIdx++ % flowers.length];
      f.position.set(p.x, 0, p.z); f.scale.setScalar(.01); f.visible = true; f.userData.t = 0;
      sfx.pop(); fx.burst(p, 'star', 4, .5);
    }
  }

  return {
    id: 'farm', name: '农场', music: 'farm',
    hello: '我们来到农场啦！小动物们饿了，快来喂喂它们吧！',
    scene, fx, picks, actors,

    cam(mode, theta, i, por, pos, look) {
      if (mode === 'focus') {
        const an = actors[i], p = an.root.position, D = (por ? 7.6 : 5.2) + an.h * .75;
        pos.copy(p).addScaledVector(an.dir, D); pos.y = an.h * .7 + 1.9;
        look.copy(p); look.y = an.h * .5;
      } else {
        const r = por ? 31 : 21, h = por ? 21 : 13.5, o = por ? 0 : 1.5;
        pos.set(Math.sin(theta) * r, h, Math.cos(theta) * r); look.set(Math.sin(theta) * o, 0, Math.cos(theta) * o);
      }
    },
    homeTheta(i) { return actors[i].ang; },

    onFocus(i) {
      const an = actors[i]; feeder.reset();
      if (night && an.wake <= 0) { an.wake = 12; act(an, 'shake', 1, true); sfx.yawn(); }
      else { an.wake = Math.max(an.wake, 12); act(an, 'jump', 1, true); sfx[an.snd]?.(); }
      speak(`这是${an.name}！${an.cry}！${an.name}想吃${an.food}。`);
    },
    onHome() { feeder.drop(); },

    poke(i) {
      const an = actors[i];
      if (an.sleep) { an.wake = 3.5; act(an, 'shake', 1, true); sfx.yawn(); fx.burst(headPos(an), 'zzz', 3, .5); speak(`嘘，${an.name}困了，要睡觉啦。`); return; }
      const moves = [an.trick, 'jump', 'dance', 'spin'], ty = moves[an.tk++ % moves.length];
      act(an, ty, ty === 'dance' ? 1.4 : 1.1, true);
      sfx[an.snd]?.(); speak(`${an.cry}，我是${an.name}！`); fx.burst(headPos(an), 'heart', 8, .7);
    },

    onTap(hit) {
      const { o, p, kind } = hit, d = o.userData;
      switch (kind) {
        case 'food': if (feeder.feed()) sfx.pop(); break;
        case 'egg': { const e = eggs[d.n]; if (!crackEgg(e)) sparkle(p); break; }
        case 'barn':
          if (barnT < 0) {
            barnT = 0; barnNote = .3; sfx.chime();
            for (const m of hayBits) {
              m.visible = true; m.position.copy(barnDoorP); m.position.y = 1;
              m.userData.t = 0; m.userData.v.copy(barnFace).multiplyScalar(2 + Math.random() * 2.5);
              m.userData.v.x += (Math.random() - .5) * 3; m.userData.v.z += (Math.random() - .5) * 3; m.userData.v.y = 3.5 + Math.random() * 2.5;
            }
          } else sparkle(p);
          break;
        case 'windmill': wmBoost = 1; sfx.whoosh(); fx.burst(wmHub, 'spark', 10, 1.6); break;
        case 'tractor': trBoost = 1; sfx.honk(); fx.burst(tractor.localToWorld(_v.set(.25, 1.6, .65)), 'puff', 6, .8); break;
        case 'carrot': if (!pullCarrot(o)) sparkle(p); break;
        case 'garden': {
          // 点到菜畦：拔离手指最近的那根胡萝卜
          garden.worldToLocal(_v.copy(p)); let best = null, bd = 1e9;
          for (const c of carrots) if (c.userData.st === 0) { const dd = (c.position.x - _v.x) ** 2 + (c.position.z - _v.z) ** 2; if (dd < bd) { bd = dd; best = c; } }
          if (!best || !pullCarrot(best)) sparkle(p);
          break;
        }
        case 'cabbage': d.t = 0; sfx.boing(); fx.burst(p, 'spark', 5, .6); break;
        case 'tree': d.shake = 1; sfx.thud(); dropApple(o); if (Math.random() < .5) dropApple(o); break;
        case 'sunflower': if (d.t < 0) d.t = 0; sfx.giggle(); fx.burst(d.hd.getWorldPosition(_v), 'spark', 7, 1); break;
        case 'pond':
          sfx.splash(); fx.burst(p, 'drop', 10, 1.2);
          ripple.position.set(p.x, WATER_Y + .03, p.z); ripple.scale.setScalar(.2); ripple.visible = true; ripT = 0;
          if (!DUCK.sleep) act(DUCK, 'shake', .8);
          break;
        case 'hay': d.t = 0; sfx.boing(); fx.burst(p, 'puff', 4, .8); break;
        case 'lamp': sfx.ding(); fx.burst(o.localToWorld(_v.set(0, 2.8, 0)), 'spark', 6, .8); break;
        case 'cloud': d.puff = 1; sfx.boing(); fx.burst(p, 'star', 8, 1.5); break;
        case 'ground': tapGround(p); break;
        default: sparkle(p);
      }
    },

    attract() {
      const an = actors[(Math.random() * N) | 0];
      if (!an.sleep && act(an, 'jump')) fx.burst(headPos(an), 'spark', 5, .5);
    },

    update(dt, T, st) {
      /* 主角 */
      for (const an of actors) {
        if (an.wake > 0) an.wake -= dt;
        an.sleep = night && an.wake <= 0;
        if (an.sleep && (an.zt -= dt) < 0) { an.zt = 2.2 + Math.random() * 1.5; fx.burst(headPos(an), 'zzz', 1, .3); }
        stepActor(an, dt, T);
      }
      const had = feeder.f; feeder.update(dt, T, st, FEED); if (!had && feeder.f) sfx.drip();

      /* 风车 */
      rotor.rotation.z += dt * (.6 + wmBoost * 7); wmBoost = Math.max(0, wmBoost - dt * .3);

      /* 拖拉机 */
      trBoost = Math.max(0, trBoost - dt / 3.5);
      trA += dt * 1.3 * (1 + trBoost * 2.5) / TR_R;
      tractor.position.set(Math.sin(trA) * TR_R, 0, Math.cos(trA) * TR_R); tractor.rotation.y = trA + PI / 2;
      tb.position.y = Math.abs(Math.sin(T * 9)) * .04 * (1 + trBoost * 2);
      if ((trPuff -= dt) < 0) { trPuff = trBoost > 0 ? .25 : 1.3; fx.burst(tractor.localToWorld(_v.set(.25, 1.6, .65)), 'puff', 1, .3); }

      /* 谷仓开门 */
      if (barnT >= 0) {
        barnT += dt;
        const op = barnT < 3.6 ? ease(clamp01(barnT / .5)) : 1 - ease(clamp01((barnT - 3.6) / .5));
        doors[0].rotation.y = -op * 1.9; doors[1].rotation.y = op * 1.9;
        if (barnT < 3.2 && (barnNote -= dt) < 0) { barnNote = .45; fx.burst(barnDoorP, 'note', 2, .9); }
        if (barnT > 4.2) barnT = -1;
      }
      for (const m of hayBits) if (m.visible) {
        const d = m.userData; d.t += dt;
        if (m.position.y > .05) { d.v.y -= 9 * dt; m.position.addScaledVector(d.v, dt); m.rotation.x += dt * 6; m.rotation.z += dt * 4; }
        else { m.position.y = .05; m.rotation.x = 0; }
        if (d.t > 2.6) m.visible = false;
      }

      /* 蛋 → 小鸡 */
      for (const e of eggs) {
        e.t += dt; const { g, top, ch } = e;
        if (e.st === 'crack') {
          g.rotation.z = Math.sin(e.t * 45) * .18;
          if (e.t > .5) {
            e.st = 'run'; e.t = 0; g.rotation.z = 0; ch.visible = true; ch.scale.setScalar(.01); e.cp = .6;
            sfx.pop(); sfx.chirp(); fx.burst(HEN.root.localToWorld(_v.set(e.x, .7, e.z)), 'spark', 8, .6);
            if (!HEN.sleep) act(HEN, 'dance', 1.4, true);
          }
        } else if (e.st === 'run') {
          const t = e.t;
          if (t < .9) { top.position.set(e.s * t * .8, t * 2.2 - t * t * 2.5, 0); top.rotation.z = -e.s * t * 6; } else top.visible = false;
          // 小鸡：从蛋里跳出来，然后绕着母鸡跑
          const k = ease(clamp01((t - .3) / .6)), ca = e.a0 + Math.max(0, t - .3) * 2.2, rr = .95;
          ch.position.x = e.x + (Math.sin(ca) * rr - e.x) * k;
          ch.position.z = e.z + (Math.cos(ca) * rr - e.z) * k;
          ch.position.y = .22 + Math.abs(Math.sin(t * 11)) * .12 + (1 - k) * .15;
          ch.rotation.y = k > 0 ? ca + PI / 2 : 0;
          if ((e.cp -= dt) < 0) { e.cp = 1.3; sfx.chirp(); }
          if (t < 5) ch.scale.setScalar(back(Math.min(1, t * 3)));
          else { const s = Math.max(.001, 1 - (t - 5) / .3); ch.scale.setScalar(s); g.scale.setScalar(s); }
          if (t > 5.3) { ch.visible = false; g.visible = false; e.st = 'gone'; e.t = 0; }
        } else if (e.st === 'gone') {
          if (e.t > 1.5) { e.st = 'grow'; e.t = 0; g.visible = true; top.visible = true; top.position.set(0, 0, 0); top.rotation.set(0, 0, 0); g.scale.setScalar(.01); }
        } else if (e.st === 'grow') {
          g.scale.setScalar(Math.max(.01, back(Math.min(1, e.t * 2.5))));
          if (e.t > .45) { g.scale.setScalar(1); e.st = 'idle'; }
        }
      }

      /* 胡萝卜：拔出来飞一下 → 消失 → 长回来 */
      for (const c of carrots) {
        const d = c.userData, b = d.body; if (d.st === 0) continue; d.t += dt;
        if (d.st === 1) {
          const u = Math.min(1, d.t / 1.1);
          b.position.y = .45 * clamp01(d.t * 5) + 2.2 * Math.sin(u * PI); b.rotation.z = u * TAU * 1.5;
          b.scale.setScalar(u > .75 ? Math.max(.001, 1 - (u - .75) / .25) : 1);
          if (u >= 1) { b.visible = false; d.st = 2; d.t = 0; fx.burst(c.localToWorld(_v.set(0, .4, 0)), 'spark', 6, .6); }
        } else if (d.st === 2) {
          if (d.t > 4) { d.st = 3; d.t = 0; b.visible = true; b.position.y = 0; b.rotation.z = 0; b.scale.setScalar(.01); }
        } else {
          b.scale.setScalar(Math.max(.01, back(Math.min(1, d.t * 2))));
          if (d.t > .5) { b.scale.setScalar(1); d.st = 0; }
        }
      }
      for (const cb of cabbages) {
        const d = cb.userData; if (d.t < 0) continue; d.t += dt; const u = Math.min(1, d.t / .6);
        const sy = 1 - Math.sin(u * PI * 2) * .25 * (1 - u); cb.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
        if (u >= 1) { d.t = -1; cb.scale.setScalar(1); }
      }

      /* 树、苹果 */
      for (const t of trees) { const d = t.userData; if (d.shake > 0) { d.shake = Math.max(0, d.shake - dt * 1.4); t.rotation.z = Math.sin(T * 32) * .06 * d.shake; } }
      for (const m of apples) if (m.visible) {
        const d = m.userData; d.t += dt; d.vy -= 18 * dt; m.position.y += d.vy * dt;
        if (m.position.y < .24) { m.position.y = .24; d.vy = Math.abs(d.vy) > 1 ? -d.vy * .45 : 0; }
        if (d.t > 2.6) { m.scale.setScalar(Math.max(.001, 1 - (d.t - 2.6) * 3)); if (d.t > 2.9) m.visible = false; }
      }

      /* 向日葵 */
      for (const sf of sunflowers) {
        const d = sf.userData;
        if (d.t < 0) { d.hd.rotation.z = Math.sin(T * 1.2 + d.ph) * .1; continue; }
        d.t += dt; const u = Math.min(1, d.t / 1.8);
        d.hd.rotation.z = Math.sin(d.t * 14) * .45 * (1 - u); sf.rotation.y = d.ry + ease(u) * TAU; sf.rotation.z = Math.sin(d.t * 9) * .12 * (1 - u);
        if (u >= 1) { d.t = -1; sf.rotation.y = d.ry; sf.rotation.z = 0; }
      }

      /* 干草垛 */
      for (const h of hays) {
        const d = h.userData; if (d.t < 0) continue; d.t += dt; const u = Math.min(1, d.t / .6);
        const sy = 1 - Math.sin(u * PI * 3) * .18 * (1 - u); h.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
        if (u >= 1) { d.t = -1; h.scale.setScalar(1); }
      }

      /* 小青蛙：跳三下就不见 */
      { const d = frog.userData;
        if (d.t >= 0) {
          d.t += dt; const t = d.t;
          if (t < 2.1) {
            const k = Math.floor(t / .7), u = (t % .7) / .7, dist = (k + ease(u)) * .9;
            if (k !== d.k) { d.k = k; if (k === 2) sfx.ribbit(); }
            frog.position.set(d.x0 + Math.sin(d.a) * dist, Math.sin(u * PI) * .55, d.z0 + Math.cos(d.a) * dist);
            fb.scale.set(1, 1 + Math.sin(u * PI) * .25, 1); frog.scale.setScalar(back(Math.min(1, t * 4)));
          } else {
            const s = 1 - (t - 2.1) / .3; frog.scale.setScalar(Math.max(.001, s));
            if (s <= 0) { frog.visible = false; d.t = -1; }
          }
        } }
      for (const f of flowers) { const d = f.userData; if (d.t >= 0 && d.t < 1) { d.t += dt * 2.2; f.scale.setScalar(1.6 * back(Math.min(1, d.t))); } }

      /* 云 */
      for (const c of clouds) {
        const d = c.userData; d.a += dt * .01; d.puff = Math.max(0, d.puff - dt * 1.5);
        c.position.set(Math.sin(d.a) * d.r, d.h, Math.cos(d.a) * d.r); c.scale.setScalar(2.6 * (1 + Math.sin(d.puff * 14) * .12 * d.puff)); c.lookAt(0, d.h, 0);
      }

      /* 池塘涟漪 */
      if (ripT >= 0) { ripT += dt; ripple.scale.setScalar(.2 + ripT * 1.3); if (ripT > .8) { ripple.visible = false; ripT = -1; } }

      /* 萤火虫 */
      if (night) for (const m of flies) {
        const d = m.userData; d.a += d.sp * dt;
        m.position.set(Math.sin(d.a) * d.r + Math.sin(T * .7 + d.ph) * .6, d.h + Math.sin(T * 1.3 + d.ph) * .4, Math.cos(d.a) * d.r + Math.cos(T * .6 + d.ph) * .6);
        m.scale.setScalar(.05 + .04 * (.5 + .5 * Math.sin(T * 4 + d.ph)));
      }
    },

    setNight(on) {
      night = on;
      scene.background = on ? SKY_NIGHT : SKY_DAY;
      scene.fog.color.set(on ? 0x1a2456 : 0xcdf1ff);
      L.hemi.intensity = on ? .9 : 1.6; L.hemi.color.set(on ? 0x8fa0ff : 0xffffff); L.hemi.groundColor.set(on ? 0x2a4a3a : 0xa8d98f);
      L.sun.intensity = on ? .6 : 2.4; L.sun.color.set(on ? 0xa8b8ff : 0xfff2d8);
      for (const g of glows) g.m.material = on ? g.night : g.day;
      for (const m of flies) m.visible = on;
      for (const m of nightOnly) m.visible = on;
      for (const an of actors) { an.wake = 0; an.sleep = on; }
    },

    celebrate() {
      actors.forEach((an, k) => setTimeout(() => {
        an.wake = Math.max(an.wake, 5); act(an, k % 2 ? 'spin' : 'jump', 1.1, true);
        fx.burst(headPos(an), k % 2 ? 'heart' : 'star', 10, 1);
      }, k * 140));
      wmBoost = 1; trBoost = 1;
    },
  };
}
