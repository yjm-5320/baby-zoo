// 字母乐园场景：26 个动物化的大写英文字母（A~Z）+ 圈内字母地砖 + 圈外积木/彩虹/花树/飞鸟蝴蝶/昼夜烟花
import { THREE, V3, UP, PI, TAU, M, part, grp, eyes, cheeks, smile, SPH, CYL, CONE, BOX, TOR, GLOW, HIT, flat,
  ease, back, clamp01, seeded, skyTexture, addLights, Particles, stepActor, act } from './core.js';
import { sfx, speak } from './audio.js';

const R = 14;          // 26 个字母围成的圆半径（周长≈88，每字母间距≈3.38）
const N = 26;          // A~Z
const PAD_H = .2;      // 字母脚下小圆台高度
const _v = new V3(), _v2 = new V3(), _hp = new V3();

/* ---------- 共享胶囊几何体缓存（半径=1，中间圆柱长=k，配合等比缩放 s=[r,r,r] 做出圆润软胶笔画） ---------- */
const CAPS = {};
function CAP(k) {
  const q = Math.max(.25, Math.round(k * 4) / 4);
  return CAPS[q] ||= new THREE.CapsuleGeometry(1, q, 6, 14);
}
/** 两点间画一根圆头软胶笔画 */
function seg(par, col, x1, y1, x2, y2, r = .2, z = 0, o = {}) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  if (len < .001) return part(par, SPH, col, [r, r, r], [x1, y1, z], 0, { t: .024, ...o });
  const k = len / r;
  return part(par, CAP(k), col, [r, r, r], [(x1 + x2) / 2, (y1 + y2) / 2, z], [0, 0, Math.atan2(dy, dx) - PI / 2], { t: .024, ...o });
}
/** 画一段圆弧笔画（a0 逆时针到 a1），capA/capB 控制开放端头是否加圆球封口 */
function arc(par, col, cx, cy, rad, a0, a1, r = .2, z = 0, capA = false, capB = false, o = {}) {
  const span = a1 - a0;
  const opt = { t: .035, ...o };
  const m = part(par, TOR(rad, r, span), col, [1, 1, 1], [cx, cy, z], [0, 0, a0], opt);
  if (capA) part(par, SPH, col, [r, r, r], [cx + Math.cos(a0) * rad, cy + Math.sin(a0) * rad, z], 0, { t: .024, ...o });
  if (capB) part(par, SPH, col, [r, r, r], [cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad, z], 0, { t: .024, ...o });
  return m;
}
/** 隐形大碰撞球（放大点击范围） */
function addHit(par, sx, sy = sx, sz = sx, y = 0, z = 0) {
  const m = new THREE.Mesh(SPH, HIT);
  m.scale.set(sx, sy, sz);
  m.position.set(0, y, z);
  par.add(m);
  return m;
}
/** 可缩放腮红 */
function blush(h, x, y, z, s = .75) {
  for (const k of [-1, 1]) {
    part(h, SPH, 0xff9eb5, [.09 * s, .06 * s, .028 * s], [k * x, y, z], [0, k * .35, 0], flat);
  }
}
/** 贴在字母实心笔画正面的萌系五官（返回 eyes 数组） */
function addFace(par, x, y, z = .215, { ex = .14, er = .062, white = false, nose = null, beak = null, smY = -.09, smS = .82, bk = .75 } = {}) {
  const f = grp(par, x, y, z);
  const ey = eyes(f, ex, .03, 0, er, white);
  blush(f, ex + .09, -.045, -.01, bk);
  if (nose) part(f, SPH, nose[0], [nose[1], nose[2], nose[3] || .04], [0, nose[4] ?? -.03, .025], 0, flat);
  if (beak) part(f, CONE, beak, [.065, .13, .065], [0, -.04, .05], [PI / 2, 0, 0], flat);
  if (!beak) smile(f, smY, .01).scale.setScalar(smS);
  return { f, ey };
}

/* ---------- X 透明鱼专用半透明卡通材质 ---------- */
const XRAY_MAT = new THREE.MeshToonMaterial({ color: 0x6ce8e0, transparent: true, opacity: .58 });

/* ---------- 字母贴图生成器（用于扁平地砖和彩色积木，不依赖外部图片） ---------- */
function makeLetterTex(ch, bg, rim = '#ffffff', fg = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.fillRect(0, 0, 128, 128);
  x.strokeStyle = rim;
  x.lineWidth = 12;
  x.strokeRect(10, 10, 108, 108);
  x.fillStyle = fg;
  x.font = 'bold 84px "Trebuchet MS", "Arial Rounded MT Bold", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(ch, 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ============================================================================
 *  26 个动物化大写字母（A~Z）
 *  本地坐标约定：正面朝 +Z，-X 在左，+X 在右，+Y 向上，底端触 y=0，高度≈2.0
 *  全部笔画严格按标准大写字母方向绘制，绝不镜像。
 * ============================================================================ */

function buildA(a) { // A ant 小蚂蚁
  const C = 0xff5a68, D = 0x4a242c;
  seg(a, C, -.6, .2, 0, 1.8); seg(a, C, .6, .2, 0, 1.8); seg(a, C, -.34, .78, .34, .78);
  const { ey } = addFace(a, 0, .80, .215, { ex: .14, er: .062, white: true, smY: -.08 });
  // 头顶两根弯曲小触角
  const ants = [-1, 1].map(s => {
    const g = grp(a, s * .1, 1.98, 0);
    part(g, CYL, D, [.03, .34, .03], [s * .1, .14, 0], [0, 0, -s * .55], flat);
    part(g, SPH, C, [.075, .075, .075], [s * .22, .3, 0], 0, { t: .015, shadow: false });
    return g;
  });
  // 两侧共 6 条小蚂蚁腿
  const legs = [];
  for (const s of [-1, 1]) {
    for (const [lx, ly] of [[.36, 1.15], [.48, .75], [.58, .38]]) {
      const lg = grp(a, s * lx, ly, 0);
      part(lg, CYL, D, [.026, .28, .026], [s * .13, -.04, 0], [0, 0, s * 1.25], flat);
      legs.push({ lg, s, ph: ly * 4 });
    }
  }
  return {
    eyes: ey, pd: 4.3,
    extra: (T, ac, u) => {
      const sp = ac ? 18 : 3.2, amp = ac ? .38 : .1;
      ants.forEach((g, k) => g.rotation.z = Math.sin(T * sp + k * 2) * amp);
      legs.forEach(l => l.lg.rotation.z = Math.sin(T * (ac ? 22 : 4) + l.ph) * (ac ? .4 : .08));
    },
  };
}

function buildB(a) { // B bear 小熊
  const C = 0xc9854a, L = 0xf7dcb8, D = 0x52311b;
  seg(a, C, -.46, .2, -.46, 1.8);
  seg(a, C, -.46, 1.8, .04, 1.8);
  arc(a, C, .04, 1.41, .39, -PI / 2, PI / 2);
  seg(a, C, -.46, 1.02, .1, 1.02);
  arc(a, C, .1, .61, .41, -PI / 2, PI / 2);
  seg(a, C, -.46, .2, .1, .2);
  // 小熊圆耳朵
  const ears = [[-.48, 2.06], [.08, 2.04]].map(([ex, ey2]) => {
    const g = grp(a, ex, ey2, 0);
    part(g, SPH, C, [.16, .16, .1], 0, 0, { t: .02, shadow: false });
    part(g, SPH, L, [.09, .09, .06], [0, 0, .06], 0, flat);
    return g;
  });
  part(a, SPH, L, [.15, .1, .06], [-.2, 1.72, .205], 0, flat);
  const { ey } = addFace(a, -.2, 1.80, .22, { ex: .14, er: .056, nose: [D, .052, .038, .035, -.05], smY: -.11, smS: .72 });
  return {
    eyes: ey, pd: 4.2,
    extra: (T, ac) => {
      ears.forEach((e, k) => e.rotation.z = Math.sin(T * (ac ? 18 : 2.5) + k * PI) * (ac ? .25 : .06));
    },
  };
}

function buildC(a) { // C cat 小猫
  const C = 0xff9a3d, Pk = 0xffa6bd, W = 0xfff3de;
  arc(a, C, .08, 1.0, .78, .24 * PI, 1.76 * PI, .2, 0, true, true);
  // 尖尖小猫耳
  const ears = [[-.2, 2.04, .22], [.34, 2.02, -.22]].map(([ex, ey2, rz]) => {
    const g = grp(a, ex, ey2, 0);
    g.rotation.z = rz;
    part(g, CONE, C, [.15, .3, .1], [0, .08, 0], 0, { t: .02, shadow: false });
    part(g, CONE, Pk, [.08, .18, .05], [0, .06, .06], 0, flat);
    return g;
  });
  const { ey } = addFace(a, .06, 1.78, .218, { ex: .15, er: .06, nose: [Pk, .05, .035, .03, -.035], smY: -.09, smS: .78 });
  // 胡须
  for (const s of [-1, 1]) for (const dy of [-.02, -.07]) {
    part(a, CYL, W, [.014, .26, .014], [.06 + s * .29, 1.75 + dy, .21], [0, 0, PI / 2 + s * (dy * 2)], flat);
  }
  // 翘尾巴（从下端头伸出）
  const tail = grp(a, .65, .44, -.04);
  part(tail, TOR(.24, .065, PI * 1.15), C, [1, 1, 1], [.22, .12, 0], [0, 0, -PI * .45], { t: .02, shadow: false });
  return {
    eyes: ey, tail, pd: 4.3,
    extra: (T, ac) => {
      tail.rotation.z = Math.sin(T * (ac ? 14 : 3.2)) * (ac ? .45 : .14);
      ears.forEach((e, k) => e.rotation.x = Math.sin(T * (ac ? 16 : 2.2) + k) * (ac ? .3 : .06));
    },
  };
}

function buildD(a) { // D dog 小狗
  const C = 0xe8b468, D = 0x8a532d, K = 0x2a222b;
  seg(a, C, -.46, .2, -.46, 1.8);
  seg(a, C, -.46, 1.8, -.14, 1.8);
  seg(a, C, -.46, .2, -.14, .2);
  arc(a, C, -.14, 1.0, .8, -PI / 2, PI / 2);
  // 垂耳朵
  const ears = [[-.64, 1.8, .28], [.14, 1.78, -.28]].map(([ex, ey2, rz]) => {
    const g = grp(a, ex, ey2, .02);
    g.rotation.z = rz;
    part(g, SPH, D, [.13, .32, .09], [0, -.22, 0], 0, { t: .02, shadow: false });
    return g;
  });
  const { ey } = addFace(a, -.24, 1.78, .218, { ex: .14, er: .06, nose: [K, .072, .052, .05, -.045], smY: -.11, smS: .75 });
  part(a, SPH, 0xff7b96, [.048, .055, .02], [-.24, 1.62, .225], 0, flat); // 小红舌头
  // 摇尾巴
  const tail = grp(a, -.64, .36, -.05);
  part(tail, CYL, D, [.055, .38, .055], [-.14, .14, 0], [0, 0, .85], { t: .015, shadow: false });
  return {
    eyes: ey, tail, pd: 4.2,
    extra: (T, ac) => {
      tail.rotation.z = Math.sin(T * (ac ? 24 : 9)) * (ac ? .55 : .25);
      ears.forEach((e, k) => e.rotation.z = (k ? -.28 : .28) + Math.sin(T * (ac ? 18 : 2.8) + k * PI) * (ac ? .35 : .06));
    },
  };
}

function buildE(a) { // E elephant 大象
  const C = 0x7cb5e8, Pk = 0xffb3c8;
  seg(a, C, -.46, .2, -.46, 1.8);
  seg(a, C, -.46, 1.8, .48, 1.8);
  seg(a, C, -.46, 1.02, .34, 1.02);
  seg(a, C, -.46, .2, .5, .2);
  // 大耳朵（放上横两侧偏后，不遮挡 E 的三横轮廓）
  const ears = [-1, 1].map(s => {
    const g = grp(a, s < 0 ? -.66 : .64, 1.64, -.06);
    part(g, SPH, C, [.36, .42, .08], [s * .18, -.06, 0], [0, -s * .28, 0], { t: .022, shadow: false });
    part(g, SPH, Pk, [.24, .3, .04], [s * .17, -.07, .05], [0, -s * .28, 0], flat);
    return g;
  });
  const { ey } = addFace(a, 0, 1.82, .218, { ex: .16, er: .062, smY: -.1, smS: .7 });
  // 长鼻子（从上横前下方垂出并向上翘）
  const trunk = grp(a, 0, 1.68, .22);
  [[0, 0, .02, .09], [0, -.12, .12, .08], [0, -.2, .24, .07], [0, -.16, .36, .062]].forEach(([x, y, z, r]) => {
    part(trunk, SPH, C, [r, r, r], [x, y, z], 0, { t: .015, shadow: false });
  });
  return {
    eyes: ey, pd: 4.3,
    extra: (T, ac, u) => {
      const f = ac ? Math.sin(T * 20) * .5 : Math.sin(T * 2) * .09;
      ears.forEach((e, k) => e.rotation.y = (k ? -1 : 1) * f);
      trunk.rotation.x = ac ? -Math.sin(u * PI) * 1.15 : Math.sin(T * 2.2) * .12;
    },
  };
}

function buildF(a) { // F fish 小鱼
  const C = 0xff774c, Y = 0xffe055, W = 0xfff8eb;
  seg(a, C, -.42, .2, -.42, 1.8);
  seg(a, C, -.42, 1.8, .52, 1.8);
  seg(a, C, -.42, 1.04, .34, 1.04);
  // 白条纹（小丑鱼感）
  part(a, CYL, W, [.205, .14, .205], [-.42, 1.42, 0], 0, flat);
  part(a, CYL, W, [.205, .14, .205], [-.42, .62, 0], 0, flat);
  // 背鳍 + 侧鳍 + 尾鳍
  part(a, CONE, Y, [.16, .34, .07], [.05, 2.12, 0], [0, 0, .25], { t: .018, shadow: false });
  const tail = grp(a, -.64, .36, 0);
  part(tail, CONE, Y, [.18, .36, .06], [-.18, .12, 0], [0, 0, 1.1], { t: .018, shadow: false });
  part(tail, CONE, Y, [.18, .36, .06], [-.18, -.12, 0], [0, 0, 2.05], { t: .018, shadow: false });
  const { ey } = addFace(a, .04, 1.80, .218, { ex: .15, er: .062, white: true, smY: -.08, smS: .75 });
  return {
    eyes: ey, tail, pd: 4.2,
    extra: (T, ac) => {
      tail.rotation.y = Math.sin(T * (ac ? 22 : 5)) * (ac ? .75 : .28);
    },
  };
}

function buildG(a) { // G giraffe 长颈鹿
  const C = 0xffd23f, S = 0xd07a2d, K = 0x7a4422;
  arc(a, C, 0, 1.0, .78, .24 * PI, 1.92 * PI, .2, 0, true, false);
  seg(a, C, .74, .56, .74, .96);
  seg(a, C, .12, .96, .74, .96);
  // 长颈鹿斑点（flat 贴正面）
  for (const [sx, sy] of [[-.72, 1.24], [-.75, .82], [-.48, .38], [.18, .26], [.68, .72]]) {
    part(a, SPH, S, [.1, .08, .03], [sx, sy, .202], 0, flat);
  }
  // 小角 + 小耳
  const horns = [-1, 1].map(s => {
    const g = grp(a, s * .18, 1.96, 0);
    part(g, CYL, C, [.04, .24, .04], [0, .1, 0], [0, 0, -s * .16], { t: .015, shadow: false });
    part(g, SPH, K, [.08, .08, .08], [s * .03, .24, 0], 0, { t: .015, shadow: false });
    part(a, SPH, C, [.14, .06, .06], [s * .38, 1.9, 0], [0, 0, s * .35], { t: .015, shadow: false });
    return g;
  });
  const { ey } = addFace(a, 0, 1.78, .218, { ex: .15, er: .062, smY: -.08, smS: .8 });
  return {
    eyes: ey, pd: 4.3,
    extra: (T, ac) => {
      horns.forEach((h, k) => h.rotation.z = Math.sin(T * (ac ? 16 : 2.6) + k) * (ac ? .28 : .06));
    },
  };
}

function buildH(a) { // H horse 小马
  const C = 0xb86f3e, D = 0x5c331a, Mz = 0xf6d8b0;
  seg(a, C, -.52, .2, -.52, 1.8);
  seg(a, C, .52, .2, .52, 1.8);
  seg(a, C, -.52, 1.04, .52, 1.04);
  // 小马尖耳
  for (const s of [-1, 1]) {
    part(a, CONE, C, [.13, .28, .09], [s * .52, 2.1, 0], [0, 0, -s * .18], { t: .018, shadow: false });
    part(a, CYL, D, [.21, .14, .21], [s * .52, .12, 0], 0, flat); // 小蹄子
  }
  // 左侧鬃毛
  for (const my of [1.62, 1.34, 1.06, .78]) part(a, SPH, D, [.12, .14, .1], [-.74, my, -.02], 0, { t: .015, shadow: false });
  // 右侧马尾
  const tail = grp(a, .72, .85, -.04);
  part(tail, SPH, D, [.1, .34, .1], [.12, -.22, 0], [0, 0, .4], { t: .018, shadow: false });
  part(a, SPH, Mz, [.2, .11, .05], [0, .96, .205], 0, flat);
  const { ey } = addFace(a, 0, 1.06, .22, { ex: .17, er: .065, smY: -.1, smS: .82 });
  return {
    eyes: ey, tail, pd: 4.3,
    extra: (T, ac) => {
      tail.rotation.z = Math.sin(T * (ac ? 16 : 3.4)) * (ac ? .5 : .15);
    },
  };
}

function buildI(a) { // I iguana 小蜥蜴
  const C = 0x55c95a, Y = 0xffcb3d, L = 0xbef598;
  seg(a, C, 0, .2, 0, 1.8);
  seg(a, C, -.42, 1.8, .42, 1.8);
  seg(a, C, -.42, .2, .42, .2);
  // 淡色肚皮斑纹
  for (const sy of [1.36, 1.0, .64]) part(a, SPH, L, [.12, .08, .04], [0, sy, .195], 0, flat);
  // 一排背刺（沿着右侧 + 头顶）
  const spines = [];
  for (const [sx, sy, rz] of [[-.22, 2.04, .2], [0, 2.08, 0], [.22, 2.04, -.2], [.24, 1.38, -PI / 2], [.24, 1.0, -PI / 2], [.24, .62, -PI / 2]]) {
    spines.push(part(a, CONE, Y, [.075, .18, .075], [sx, sy, 0], [0, 0, rz], { t: .014, shadow: false }));
  }
  const { ey } = addFace(a, 0, 1.80, .218, { ex: .16, er: .064, white: true, smY: -.08, smS: .8 });
  const tail = grp(a, .56, .22, 0);
  part(tail, TOR(.2, .05, PI), C, [1, 1, 1], [.18, .12, 0], [0, 0, -PI / 2], { t: .015, shadow: false });
  return {
    eyes: ey, tail, pd: 4.2,
    extra: (T, ac) => {
      tail.rotation.z = Math.sin(T * (ac ? 18 : 3.5)) * (ac ? .4 : .12);
      const sc = 1 + (ac ? Math.abs(Math.sin(T * 16)) * .28 : 0);
      spines.forEach(s => s.scale.set(.075, .18 * sc, .075));
    },
  };
}

function buildJ(a) { // J jellyfish 水母
  const C = 0xcf78ff, Pk = 0xffa6e0;
  seg(a, C, -.22, 1.8, .48, 1.8);
  seg(a, C, .22, .62, .22, 1.8);
  arc(a, C, -.18, .62, .4, PI, TAU, .2, 0, true, false);
  // 伞帽顶饰 + 飘动触须
  part(a, SPH, Pk, [.28, .14, .18], [.13, 1.98, 0], 0, { t: .018, shadow: false });
  const tents = [[-.18, 1.58], [-.02, 1.58], [-.38, .22], [-.12, .16]].map(([tx, ty], k) => {
    const g = grp(a, tx, ty, -.04);
    part(g, CYL, k % 2 ? Pk : 0xe4b5ff, [.032, .46, .032], [0, -.22, 0], 0, flat);
    part(g, SPH, Pk, [.055, .055, .055], [0, -.46, 0], 0, flat);
    return g;
  });
  const { ey } = addFace(a, .13, 1.80, .218, { ex: .15, er: .062, white: true, smY: -.08, smS: .78 });
  return {
    eyes: ey, pd: 4.2,
    extra: (T, ac) => {
      const sp = ac ? 12 : 3.2, amp = ac ? .45 : .18;
      tents.forEach((g, k) => g.rotation.z = Math.sin(T * sp + k * 1.4) * amp);
    },
  };
}

function buildK(a) { // K koala 考拉
  const C = 0x95a5b5, W = 0xf8f9fb, D = 0x333642;
  seg(a, C, -.46, .2, -.46, 1.8);
  seg(a, C, -.42, .96, .5, 1.8);
  seg(a, C, -.18, 1.18, .52, .2);
  // 考拉大圆耳朵（挂在左竖顶侧，超萌且不遮挡右边两斜杠）
  const ears = [[-.78, 1.84], [-.14, 1.94]].map(([ex, ey2]) => {
    const g = grp(a, ex, ey2, -.02);
    part(g, SPH, C, [.22, .22, .1], 0, 0, { t: .02, shadow: false });
    part(g, SPH, W, [.13, .13, .06], [0, 0, .06], 0, flat);
    return g;
  });
  const { ey } = addFace(a, -.46, 1.66, .22, { ex: .12, er: .052, nose: [D, .072, .095, .05, -.045], smY: -.15, smS: .65, bk: .65 });
  return {
    eyes: ey, pd: 4.2,
    extra: (T, ac) => {
      ears.forEach((e, k) => e.rotation.z = Math.sin(T * (ac ? 18 : 2.6) + k * PI) * (ac ? .28 : .06));
    },
  };
}

function buildL(a) { // L lion 狮子
  const C = 0xf7a831, D = 0xd45b20, L = 0xffe4a8;
  seg(a, C, -.44, .2, -.44, 1.8);
  seg(a, C, -.44, .2, .56, .2);
  // 狮子大鬃毛圈（围在 L 顶端，L 轮廓超级清晰）
  const mane = grp(a, -.44, 1.78, -.06);
  for (let k = 0; k < 8; k++) {
    const b = k / 8 * TAU;
    part(mane, SPH, D, [.15, .15, .12], [Math.cos(b) * .32, Math.sin(b) * .32, 0], 0, { t: .018, shadow: false });
  }
  part(a, SPH, C, [.26, .25, .22], [-.44, 1.78, .02], 0, { t: .022, shadow: false });
  part(a, SPH, L, [.12, .08, .05], [-.44, 1.71, .23], 0, flat);
  const { ey } = addFace(a, -.44, 1.78, .24, { ex: .11, er: .054, nose: [0x6b361a, .048, .036, .035, -.04], smY: -.09, smS: .7, bk: .65 });
  // 狮子尾
  const tail = grp(a, .74, .26, 0);
  part(tail, CYL, C, [.04, .34, .04], [.14, .14, 0], [0, 0, -.8], { t: .014, shadow: false });
  part(tail, SPH, D, [.095, .095, .095], [.28, .28, 0], 0, { t: .015, shadow: false });
  return {
    eyes: ey, tail, pd: 4.3,
    extra: (T, ac) => {
      mane.rotation.z = ac ? Math.sin(T * 18) * .3 : Math.sin(T * 1.8) * .05;
      tail.rotation.z = Math.sin(T * (ac ? 14 : 3)) * (ac ? .45 : .14);
    },
  };
}

function buildM(a) { // M monkey 小猴
  const C = 0xa86538, F = 0xf8d5a8;
  seg(a, C, -.66, .2, -.66, 1.8);
  seg(a, C, -.66, 1.8, 0, .82);
  seg(a, C, .66, 1.8, 0, .82);
  seg(a, C, .66, .2, .66, 1.8);
  // 大圆猴耳朵
  const ears = [-1, 1].map(s => {
    const g = grp(a, s * .92, 1.56, 0);
    part(g, SPH, C, [.18, .18, .08], 0, 0, { t: .018, shadow: false });
    part(g, SPH, F, [.11, .11, .05], [0, 0, .05], 0, flat);
    return g;
  });
  part(a, SPH, F, [.22, .18, .05], [0, .92, .205], 0, flat);
  const { ey } = addFace(a, 0, .96, .225, { ex: .12, er: .056, smY: -.08, smS: .75, bk: .7 });
  // 卷尾巴
  const tail = grp(a, .84, .58, -.04);
  part(tail, TOR(.22, .055, PI * 1.4), C, [1, 1, 1], [.2, .06, 0], [0, 0, -PI * .4], { t: .018, shadow: false });
  return {
    eyes: ey, tail, pd: 4.4,
    extra: (T, ac) => {
      tail.rotation.z = Math.sin(T * (ac ? 16 : 3.4)) * (ac ? .5 : .18);
      ears.forEach((e, k) => e.rotation.y = Math.sin(T * (ac ? 14 : 2.5) + k * PI) * (ac ? .35 : .08));
    },
  };
}

function buildN(a) { // N narwhal 独角鲸
  const C = 0x56b9e6, H = 0xffe46b, W = 0xe8f9ff;
  seg(a, C, -.54, .2, -.54, 1.8);
  seg(a, C, -.54, 1.8, .54, .2); // 左上→右下，标准大写 N！
  seg(a, C, .54, .2, .54, 1.8);
  // 标志性独角鲸螺旋长牙角
  const horn = grp(a, -.54, 1.98, 0);
  part(horn, CONE, H, [.095, .72, .095], [-.06, .34, 0], [0, 0, .18], { t: .018, shadow: false });
  for (const hy of [.2, .38, .54]) part(horn, TOR(.07 - hy * .06, .016), W, [1, 1, 1], [-.06 - hy * .12, hy, 0], [PI / 2, .18, 0], flat);
  // 两侧小鲸鳍
  const fins = [-1, 1].map(s => part(a, SPH, C, [.2, .08, .08], [s * .78, .75, 0], [0, 0, -s * .5], { t: .018, shadow: false }));
  const { ey } = addFace(a, 0, 1.0, .218, { ex: .15, er: .062, white: true, smY: -.08, smS: .8 });
  return {
    eyes: ey, pd: 4.4,
    extra: (T, ac) => {
      horn.rotation.z = Math.sin(T * (ac ? 18 : 2.5)) * (ac ? .24 : .05);
      fins.forEach((f, k) => f.rotation.z = (k ? -.5 : .5) + Math.sin(T * (ac ? 16 : 3)) * (ac ? .4 : .1));
    },
  };
}

function buildO(a) { // O owl 猫头鹰
  const C = 0x9966cc, Y = 0xffd23f, O = 0xff942e, L = 0xe8d8ff;
  part(a, TOR(.74, .22), C, [.94, 1.06, 1], [0, 1.0, 0], 0, { t: .035 });
  // 耳羽
  for (const s of [-1, 1]) {
    part(a, CONE, C, [.14, .28, .09], [s * .44, 1.98, 0], [0, 0, -s * .45], { t: .018, shadow: false });
    // 眼圈底盘
    part(a, SPH, Y, [.135, .135, .04], [s * .17, 1.78, .21], 0, flat);
    // 小脚爪
    part(a, SPH, O, [.11, .06, .12], [s * .26, .06, .06], 0, { t: .015, shadow: false });
  }
  // 翅膀
  const wings = [-1, 1].map(s => {
    const g = grp(a, s * .88, 1.18, 0);
    part(g, SPH, L, [.12, .38, .18], [s * .06, -.16, 0], [0, 0, s * .2], { t: .018, shadow: false });
    return g;
  });
  const { ey } = addFace(a, 0, 1.75, .23, { ex: .17, er: .064, white: true, beak: O, bk: .75 });
  return {
    eyes: ey, pd: 4.3,
    extra: (T, ac) => {
      const f = ac ? .4 + Math.sin(T * 24) * .65 : .15 + Math.sin(T * 2.2) * .06;
      wings.forEach((w, k) => w.rotation.z = (k ? 1 : -1) * f);
    },
  };
}

function buildP(a) { // P panda 熊猫
  const W = 0xfdfcf7, K = 0x2a2b34;
  seg(a, W, -.44, .2, -.44, 1.8);
  seg(a, W, -.44, 1.8, .06, 1.8);
  arc(a, W, .06, 1.39, .41, -PI / 2, PI / 2);
  seg(a, W, -.44, .98, .06, .98);
  // 黑熊猫耳 + 小黑脚
  const ears = [[-.48, 2.06], [.12, 2.04]].map(([ex, ey2]) => part(a, SPH, K, [.16, .16, .1], [ex, ey2, 0], 0, { t: .018, shadow: false }));
  part(a, SPH, K, [.21, .12, .22], [-.44, .12, .02], 0, flat);
  // 经典黑眼圈
  for (const s of [-1, 1]) part(a, SPH, K, [.105, .13, .035], [-.18 + s * .15, 1.81, .212], [0, 0, s * .4], flat);
  const { ey } = addFace(a, -.18, 1.79, .23, { ex: .15, er: .052, white: true, nose: [K, .052, .038, .035, -.05], smY: -.11, smS: .72 });
  return {
    eyes: ey, pd: 4.2,
    extra: (T, ac) => {
      // 耳朵本身缩放是 [.16,.16,.1]，只能在这个基础上乘，不能 setScalar(1) 否则变成大黑球
      ears.forEach((e, k) => e.scale.set(.16, .16, .1).multiplyScalar(1 + (ac ? Math.sin(T * 18 + k * PI) * .12 : 0)));
    },
  };
}

function buildQ(a) { // Q quail 鹌鹑
  const C = 0x56b8a8, Y = 0xffcb45, D = 0x2f6c66;
  part(a, TOR(.73, .21), C, [.94, 1.04, 1], [0, 1.02, 0], 0, { t: .035 });
  seg(a, C, .22, .48, .78, .16, .17); // 清晰 Q 右下斜尾
  // 头顶标志性卷羽毛
  const plume = grp(a, 0, 1.98, .04);
  part(plume, CYL, D, [.026, .28, .026], [0, .14, .04], [.45, 0, 0], flat);
  part(plume, SPH, Y, [.09, .12, .08], [0, .28, .15], [.4, 0, 0], { t: .015, shadow: false });
  const wings = [-1, 1].map(s => {
    const g = grp(a, s * .86, 1.12, 0);
    part(g, SPH, D, [.1, .3, .14], [s * .05, -.12, 0], [0, 0, s * .2], { t: .016, shadow: false });
    return g;
  });
  const { ey } = addFace(a, 0, 1.77, .218, { ex: .15, er: .062, white: true, beak: Y });
  return {
    eyes: ey, pd: 4.3,
    extra: (T, ac) => {
      plume.rotation.x = Math.sin(T * (ac ? 22 : 3.5)) * (ac ? .45 : .14);
      wings.forEach((w, k) => w.rotation.z = (k ? 1 : -1) * (ac ? .35 + Math.sin(T * 24) * .5 : .1));
    },
  };
}

function buildR(a) { // R rabbit 小兔
  const C = 0xffa8c8, Pk = 0xffdce9, W = 0xffffff;
  seg(a, C, -.46, .2, -.46, 1.8);
  seg(a, C, -.46, 1.8, .04, 1.8);
  arc(a, C, .04, 1.4, .4, -PI / 2, PI / 2);
  seg(a, C, -.46, 1.0, .04, 1.0);
  seg(a, C, -.04, 1.0, .52, .2);
  // 一对长长的小兔耳朵
  const ears = [[-.36, 1.98, .14], [-.02, 1.98, -.14]].map(([ex, ey2, rz]) => {
    const g = grp(a, ex, ey2, 0);
    g.rotation.z = rz;
    part(g, SPH, C, [.11, .38, .075], [0, .3, 0], 0, { t: .018, shadow: false });
    part(g, SPH, Pk, [.06, .27, .04], [0, .3, .05], 0, flat);
    return g;
  });
  part(a, SPH, W, [.15, .15, .15], [-.66, .34, -.06], 0, { t: .018, shadow: false }); // 小绒球尾
  const { ey } = addFace(a, -.2, 1.80, .218, { ex: .14, er: .058, nose: [0xff6b96, .048, .036, .03, -.04], smY: -.1, smS: .74 });
  part(a, BOX, W, [.065, .055, .02], [-.2, 1.68, .225], 0, flat); // 小兔牙
  return {
    eyes: ey, pd: 4.5,
    extra: (T, ac) => {
      ears.forEach((e, k) => e.rotation.x = Math.sin(T * (ac ? 18 : 2.4) + k * PI) * (ac ? .4 : .08));
    },
  };
}

function buildS(a) { // S snake 小蛇
  const C = 0x76d654, Y = 0xffe359, Rd = 0xff4769;
  // 标准大写 S：上半弧左凸（0.12π→1.5π），下半弧右凸（1.12π→2.5π），在 (0, 1.0) 完美衔接
  arc(a, C, 0, 1.4, .4, .12 * PI, 1.5 * PI, .2, 0, true, false);
  arc(a, C, 0, .6, .4, 1.12 * PI, 2.5 * PI, .2, 0, true, false);
  // 蛇身小斑点
  for (const [sx, sy] of [[-.38, 1.42], [-.06, 1.0], [.38, .6], [0, .22]]) {
    part(a, SPH, Y, [.09, .09, .03], [sx, sy, .202], 0, flat);
  }
  // 蛇尾尖
  part(a, CONE, C, [.14, .26, .14], [-.48, .4, 0], [0, 0, 1.3], { t: .018, shadow: false });
  // 蛇头在右上弧顶偏右，吐出小红信子
  const { ey } = addFace(a, .02, 1.78, .218, { ex: .14, er: .062, white: true, smY: -.08, smS: .78 });
  const tongue = grp(a, .48, 1.56, .14);
  part(tongue, BOX, Rd, [.24, .035, .025], [.12, 0, 0], 0, flat);
  for (const s of [-1, 1]) part(tongue, BOX, Rd, [.1, .026, .022], [.25, s * .035, 0], [0, 0, s * .55], flat);
  return {
    eyes: ey, pd: 4.2,
    extra: (T, ac) => {
      const s = ac ? .8 + Math.abs(Math.sin(T * 18)) * .7 : .5 + Math.max(0, Math.sin(T * 2.4)) * .6;
      tongue.scale.set(s, 1, 1);
    },
  };
}

function buildT(a) { // T tiger 老虎
  const C = 0xff8a2b, K = 0x362720, W = 0xfff3d8;
  seg(a, C, -.64, 1.8, .64, 1.8);
  seg(a, C, 0, .2, 0, 1.8);
  // 圆虎耳
  for (const s of [-1, 1]) {
    part(a, SPH, C, [.15, .15, .09], [s * .36, 2.04, 0], 0, { t: .018, shadow: false });
    part(a, SPH, W, [.08, .08, .05], [s * .36, 2.04, .06], 0, flat);
  }
  // 虎纹
  for (const tx of [-.52, -.36, .36, .52]) part(a, BOX, K, [.065, .26, .03], [tx, 1.82, .198], 0, flat);
  for (const ty of [1.28, .92, .56]) part(a, BOX, K, [.26, .065, .03], [0, ty, .198], 0, flat);
  const { ey } = addFace(a, 0, 1.80, .218, { ex: .15, er: .062, nose: [0xff6b82, .05, .036, .035, -.04], smY: -.09, smS: .8 });
  const tail = grp(a, .2, .36, -.04);
  part(tail, TOR(.24, .055, PI * 1.1), C, [1, 1, 1], [.22, .14, 0], [0, 0, -PI * .45], { t: .018, shadow: false });
  return {
    eyes: ey, tail, pd: 4.3,
    extra: (T, ac) => {
      tail.rotation.z = Math.sin(T * (ac ? 16 : 3.2)) * (ac ? .5 : .15);
    },
  };
}

function buildU(a) { // U unicorn 独角兽
  const C = 0xffb3ec, H = 0xffd645;
  seg(a, C, -.52, .72, -.52, 1.8);
  seg(a, C, .52, .72, .52, 1.8);
  arc(a, C, 0, .72, .52, PI, TAU);
  // 彩色独角（从底部笑脸额头向上伸入 U 怀抱中央，清晰可爱）
  const horn = grp(a, 0, .44, .06);
  part(horn, CONE, H, [.095, .54, .095], [0, .27, 0], 0, { t: .018, shadow: false });
  part(horn, TOR(.07, .016), 0xff70b8, [1, 1, 1], [0, .18, 0], [PI / 2, 0, 0], flat);
  part(horn, TOR(.05, .015), 0x62d4ff, [1, 1, 1], [0, .34, 0], [PI / 2, 0, 0], flat);
  // 左侧彩虹鬃毛
  [[0xff70b8, 1.66], [0xffe055, 1.38], [0x62d4ff, 1.1]].forEach(([col, my]) => {
    part(a, SPH, col, [.13, .15, .11], [-.74, my, 0], 0, { t: .015, shadow: false });
  });
  for (const s of [-1, 1]) part(a, CONE, C, [.1, .22, .08], [s * .52, 2.08, 0], [0, 0, -s * .16], { t: .016, shadow: false });
  const { ey } = addFace(a, 0, .24, .218, { ex: .15, er: .062, white: true, smY: -.08, smS: .8 });
  return {
    eyes: ey, pd: 4.3,
    extra: (T, ac) => {
      horn.rotation.z = Math.sin(T * (ac ? 18 : 2.6)) * (ac ? .24 : .06);
    },
  };
}

function buildV(a) { // V vole 小田鼠
  const C = 0xdba06b, Pk = 0xffb3c8;
  seg(a, C, -.6, 1.8, 0, .2);
  seg(a, C, .6, 1.8, 0, .2);
  // 圆圆小田鼠耳朵（顶在 V 的两翼顶端）
  const ears = [-1, 1].map(s => {
    const g = grp(a, s * .64, 2.0, 0);
    part(g, SPH, C, [.19, .19, .09], 0, 0, { t: .018, shadow: false });
    part(g, SPH, Pk, [.11, .11, .05], [0, 0, .06], 0, flat);
    return g;
  });
  const { ey } = addFace(a, 0, .42, .218, { ex: .12, er: .056, nose: [Pk, .048, .036, .03, -.04], smY: -.09, smS: .72, bk: .65 });
  // 细尾巴
  const tail = grp(a, .18, .22, -.05);
  part(tail, TOR(.22, .036, PI * 1.15), Pk, [1, 1, 1], [.2, .08, 0], [0, 0, -PI * .4], flat);
  return {
    eyes: ey, tail, pd: 4.3,
    extra: (T, ac) => {
      ears.forEach((e, k) => e.rotation.z = Math.sin(T * (ac ? 22 : 3.2) + k * PI) * (ac ? .3 : .07));
      tail.rotation.z = Math.sin(T * (ac ? 20 : 4)) * (ac ? .45 : .14);
    },
  };
}

function buildW(a) { // W whale 鲸鱼
  const C = 0x3b8ff0, L = 0x9de6ff;
  seg(a, C, -.74, 1.8, -.38, .2);
  seg(a, C, -.38, .2, 0, 1.18);
  seg(a, C, 0, 1.18, .38, .2);
  seg(a, C, .38, .2, .74, 1.8);
  // 鲸鱼喷水孔 + 两股对称小水花弧
  const spout = grp(a, 0, 1.4, 0);
  for (const s of [-1, 1]) {
    part(spout, TOR(.18, .048, PI * .75), L, [1, 1, 1], [s * .18, .18, 0], [0, 0, s > 0 ? PI * .25 : 0], flat);
  }
  part(spout, CYL, L, [.048, .22, .048], [0, .1, 0], 0, flat);
  // 尾鳍（在右上端）
  const tail = grp(a, .78, 1.98, 0);
  for (const s of [-1, 1]) part(tail, SPH, C, [.2, .08, .08], [s * .16, .08, 0], [0, 0, s * .42], { t: .016, shadow: false });
  const { ey } = addFace(a, 0, 1.12, .218, { ex: .15, er: .062, white: true, smY: -.08, smS: .82 });
  return {
    eyes: ey, tail, pd: 4.4,
    extra: (T, ac, u) => {
      const sp = ac ? 1 + Math.sin(u * PI) * 1.1 : .85 + Math.sin(T * 3.5) * .15;
      spout.scale.set(1, sp, 1);
      tail.rotation.z = Math.sin(T * (ac ? 16 : 3)) * (ac ? .4 : .12);
    },
  };
}

function buildX(a) { // X x-ray fish 透明鱼
  const B = 0xffffff;
  seg(a, 0x6ce8e0, -.56, 1.8, .56, .2, .2, 0, { mat: XRAY_MAT });
  seg(a, 0x6ce8e0, .56, 1.8, -.56, .2, .2, 0, { mat: XRAY_MAT });
  // 内部清晰可见的雪白鱼骨花纹（flat）
  const bones = grp(a, 0, 1.0, 0);
  for (const rz of [.68, -.68]) {
    part(bones, CYL, B, [.032, 1.45, .032], 0, [0, 0, rz], flat);
    for (const d of [-.42, .42]) {
      const bx = -Math.sin(rz) * d, by = Math.cos(rz) * d;
      part(bones, CYL, B, [.024, .22, .024], [bx, by, 0], [0, 0, rz + PI / 2], flat);
    }
  }
  // 小鳍
  const fins = [-1, 1].map(s => part(a, CONE, 0x9ef7f0, [.12, .24, .05], [s * .68, 1.0, 0], [0, 0, -s * PI / 2], flat));
  const { ey } = addFace(a, 0, 1.0, .22, { ex: .14, er: .062, white: true, smY: -.08, smS: .8 });
  return {
    eyes: ey, pd: 4.2,
    extra: (T, ac) => {
      fins.forEach((f, k) => f.rotation.y = Math.sin(T * (ac ? 22 : 5) + k * PI) * (ac ? .65 : .2));
      bones.scale.setScalar(1 + (ac ? Math.sin(T * 18) * .08 : 0));
    },
  };
}

function buildY(a) { // Y yak 牦牛
  const C = 0x7c5446, D = 0x54352c, H = 0xfff0c4, Mz = 0xd9b394;
  seg(a, C, -.54, 1.8, 0, 1.04);
  seg(a, C, .54, 1.8, 0, 1.04);
  seg(a, C, 0, .2, 0, 1.04);
  // 一对对称大弯角（从 Y 两臂顶端向外上再内弯）
  const horns = [-1, 1].map(s => {
    const g = grp(a, s * .54, 1.94, 0);
    part(g, TOR(.24, .062, PI * .72), H, [1, 1, 1], [-s * .18, .14, 0], [0, 0, s > 0 ? -PI * .22 : PI * .5], { t: .016, shadow: false });
    return g;
  });
  // 蓬松长毛下摆
  for (const mx of [-.24, -.08, .08, .24]) {
    part(a, SPH, D, [.11, .16, .12], [mx, .34, .06], 0, { t: .014, shadow: false });
  }
  part(a, SPH, Mz, [.18, .11, .05], [0, .96, .205], 0, flat);
  const { ey } = addFace(a, 0, 1.06, .22, { ex: .15, er: .06, white: true, smY: -.1, smS: .78 });
  return {
    eyes: ey, pd: 4.4,
    extra: (T, ac) => {
      horns.forEach((h, k) => h.rotation.z = Math.sin(T * (ac ? 14 : 2.2) + k * PI) * (ac ? .18 : .04));
    },
  };
}

function buildZ(a) { // Z zebra 斑马
  const W = 0xfdfcf7, K = 0x2a2d38;
  seg(a, W, -.54, 1.8, .54, 1.8);
  seg(a, W, .54, 1.8, -.54, .2); // 右上→左下，标准大写 Z！
  seg(a, W, -.54, .2, .54, .2);
  // 黑白条纹（flat 贴正面）
  for (const [sx, sy, rz] of [[-.32, 1.8, 0], [.32, 1.8, 0], [.22, 1.32, .6], [0, 1.0, .6], [-.22, .68, .6], [0, .2, 0], [.32, .2, 0]]) {
    part(a, BOX, K, [.075, .26, .03], [sx, sy, .198], [0, 0, rz], flat);
  }
  // 小尖耳 + 顶鬃毛
  for (const s of [-1, 1]) part(a, CONE, K, [.11, .24, .08], [s * .38, 2.06, 0], [0, 0, -s * .2], { t: .016, shadow: false });
  for (const mx of [-.16, 0, .16]) part(a, SPH, K, [.08, .11, .08], [mx, 2.04, -.02], 0, flat);
  const tail = grp(a, .7, .26, -.04);
  part(tail, CYL, W, [.04, .3, .04], [.12, .12, 0], [0, 0, -.75], { t: .014, shadow: false });
  part(tail, SPH, K, [.085, .085, .085], [.24, .24, 0], 0, flat);
  const { ey } = addFace(a, 0, 1.80, .218, { ex: .15, er: .06, smY: -.08, smS: .78 });
  return {
    eyes: ey, tail, pd: 4.3,
    extra: (T, ac) => {
      tail.rotation.z = Math.sin(T * (ac ? 18 : 3.2)) * (ac ? .5 : .15);
    },
  };
}

/* ---------- 26 个字母元数据表（严格 A~Z 顺序，各色不同） ---------- */
const LETTER_DEFS = [
  { letter: 'A', en: 'ant',        zh: '小蚂蚁', c: '#ff5a68', hex: 0xff5a68, b: buildA, snd: 'giggle',  move: 'jump',  fx: 'star' },
  { letter: 'B', en: 'bear',       zh: '小熊',   c: '#c9854a', hex: 0xc9854a, b: buildB, snd: 'boing',   move: 'dance', fx: 'heart' },
  { letter: 'C', en: 'cat',        zh: '小猫',   c: '#ff9a3d', hex: 0xff9a3d, b: buildC, snd: 'meow',    move: 'jump',  fx: 'heart' },
  { letter: 'D', en: 'dog',        zh: '小狗',   c: '#e8b468', hex: 0xe8b468, b: buildD, snd: 'woof',    move: 'dance', fx: 'heart' },
  { letter: 'E', en: 'elephant',   zh: '大象',   c: '#7cb5e8', hex: 0x7cb5e8, b: buildE, snd: 'trumpet', move: 'jump',  fx: 'drop' },
  { letter: 'F', en: 'fish',       zh: '小鱼',   c: '#ff774c', hex: 0xff774c, b: buildF, snd: 'bubble',  move: 'spin',  fx: 'bubble' },
  { letter: 'G', en: 'giraffe',    zh: '长颈鹿', c: '#f5c227', hex: 0xffd23f, b: buildG, snd: 'giggle',  move: 'jump',  fx: 'star' },
  { letter: 'H', en: 'horse',      zh: '小马',   c: '#b86f3e', hex: 0xb86f3e, b: buildH, snd: 'neigh',   move: 'jump',  fx: 'note' },
  { letter: 'I', en: 'iguana',     zh: '小蜥蜴', c: '#55c95a', hex: 0x55c95a, b: buildI, snd: 'boing',   move: 'shake', fx: 'spark' },
  { letter: 'J', en: 'jellyfish',  zh: '水母',   c: '#cf78ff', hex: 0xcf78ff, b: buildJ, snd: 'bubble',  move: 'dance', fx: 'bubble' },
  { letter: 'K', en: 'koala',      zh: '考拉',   c: '#95a5b5', hex: 0x95a5b5, b: buildK, snd: 'giggle',  move: 'dance', fx: 'heart' },
  { letter: 'L', en: 'lion',       zh: '狮子',   c: '#f7a831', hex: 0xf7a831, b: buildL, snd: 'roar',    move: 'jump',  fx: 'star' },
  { letter: 'M', en: 'monkey',     zh: '小猴',   c: '#a86538', hex: 0xa86538, b: buildM, snd: 'monkey',  move: 'spin',  fx: 'note' },
  { letter: 'N', en: 'narwhal',    zh: '独角鲸', c: '#56b9e6', hex: 0x56b9e6, b: buildN, snd: 'dolphin', move: 'spin',  fx: 'spark' },
  { letter: 'O', en: 'owl',        zh: '猫头鹰', c: '#9966cc', hex: 0x9966cc, b: buildO, snd: 'hoot',    move: 'jump',  fx: 'note' },
  { letter: 'P', en: 'panda',      zh: '熊猫',   c: '#464a59', hex: 0x464a59, b: buildP, snd: 'giggle',  move: 'dance', fx: 'heart' },
  { letter: 'Q', en: 'quail',      zh: '鹌鹑',   c: '#56b8a8', hex: 0x56b8a8, b: buildQ, snd: 'chirp',   move: 'jump',  fx: 'note' },
  { letter: 'R', en: 'rabbit',     zh: '小兔',   c: '#ff8fb8', hex: 0xffa8c8, b: buildR, snd: 'squeak',  move: 'jump',  fx: 'heart' },
  { letter: 'S', en: 'snake',      zh: '小蛇',   c: '#76d654', hex: 0x76d654, b: buildS, snd: 'whistle', move: 'dance', fx: 'spark' },
  { letter: 'T', en: 'tiger',      zh: '老虎',   c: '#ff8a2b', hex: 0xff8a2b, b: buildT, snd: 'roar',    move: 'jump',  fx: 'star' },
  { letter: 'U', en: 'unicorn',    zh: '独角兽', c: '#f27ee0', hex: 0xffb3ec, b: buildU, snd: 'chime',   move: 'spin',  fx: 'star' },
  { letter: 'V', en: 'vole',       zh: '小田鼠', c: '#dba06b', hex: 0xdba06b, b: buildV, snd: 'squeak',  move: 'jump',  fx: 'spark' },
  { letter: 'W', en: 'whale',      zh: '鲸鱼',   c: '#3b8ff0', hex: 0x3b8ff0, b: buildW, snd: 'whale',   move: 'dance', fx: 'drop' },
  { letter: 'X', en: 'x-ray fish', zh: '透明鱼', c: '#48cfc6', hex: 0x6ce8e0, b: buildX, snd: 'bubble',  move: 'spin',  fx: 'bubble' },
  { letter: 'Y', en: 'yak',        zh: '牦牛',   c: '#7c5446', hex: 0x7c5446, b: buildY, snd: 'moo',     move: 'jump',  fx: 'star' },
  { letter: 'Z', en: 'zebra',      zh: '斑马',   c: '#5b6678', hex: 0x5b6678, b: buildZ, snd: 'neigh',   move: 'spin',  fx: 'note' },
];

export default function createAbc(ctx) {
  const scene = new THREE.Scene();
  const fx = new Particles(scene);
  const picks = [];
  const actors = [];
  const rnd = seeded(97);
  const rr = (a, b) => a + rnd() * (b - a);
  let night = false;

  /* ---------- 天空 / 雾 / 灯光 ---------- */
  const DAY_SKY = skyTexture([[0, '#47beff'], [.55, '#a1e5ff'], [1, '#fff7e0']]);
  const NIGHT_SKY = skyTexture([[0, '#0a1240'], [.58, '#1f3478'], [1, '#3f569b']]);
  scene.background = DAY_SKY;
  scene.fog = new THREE.Fog(0xd4f4ff, 58, 136);
  const L = addLights(scene, { sky: 0xffffff, ground: 0xb0e394, hemi: 1.6, sun: 2.35, sunColor: 0xfff3d8, sunPos: [18, 32, 16], size: 32 });

  /* ---------- 帧调度器 & 染色粒子池 ---------- */
  const timers = [];
  const later = (t, fn) => timers.push({ t, fn });
  const tinted = [], _idx = [];
  function tintBurst(p, kind, n, sp, col) {
    _idx.length = 0;
    for (let k = 0; k < fx.s.length && _idx.length < n; k++) if (!fx.s[k].visible) _idx.push(k);
    fx.burst(p, kind, n, sp);
    for (const k of _idx) {
      const s = fx.s[k];
      s.material.color.set(col);
      tinted.push(s, s.userData);
    }
  }
  const FW_COLS = [0xff5d8f, 0xffd23f, 0x4fc3f7, 0x7be08a, 0xc084ff, 0xff9642];
  function launchFirework(origin) {
    sfx.bang();
    const ox = origin.x, oy = origin.y, oz = origin.z;
    tintBurst(origin, 'star', 12, 2.0, FW_COLS[(Math.random() * FW_COLS.length) | 0]);
    tintBurst(origin, 'spark', 12, 2.2, FW_COLS[(Math.random() * FW_COLS.length) | 0]);
    const p2 = new V3(ox + rr(-2.2, 2.2), oy + rr(1.0, 2.4), oz + rr(-2.2, 2.2));
    later(.24, () => {
      sfx.bang();
      tintBurst(p2, 'star', 10, 1.9, FW_COLS[(Math.random() * FW_COLS.length) | 0]);
      tintBurst(p2, 'spark', 10, 2.1, FW_COLS[(Math.random() * FW_COLS.length) | 0]);
    });
  }

  /* ============================================================================
   *  布局方向推导（严格保证从圈内看 A→Z 从左到右排、且字母正面朝圆心不镜像）：
   *  - 主控在空闲和手指往左拖时，theta 都会增大（S.theta += ...）。
   *  - 令水平视线单位向量 F(theta) = (sin(theta), 0, -cos(theta))。
   *  - 在 Three.js 右手系中，屏幕右边方向 Right = F × UP = (cos(theta), 0, sin(theta))。
   *  - 求导 dF/d(theta) = (cos(theta), 0, sin(theta)) = +Right！
   *    所以 theta 增大时视线向屏幕右侧扫动，后面的字母（A→B→C…）从屏幕右边进来！
   *  - 第 i 个字母放在角度 ang = i / 26 * TAU 处：
   *      位置 P(i) = (R * sin(ang), 0, -R * cos(ang))
   *      指向圆心的正面方向 dir = (-sin(ang), 0, cos(ang)) = -F(ang)
   *      绕 Y 旋转 ry = -ang 使字母局部 +Z 对准 dir（指向圆心），
   *      此时字母局部 +X 恰好与从圆心看过去的屏幕右边同向，笔画绝对正向不镜像！
   * ============================================================================ */
  const posAt = (r, ang) => [Math.sin(ang) * r, -Math.cos(ang) * r];

  /* ---------- 圈内地面（严格无高于 0.05 的物体，保障镜头在圈内自由移动不穿模） ---------- */
  const ground = part(scene, CYL, 0x8fd66e, [88, 1, 88], [0, -.5, 0], 0, flat);
  ground.receiveShadow = true;
  ground.userData.kind = 'ground';
  picks.push(ground);

  const innerLawn = part(scene, CYL, 0xa8e37f, [7.6, .04, 7.6], [0, .01, 0], 0, flat);
  innerLawn.receiveShadow = true;
  innerLawn.userData.kind = 'ground';
  picks.push(innerLawn);

  // 彩色环形小路（内圈 r=9.8，高 0.025）
  const innerPath = part(scene, TOR(9.8, 1.35), 0xfff0cc, [1, 1, .02], [0, .015, 0], [PI / 2, 0, 0], flat);
  innerPath.receiveShadow = true;
  innerPath.userData.kind = 'ground';
  picks.push(innerPath);

  // 字母圈草垫环形底路（r=14，高 0.02）
  const outerPath = part(scene, TOR(R, 1.5), 0xffe4b8, [1, 1, .02], [0, .012, 0], [PI / 2, 0, 0], flat);
  outerPath.receiveShadow = true;
  outerPath.userData.kind = 'ground';
  picks.push(outerPath);

  /* ---------- 26 块圈内扁平字母地砖（r=9.8，总高 0.04 <= 0.05，正面朝圆心可点读字母） ---------- */
  const tiles = [];
  const PAD_COLS = [0xd6f5a3, 0xffe9b5, 0xcff0ff, 0xffd9e8, 0xe4d6ff, 0xccf7e4];
  const tileGeo = new THREE.BoxGeometry(1.36, .04, 1.36);

  LETTER_DEFS.forEach((d, i) => {
    const ang = i / N * TAU;
    const [tx, tz] = posAt(9.8, ang);
    const tex = makeLetterTex(d.letter, d.c, '#ffffff', '#ffffff');
    const topMat = new THREE.MeshBasicMaterial({ map: tex });
    const sideMat = M(d.hex);
    const tile = new THREE.Mesh(tileGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    tile.position.set(tx, .025, tz);
    // 让地砖上的字母从圆心往外看时是正立的（顶部远离圆心、底部朝向圆心）
    tile.rotation.y = -ang;
    tile.receiveShadow = true;
    tile.userData = { kind: 'tile', letter: d.letter, col: d.hex, pop: 0 };
    scene.add(tile);
    picks.push(tile);
    tiles.push(tile);
  });

  /* ---------- 26 个动物化大写字母主角 ---------- */
  LETTER_DEFS.forEach((d, i) => {
    const ang = i / N * TAU;
    const [px, pz] = posAt(R, ang);
    const dir = new V3(-Math.sin(ang), 0, Math.cos(ang)); // 指向圆心的单位向量
    const root = grp(scene, px, 0, pz);
    root.rotation.y = -ang; // 局部 +Z 朝向圆心
    root.userData = { kind: 'actor', i };
    picks.push(root);

    // 脚下彩色小圆台/草垫
    const pad = part(root, CYL, PAD_COLS[i % PAD_COLS.length], [1.18, PAD_H, 1.18], [0, PAD_H / 2, 0], 0, { t: .045, shadow: false });
    pad.receiveShadow = true;

    // 字母主体组
    const a = grp(root, 0, PAD_H, 0);
    const built = d.b(a);
    // 隐形大碰撞球，幼儿轻轻一点即可命中
    addHit(a, 1.05, 1.25, .85, 1.05);

    // 头像/粒子参考锚点（放在字母视觉正中央，确保 portraits() 完整清晰框住整个动物字母）
    const head = grp(a, 0, 1.06, 0);

    const an = {
      name: `${d.letter} ${d.zh}`,
      letter: d.letter,
      en: d.en,
      zh: d.zh,
      c: d.c,
      hex: d.hex,
      snd: d.snd,
      move: d.move,
      fxKind: d.fx,
      i, ang, dir, root, a, head,
      eyes: built.eyes,
      tail: built.tail,
      pd: built.pd || 4.25,
      ph: i * .73,
      sleep: false,
      earnT: 0,
      extra: (T, ac, u) => {
        // 平时轻轻左右微摇，错开相位
        if (!ac) a.rotation.z = Math.sin(T * 1.45 + an.ph) * .038;
        built.extra?.(T, ac, u);
      },
    };
    actors.push(an);
  });

  const headPos = an => { an.head.getWorldPosition(_hp); _hp.y += .85; return _hp; };

  /* ---------- 圈外背景装饰（全部在半径 > R+2 = 16，绝不进入圈内镜头区） ---------- */

  // 1. 6 处彩色字母积木堆（半径 18.5~20.5，点了会叠高/哗啦倒下再弹回）
  const blockStacks = [];
  const BLOCK_WORDS = ['ABC', 'FUN', 'ZOO', 'CAT', 'SUN', 'TOY'];
  const BLK_COLS = ['#ff6b8b', '#ffd23f', '#5cc8ff', '#7be08a', '#c084ff', '#ff9f45'];
  const blkGeo = new THREE.BoxGeometry(1.15, 1.15, 1.15);
  for (let k = 0; k < 6; k++) {
    const ang = (k + .35) / 6 * TAU;
    const rad = 18.8 + (k % 2) * 1.4;
    const [bx, bz] = posAt(rad, ang);
    const st = grp(scene, bx, 0, bz);
    st.rotation.y = -ang + (k % 2 ? .2 : -.2);
    const word = BLOCK_WORDS[k];
    const cubes = [];
    for (let j = 0; j < 3; j++) {
      const colStr = BLK_COLS[(k + j) % BLK_COLS.length];
      const tex = makeLetterTex(word[j], colStr, '#fff8e8', '#ffffff');
      const mat = new THREE.MeshToonMaterial({ map: tex });
      const cg = grp(st, j === 2 ? 0 : (j ? .64 : -.64), j === 2 ? 1.72 : .58, 0);
      const mesh = new THREE.Mesh(blkGeo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      cg.add(mesh);
      cg.userData = { hx: cg.position.x, hy: cg.position.y, hz: 0, dx: (j - 1) * 1.15, dz: (j % 2 ? .7 : -.6), rx: (j - 1) * 1.2, rz: (j % 2 ? .9 : -1.1) };
      cubes.push(cg);
    }
    addHit(st, 1.7, 1.8, 1.4, 1.1);
    st.userData = { kind: 'block', cubes, fallen: false, anim: 0, bounce: 0 };
    picks.push(st);
    blockStacks.push(st);
  }

  // 2. 绚丽大彩虹（放在圈外远景 r=36 处，白天可见，点一下闪烁冒音符星星）
  const rainbow = grp(scene, 0, -.5, -36);
  const RB_COLS = [0xff5d73, 0xff9f40, 0xffd93b, 0x6fd35c, 0x4fc3f7, 0xb080ff];
  const rbMats = RB_COLS.map((col, k) => {
    const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .82, fog: false });
    const mesh = new THREE.Mesh(TOR(18 - k * .72, .38, PI), m);
    rainbow.add(mesh);
    return m;
  });
  rainbow.userData = { kind: 'rainbow', pulse: 0 };
  // 给彩虹弧顶加两个大点击球，方便点中
  addHit(rainbow, 6, 4.5, 4, 15.5, 0);
  addHit(rainbow, 5, 5, 4, 11.5, 0);
  picks.push(rainbow);

  // 3. 圈外糖果树（14 棵，半径 21~29）
  const trees = [];
  const TREE_COLS = [0x58c44a, 0x72d65c, 0x4eb86e];
  for (let k = 0; k < 14; k++) {
    const ang = (k + .5) / 14 * TAU + (rnd() - .5) * .16;
    const rad = 21.5 + rnd() * 7.5;
    const [tx, tz] = posAt(rad, ang);
    const g = grp(scene, tx, 0, tz);
    g.scale.setScalar(.85 + rnd() * .45);
    g.userData = { kind: 'tree', shake: 0 };
    part(g, CYL, 0x9c6b3c, [.28, 2.0, .28], [0, 1.0, 0]);
    part(g, SPH, TREE_COLS[k % 3], [1.35, 1.15, 1.35], [0, 2.6, 0]);
    part(g, SPH, 0x7be066, [.92, .85, .92], [.46, 3.35, .18]);
    for (const [fx2, fy2, fz2] of [[.85, 2.45, .75], [-.75, 2.85, .7]]) {
      part(g, SPH, k % 2 ? 0xff5a68 : 0xffd23f, [.15, .15, .15], [fx2, fy2, fz2], 0, flat);
    }
    trees.push(g);
    picks.push(g);
  }

  // 4. 圈外可点花丛（12 丛，半径 17.5~22.5）
  const PET_COLS = [0xff6f91, 0xffd23f, 0x73d4ff, 0xc084ff, 0xff9f45];
  const flowerBeds = [];
  function buildFlower(par, col, s = 1) {
    part(par, CYL, 0x4caf50, [.04, .55, .04], [0, .28, 0], 0, flat);
    for (let j = 0; j < 5; j++) {
      const b = j / 5 * TAU;
      part(par, SPH, col, [.15, .07, .15], [Math.cos(b) * .17, .58, Math.sin(b) * .17], 0, flat);
    }
    part(par, SPH, 0xffd23f, [.1, .08, .1], [0, .61, 0], 0, flat);
    par.scale.setScalar(s);
  }
  for (let k = 0; k < 12; k++) {
    const ang = (k + .25) / 12 * TAU + (rnd() - .5) * .14;
    const rad = 17.6 + (k % 3) * 1.6;
    const [fx2, fz2] = posAt(rad, ang);
    const g = grp(scene, fx2, 0, fz2);
    buildFlower(g, PET_COLS[k % PET_COLS.length], 1.15 + rnd() * .35);
    addHit(g, .7, .8, .7, .45);
    g.userData = { kind: 'flower', wob: 0, bs: g.scale.x };
    flowerBeds.push(g);
    picks.push(g);
  }
  // 点草地弹出来的复用小花池（8 朵，只在点圈外草地或小范围绽放，高度<=0.25 绝不挡圈内镜头）
  const popFlowers = [...Array(8)].map((_, k) => {
    const g = grp(scene);
    g.visible = false;
    g.userData = { t: -1 };
    buildFlower(g, PET_COLS[k % PET_COLS.length], .42);
    return g;
  });
  let popFIdx = 0;

  // 5. 远处小山（10 座，半径 56~66）
  for (let k = 0; k < 10; k++) {
    const ang = k / 10 * TAU + rnd() * .25;
    const rad = 58 + rnd() * 8;
    const [hx, hz] = posAt(rad, ang);
    part(scene, SPH, k % 2 ? 0x7ac766 : 0x8cd472, [15 + rnd() * 5, 7 + rnd() * 5, 14], [hx, 0, hz], 0, flat);
  }

  // 6. 高处云朵（6 朵，半径 36~44，高 12~16，夜里点云放小烟花！）
  const clouds = [...Array(6)].map((_, k) => {
    const g = grp(scene);
    for (const [cx, cy, cz, cr] of [[0, 0, 0, 1.55], [1.35, -.2, 0, 1.1], [-1.35, -.25, 0, 1.12], [.45, .58, .18, 1.05]]) {
      part(g, SPH, 0xffffff, [cr, cr * .85, cr], [cx, cy, cz], 0, { shadow: false, t: .06 });
    }
    g.scale.setScalar(1.55);
    g.userData = { kind: 'cloud', a: k / 6 * TAU + .2, r: 37 + rnd() * 7, h: 12.5 + rnd() * 4, puff: 0 };
    picks.push(g);
    return g;
  });

  // 7. 圈外高处飞舞的蝴蝶（4 只）和小鸟（3 只）（半径 19~24，高度 4.5~7.5）
  const flyers = [];
  for (let k = 0; k < 4; k++) {
    const g = grp(scene);
    const col = [0xff8ac2, 0xffd23f, 0x73d4ff, 0xc084ff][k];
    part(g, CYL, 0x3b2b2b, [.04, .32, .04], 0, [PI / 2, 0, 0], flat);
    const wings = [-1, 1].map(s => {
      const w = grp(g);
      part(w, SPH, col, [.28, .03, .22], [s * .24, 0, .06], 0, flat);
      part(w, SPH, col, [.18, .03, .16], [s * .18, 0, -.16], 0, flat);
      return w;
    });
    addHit(g, .9, .9, .9);
    g.userData = { kind: 'butterfly', wings, a: k / 4 * TAU, r: 19.5 + (k % 2) * 2.5, h: 4.8 + (k % 2) * 1.4, sp: .22 + k * .03, boost: 0, ph: rnd() * 6 };
    picks.push(g);
    flyers.push(g);
  }
  for (let k = 0; k < 3; k++) {
    const g = grp(scene);
    const col = [0x5ec8ff, 0xffd23f, 0xff7aa8][k];
    part(g, SPH, col, [.24, .22, .32], 0, 0, { t: .02, shadow: false });
    part(g, CONE, 0xff9a2e, [.06, .14, .06], [0, -.02, .35], [PI / 2, 0, 0], flat);
    for (const s of [-1, 1]) part(g, SPH, 0x1d1d2b, [.032, .038, .02], [s * .11, .06, .24], 0, flat);
    const wings = [-1, 1].map(s => {
      const w = grp(g, s * .22, .04, 0);
      part(w, SPH, col, [.28, .04, .18], [s * .16, 0, 0], 0, flat);
      return w;
    });
    addHit(g, .95, .95, .95);
    g.userData = { kind: 'bird', wings, a: k / 3 * TAU + .6, r: 21.5 + k * 1.2, h: 6.4 + k * .6, sp: -.26 - k * .03, boost: 0, ph: rnd() * 6 };
    picks.push(g);
    flyers.push(g);
  }

  /* ---------- 夜晚元素：星空、月亮、26 字母周围柔和萤火光点 ---------- */
  const starsGeo = new THREE.BufferGeometry(), spArr = [];
  for (let k = 0; k < 220; k++) {
    const a = rnd() * TAU, e = .18 + rnd() * 1.2, sr = 86;
    spArr.push(Math.cos(e) * Math.sin(a) * sr, Math.sin(e) * sr, Math.cos(e) * Math.cos(a) * sr);
  }
  starsGeo.setAttribute('position', new THREE.Float32BufferAttribute(spArr, 3));
  const stars = new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xfff6c8, size: 1.15, fog: false }));
  stars.visible = false;
  scene.add(stars);

  const moon = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xfff4b8, fog: false }));
  moon.scale.setScalar(3.6);
  moon.position.set(-28, 32, -46);
  moon.visible = false;
  scene.add(moon);

  // 每个字母周围 1 颗柔和发光萤火虫（围绕字母轻飘，照亮夜色里的字母）
  const fireflies = actors.map((an, k) => {
    const col = k % 2 ? 0xe8ff8a : 0xffe494;
    const m = part(scene, SPH, col, [.085, .085, .085], 0, 0, { out: false, shadow: false, mat: GLOW(col) });
    m.visible = false;
    m.raycast = () => {};
    m.userData = { cx: an.root.position.x, cz: an.root.position.z, ph: k * .9, rad: 1.25 + (k % 3) * .25 };
    return m;
  });

  /* ---------- 返回场景接口对象 ---------- */
  return {
    id: 'abc',
    name: '字母乐园',
    music: 'abc',
    hello: '欢迎来到字母乐园！快点一点可爱的动物字母吧！',
    scene, fx, picks, actors,

    /**
     * 镜头控制：
     * - overview：站在圆心偏后（圈内安全区，r<=4.2），视线朝 F(theta)=(sin θ, 0, -cos θ)，看向半径 R 处。
     *   theta 增大时视线向右转，后面的字母（A→B→C…）从屏幕右边进来。
     * - focus：站在第 i 个字母正前方（圈内侧），竖屏距离 6.3、横屏 4.4，高度为字母中部 +0.4。
     */
    cam(mode, theta, i, por, pos, look) {
      if (mode === 'overview') {
        const fxv = Math.sin(theta), fzv = -Math.cos(theta);
        const backDist = por ? 4.2 : 3.0;
        const h = por ? 5.8 : 4.4;
        pos.set(-fxv * backDist, h, -fzv * backDist);
        look.set(fxv * R, 1.05, fzv * R);
      } else {
        const an = actors[i], p = an.root.position;
        const D = por ? 6.3 : 4.4;
        pos.copy(p).addScaledVector(an.dir, D);
        pos.y = 1.65; // 字母中部(≈1.25) + 0.4
        look.copy(p);
        look.y = 1.25;
      }
    },

    homeTheta(i) { return actors[i].ang; },

    onFocus(i) {
      const an = actors[i];
      // 先英文读一遍，再排队用中文读一遍（不打断）
      speak(`${an.letter}! ${an.letter} is for ${an.en}.`, { lang: 'en' });
      speak(`${an.letter}，${an.zh}！`, { queue: true });
      act(an, 'jump', .65, true);
      fx.burst(headPos(an), 'spark', 5, .6);
    },

    onHome() {},

    poke(i) {
      const an = actors[i];
      const dur = an.move === 'dance' ? 1.25 : 1.05;
      act(an, an.move, dur, true);
      sfx[an.snd]?.();
      speak(`${an.letter}, ${an.en}!`, { lang: 'en' });
      fx.burst(headPos(an), an.fxKind, 9, .85);
      if (an.fxKind !== 'star') fx.burst(headPos(an), 'star', 5, .7);
      // 在动作结束时触发 ctx.earn(i)（若上次尚未结算则直接刷新到本次结束）
      an.earnT = dur;
    },

    onTap({ o, p, kind }) {
      const d = o.userData;
      switch (kind) {
        case 'tile': {
          d.pop = 1;
          sfx.pop();
          speak(d.letter, { lang: 'en' });
          tintBurst(p, 'star', 8, .9, d.col);
          break;
        }
        case 'block': {
          d.fallen = !d.fallen;
          d.anim = 1;
          d.bounce = 1;
          (d.fallen ? sfx.thud : sfx.boing)();
          fx.burst(p, 'star', 10, 1.2);
          break;
        }
        case 'rainbow': {
          d.pulse = 1.4;
          sfx.chime();
          for (let k = 0; k < 6; k++) {
            const b = .2 + k / 5 * (PI - .4);
            _v.set(Math.cos(b) * 16, Math.sin(b) * 16, -36);
            tintBurst(_v, k % 2 ? 'star' : 'note', 4, 1.6, RB_COLS[k]);
          }
          break;
        }
        case 'flower': {
          d.wob = 1;
          sfx.giggle();
          fx.burst(p, 'heart', 6, .8);
          break;
        }
        case 'tree': {
          d.shake = 1;
          sfx.thud();
          fx.burst(p, 'star', 8, 1.1);
          break;
        }
        case 'cloud': {
          d.puff = 1;
          if (night) {
            launchFirework(p);
          } else {
            sfx.boing();
            fx.burst(p, 'puff', 7, 1.4);
            fx.burst(p, 'star', 6, 1.2);
          }
          break;
        }
        case 'bird': {
          d.boost = 2.2;
          sfx.chirp();
          fx.burst(o.position, 'note', 7, 1.0);
          break;
        }
        case 'butterfly': {
          d.boost = 2.2;
          sfx.whistle();
          fx.burst(o.position, 'spark', 8, 1.0);
          break;
        }
        case 'ground': {
          const f = popFlowers[popFIdx++ % popFlowers.length];
          f.position.set(p.x, .02, p.z);
          f.scale.setScalar(.01);
          f.visible = true;
          f.userData.t = 0;
          sfx.pop();
          fx.burst(p, 'star', 5, .6);
          break;
        }
        default: {
          sfx.pop();
          fx.burst(p, 'spark', 6, .7);
        }
      }
    },

    attract() {
      const an = actors[(Math.random() * N) | 0];
      if (act(an, 'jump', .9)) fx.burst(headPos(an), 'spark', 6, .6);
    },

    celebrate() {
      rainbow.userData.pulse = 3.5;
      actors.forEach((an, k) => {
        later(k * .06, () => {
          act(an, k % 2 ? 'jump' : 'dance', 1.2, true);
          tintBurst(headPos(an), k % 2 ? 'star' : 'heart', 5, 1.1, an.hex);
        });
      });
    },

    setNight(on) {
      night = on;
      scene.background = on ? NIGHT_SKY : DAY_SKY;
      scene.fog.color.set(on ? 0x1e2c5e : 0xd4f4ff);
      L.hemi.intensity = on ? .85 : 1.6;
      L.hemi.color.set(on ? 0x9bb2ff : 0xffffff);
      L.sun.intensity = on ? .75 : 2.35;
      L.sun.color.set(on ? 0xb4c6ff : 0xfff3d8);
      stars.visible = moon.visible = on;
      fireflies.forEach(f => f.visible = on);
      // 字母不睡觉，保持睁眼活力
      actors.forEach(an => { an.sleep = false; });
    },

    update(dt, T, st) {
      // 延迟事件队列
      for (let k = timers.length - 1; k >= 0; k--) {
        if ((timers[k].t -= dt) <= 0) {
          const fn = timers[k].fn;
          timers.splice(k, 1);
          fn();
        }
      }
      // 染色粒子回收还原白底
      for (let k = tinted.length - 2; k >= 0; k -= 2) {
        const s = tinted[k], ud = tinted[k + 1];
        if (!s.visible || s.userData !== ud) {
          s.material.color.setHex(0xffffff);
          tinted.splice(k, 2);
        }
      }

      // 26 个动物字母动画 + 目标动作结算 earn
      for (const an of actors) {
        an.sleep = false;
        stepActor(an, dt, T);
        if (an.earnT > 0) {
          an.earnT -= dt;
          if (an.earnT <= 0) {
            an.earnT = 0;
            ctx.earn(an.i);
          }
        }
      }

      // 字母地砖微弹动画（总高严格不超 0.05）
      for (const t of tiles) {
        const d = t.userData;
        if (d.pop > 0) {
          d.pop = Math.max(0, d.pop - dt * 2.6);
          const sc = 1 + Math.sin(d.pop * PI) * .16;
          t.scale.set(sc, 1, sc);
        }
      }

      // 彩色积木堆叠高/倒下动画
      for (const stg of blockStacks) {
        const d = stg.userData;
        if (d.anim > 0) {
          d.anim = Math.max(0, d.anim - dt * 2.2);
          const prog = ease(1 - d.anim);
          const k = d.fallen ? prog : 1 - prog;
          for (const c of d.cubes) {
            const cd = c.userData;
            c.position.set(
              cd.hx + cd.dx * k,
              cd.hy * (1 - k) + .58 * k + Math.sin(prog * PI) * .9,
              cd.hz + cd.dz * k,
            );
            c.rotation.set(cd.rx * k, 0, cd.rz * k);
          }
        }
      }

      // 彩虹脉动
      {
        const rd = rainbow.userData;
        if (rd.pulse > 0) rd.pulse = Math.max(0, rd.pulse - dt);
        const op = (night ? .52 : .82) + (rd.pulse > 0 ? Math.sin(T * 16) * .16 : 0);
        rbMats.forEach(m => m.opacity = clamp01(op));
        const rs = 1 + (rd.pulse > 0 ? Math.sin(T * 10) * .025 : 0);
        rainbow.scale.setScalar(rs);
      }

      // 树摇晃
      for (const t of trees) {
        const d = t.userData;
        if (d.shake > 0) {
          d.shake = Math.max(0, d.shake - dt * 1.6);
          t.rotation.z = Math.sin(T * 30) * .065 * d.shake;
        }
      }

      // 花丛弹跳
      for (const f of flowerBeds) {
        const d = f.userData;
        if (d.wob > 0) {
          d.wob = Math.max(0, d.wob - dt * 1.8);
          const sy = 1 + Math.sin(d.wob * PI * 3) * .22 * d.wob;
          f.scale.set(d.bs / Math.sqrt(sy), d.bs * sy, d.bs / Math.sqrt(sy));
          f.rotation.y += dt * 4 * d.wob;
        }
      }

      // 点草地冒出的小花（最大缩放 0.42，高约 0.25，安全不挡镜头）
      for (const f of popFlowers) {
        const d = f.userData;
        if (d.t >= 0) {
          d.t += dt * 2.4;
          f.scale.setScalar(.42 * back(Math.min(1, d.t)));
          if (d.t >= 1) d.t = -1;
        }
      }

      // 云朵缓慢绕天飘
      for (const c of clouds) {
        const d = c.userData;
        d.a += dt * .014;
        d.puff = Math.max(0, d.puff - dt * 1.4);
        c.position.set(Math.sin(d.a) * d.r, d.h, -Math.cos(d.a) * d.r);
        c.scale.setScalar(1.55 * (1 + Math.sin(d.puff * 14) * .14 * d.puff));
        c.lookAt(0, d.h, 0);
      }

      // 圈外高处飞舞的蝴蝶和小鸟
      for (const f of flyers) {
        const d = f.userData;
        d.boost = Math.max(0, d.boost - dt);
        d.a += dt * d.sp * (1 + d.boost * 1.5);
        const rad = d.r + Math.sin(T * 1.1 + d.ph) * 1.2;
        const h = d.h + Math.sin(T * 2.2 + d.ph) * .6 + (d.boost > 0 ? Math.sin(d.boost * PI / 2.2) * 1.2 : 0);
        const nx = Math.sin(d.a) * rad, nz = -Math.cos(d.a) * rad;
        _v2.set(nx - f.position.x, 0, nz - f.position.z);
        f.position.set(nx, h, nz);
        if (_v2.lengthSq() > 1e-6) f.rotation.y = Math.atan2(_v2.x, _v2.z);
        const flap = Math.sin(T * (d.boost > 0 ? 34 : 16) + d.ph) * .85;
        d.wings.forEach((w, k) => w.rotation.z = (k ? -1 : 1) * flap);
      }

      // 夜晚字母周围的柔和发光点
      if (night) {
        for (const f of fireflies) {
          const d = f.userData;
          const a = T * .85 + d.ph;
          f.position.set(d.cx + Math.cos(a) * d.rad, 1.35 + Math.sin(T * 1.7 + d.ph) * .75, d.cz + Math.sin(a) * d.rad);
          f.scale.setScalar(.065 + Math.abs(Math.sin(T * 2.4 + d.ph)) * .055);
        }
      }
    },
  };
}
