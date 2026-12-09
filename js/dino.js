// 恐龙乐园：七位小伙伴、喂食、孵蛋和沙地寻宝。
import {
  THREE, V3, PI, TAU, SPH, CYL, CONE, TOR, M, GLOW, HIT, flat, part, grp,
  eyes, cheeks, smile, ez, back, ease, clamp01, seeded, skyTexture, addLights,
  Particles, stepActor, act, Feeder
} from './core.js';
import { sfx, speak } from './audio.js';

const CREAM = 0xffedbd, IVORY = 0xfff5dc, INK = 0x614750;
const SIDES = [-1, 1], MOVES = ['jump', 'spin', 'dance'];
const fine = { t: .015 };

function hitBall(parent, size, position) {
  return part(parent, SPH, 0, size, position, 0, { ...flat, mat: HIT });
}

// 同一条锯齿边同时用在上下半壳；分开时也能看见有厚度的壳内壁。
function shellHalf(profile, rim) {
  const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  const pos = geo.attributes.position;
  for (let k = 0; k <= 24; k++) {
    for (const row of rim) {
      const i = k * profile.length + row;
      pos.setY(i, pos.getY(i) + (k % 2 ? .12 : -.12));
    }
  }
  geo.computeVertexNormals();
  return geo;
}
const SHELL_BASE = shellHalf([[0, -1], [.48, -.89], [.78, -.64], [.96, -.3], [1, 0], [.99, .17], [.91, .17], [.78, -.26], [0, -.48]], [5, 6]);
const SHELL_CAP = shellHalf([[0, .36], [.91, .17], [.99, .17], [.92, .46], [.72, .76], [.42, .94], [0, 1]], [1, 2]);

function softShape(shape, bevel = .018) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: .04, bevelThickness: bevel,
    bevelSize: bevel, bevelSegments: 2, curveSegments: 8
  });
}

function wingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -.16);
  s.quadraticCurveTo(.58, -.62, 1.03, -.46);
  s.quadraticCurveTo(1.6, -.34, 1.98, .18);
  s.quadraticCurveTo(2.03, .31, 1.82, .25);
  s.quadraticCurveTo(1.33, .02, 1.03, .55);
  s.quadraticCurveTo(.98, .63, .91, .52);
  s.quadraticCurveTo(.64, .27, .36, .78);
  s.quadraticCurveTo(.25, .95, 0, .52);
  s.closePath();
  return softShape(s, .035);
}
const WING = wingGeometry();

function fernGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  for (let k = 0; k < 4; k++) {
    const y = k * .2, w = .29 - k * .044;
    s.quadraticCurveTo(w * .6, y + .01, w, y + .24);
    s.quadraticCurveTo(w * .5, y + .22, .028, y + .19);
  }
  s.quadraticCurveTo(.12, .95, 0, 1.15);
  s.quadraticCurveTo(-.12, .95, -.028, .79);
  for (let k = 3; k >= 0; k--) {
    const y = k * .2, w = .29 - k * .044;
    s.quadraticCurveTo(-w * .5, y + .22, -w, y + .24);
    s.quadraticCurveTo(-w * .6, y + .01, 0, y);
  }
  s.closePath();
  return softShape(s, .01);
}
const FROND = fernGeometry();

// 眼睛、鼻孔、笑口都贴在各自椭球表面；喂食的落点跟随头部动画。
function face(head, color, muzzleColor, w, h, d) {
  part(head, SPH, color, [w, h, d]);
  const ex = w * .43, ey = h * .2;
  const pair = eyes(head, ex, ey, ez(w, h, d, ex, ey) + .012, w * .22, true);
  const cx = w * .71, cy = -h * .21;
  cheeks(head, cx, cy, ez(w, h, d, cx, cy) + .018);
  const mw = w * .64, mh = h * .32, md = d * .53, my = -h * .33, mz = d * .85;
  part(head, SPH, muzzleColor, [mw, mh, md], [0, my, mz], 0, fine);
  for (const s of SIDES) {
    part(head, SPH, INK, [.036, .025, .023], [s * mw * .43, my + mh * .29,
    mz + ez(mw, mh, md, mw * .43, mh * .29)], 0, flat);
  }
  const mouth = [0, my - mh * .30, mz + md * .97];
  smile(head, mouth[1], mouth[2]);
  return { head, eyes: pair, mouth };
}

function feet(g, color, sole, width, length, height) {
  for (const s of SIDES) for (const end of SIDES) {
    const x = width * s, z = length * end;
    part(g, SPH, color, [.24, height * .64, .26], [x, height * .6, z]);
    part(g, SPH, sole, [.255, .13, .31], [x, .13, z + .055]);
  }
}

function tailAt(g, color, y, z, length) {
  const t = grp(g, 0, y, z);
  part(t, SPH, color, [.26, .23, length * .57], [0, 0, -length * .42], [-.15, 0, 0]);
  part(t, SPH, color, [.14, .14, length * .36], [0, .13, -length * .93], [.32, 0, 0]);
  return t;
}

function rex(g) {
  const c = 0x64cb99;
  const tail = tailAt(g, c, .98, -.6, 1.12);
  part(g, SPH, c, [.73, .87, .76], [0, 1.13, 0], [.16, 0, 0]);
  part(g, SPH, 0xd8efad, [.53, .61, .3], [0, 1.05, .52], 0, fine);
  for (const s of SIDES) {
    part(g, SPH, c, [.32, .47, .37], [s * .48, .53, -.13]);
    part(g, SPH, 0x86d99d, [.31, .19, .43], [s * .49, .19, .04]);
    part(g, SPH, c, [.145, .24, .16], [s * .64, 1.40, .37], [-.63, 0, s * .18]);
    part(g, SPH, 0xa9e4a8, [.15, .11, .16], [s * .66, 1.28, .53], 0, fine);
  }
  const h = grp(g, 0, 2.12, .28);
  for (const [y, z] of [[.59, -.19], [.45, -.45], [.21, -.6]]) {
    part(h, SPH, 0x369e85, [.13, .18, .14], [0, y, z], [-.35, 0, 0], fine);
  }
  return { ...face(h, c, 0xb5e9af, .83, .68, .65), tail, h: 2.94, pd: 3.4 };
}

function triceratops(g) {
  const c = 0x86bded, frill = 0x7795df;
  feet(g, c, 0xaddef5, .44, .49, .63);
  part(g, SPH, c, [.8, .66, 1.05], [0, .99, -.08]);
  const tail = tailAt(g, c, 1, -.88, .83), h = grp(g, 0, 1.43, .72);
  part(h, SPH, frill, [.88, .82, .22], [0, .21, -.26]);
  for (let k = 0; k <= 6; k++) {
    const a = -.35 + k * (PI + .7) / 6;
    part(h, SPH, 0xaab2f5, [.24, .24, .13], [.73 * Math.cos(a), .21 + .68 * Math.sin(a), -.24], 0, fine);
  }
  const f = face(h, c, 0xc1e4f5, .65, .53, .48);
  for (const s of SIDES) part(h, CONE, IVORY, [.13, .48, .13], [s * .36, .45, .34], [.61, 0, -s * .18], fine);
  part(h, CONE, CREAM, [.095, .28, .093], [0, -.01, .62], [.42, 0, 0], fine);
  return { ...f, tail, h: 2.64, pd: 3.8 };
}

function stegosaurus(g) {
  const c = 0xf5ad60;
  feet(g, c, 0xffcc84, .43, .53, .62);
  part(g, SPH, c, [.77, .70, 1.16], [0, .95, -.06]);
  const tail = tailAt(g, c, 1, -.97, 1.04);
  for (const [k, z, y, size] of [[0, -.96, 1.43, .27], [1, -.61, 1.64, .42], [2, -.19, 1.79, .48], [3, .24, 1.75, .41], [4, .59, 1.58, .27]]) {
    const plate = grp(g, (k % 2 - .5) * .1, y, z);
    plate.rotation.x = -.25 + k * .13;
    part(plate, SPH, k % 2 ? 0xf77a78 : 0xff9475, [.15, size * 1.14, size * .67], [0, .03, 0]);
    part(plate, SPH, 0xffc493, [.155, size * .53, size * .39], [0, -.04, 0], 0, flat);
  }
  for (const s of SIDES) part(tail, CONE, CREAM, [.09, .28, .09], [s * .14, .22, -.97], [0, 0, -s * .62], fine);
  const h = grp(g, 0, 1.13, 1.03);
  return { ...face(h, c, 0xffdc96, .52, .44, .45), tail, h: 2.45, pd: 2.55 };
}

function brachiosaurus(g) {
  const c = 0x8ad5c5;
  feet(g, c, 0xc1e9c8, .47, .58, 1.06);
  part(g, SPH, c, [.84, .74, 1.22], [0, 1.35, -.10]);
  const tail = tailAt(g, c, 1.35, -1.05, 1.28);
  part(g, SPH, c, [.46, 1.40, .44], [0, 2.56, .63], [.17, 0, 0]);
  part(g, SPH, 0xccedb9, [.33, 1.10, .21], [0, 2.58, .89], [.17, 0, 0], fine);
  for (const s of SIDES) for (const [y, z, r] of [[1.50, -.64, .13], [1.65, -.27, .11], [1.38, .05, .16]]) {
    part(g, SPH, 0x60bda8, [.045, r, r * 1.2], [s * ez(1.22, .74, .84, z + .10, y - 1.35), y, z], 0, flat);
  }
  const h = grp(g, 0, 3.93, .93);
  for (const s of SIDES) part(h, SPH, 0x62bda9, [.11, .15, .12], [s * .25, .43, -.06], 0, fine);
  return { ...face(h, c, 0xcdebc1, .57, .50, .51), tail, h: 4.55, pd: 2.85 };
}

function pterosaur(g) {
  const c = 0xffa27f;
  const wings = SIDES.map(s => {
    const hinge = grp(g, s * .28, .74, -.08), mirror = grp(hinge);
    mirror.scale.x = s;
    part(mirror, WING, 0xea888f, [1, 1, 1], null, [-PI / 2, 0, 0]);
    part(mirror, SPH, 0xffb498, [.63, .085, .085], [.48, .06, .25], [0, -.43, 0], fine);
    return hinge;
  });
  part(g, SPH, c, [.46, .52, .59], [0, .64, 0]);
  part(g, SPH, CREAM, [.34, .39, .24], [0, .60, .37], 0, fine);
  for (const s of SIDES) part(g, SPH, 0xffc272, [.14, .09, .22], [s * .22, .08, .07]);
  const h = grp(g, 0, 1.19, .30);
  part(h, CONE, 0xf18d81, [.22, .72, .19], [0, .32, -.3], [-.86, 0, 0]);
  part(h, SPH, c, [.54, .46, .48]);
  part(h, SPH, 0xffc45d, [.39, .16, .52], [0, -.12, .51], 0, fine);
  cheeks(h, .38, -.085, .32); smile(h, -.16, 1.01);
  return {
    head: h, eyes: eyes(h, .235, .12, .423, .113, true), mouth: [0, -.16, 1.01],
    h: 2.75, pd: 2.95, wings
  };
}

function ankylosaurus(g) {
  const c = 0xb69de2;
  feet(g, c, 0xddc7ee, .47, .50, .54);
  part(g, SPH, c, [.86, .58, 1.06], [0, .85, 0]);
  part(g, SPH, 0x867fc5, [.89, .55, .99], [0, 1.04, -.09]);
  for (const s of [-1, 0, 1]) for (const z of [-.50, .03, .53]) {
    const x = s * .49, y = 1.04 + ez(.89, .99, .55, x, z + .09);
    part(g, SPH, 0xb5b1ee, [.22, .12, .24], [x, y, z], [0, 0, -s * .5], fine);
  }
  const tail = tailAt(g, c, .86, -.88, 1.16);
  for (const s of SIDES) part(tail, SPH, 0x998bcf, [.26, .24, .34], [s * .16, .18, -1.38], [0, -s * .24, 0]);
  const h = grp(g, 0, 1.11, .94);
  for (const s of SIDES) part(h, CONE, CREAM, [.13, .37, .13], [s * .48, .15, -.02], [-.24, 0, -s * .95], fine);
  return { ...face(h, c, 0xe4ccef, .56, .43, .46), tail, h: 2.02, pd: 2.8 };
}

function shellSpots(g, color, scale) {
  for (let k = 0; k < 7; k++) {
    const a = k * TAU / 7, y = k % 2 ? -.22 : -.37, r = k % 2 ? .98 : .94;
    part(g, SPH, color, [.16, .14, .035], [Math.sin(a) * r * scale[0], y * scale[1], Math.cos(a) * r * scale[2]], [0, a, 0], flat);
  }
}

function baby(g) {
  part(g, SHELL_BASE, IVORY, [.76, .78, .68], [0, .76, 0]);
  const spots = grp(g, 0, .76, 0); shellSpots(spots, 0xffb990, [.76, .78, .68]);
  part(g, SPH, 0xf5a4b8, [.53, .54, .50], [0, 1.04, 0]);
  for (const s of SIDES) part(g, SPH, 0xf9adc0, [.17, .14, .21], [s * .52, 1.02, .20], [-.28, 0, s * .3]);
  const h = grp(g, 0, 1.53, .10), f = face(h, 0xf7a7b9, 0xffd5be, .57, .48, .46);
  const hat = grp(h, -.05, .25, -.04); hat.rotation.z = .21;
  part(hat, SHELL_CAP, IVORY, [.49, .38, .44]);
  part(hat, SPH, 0xffc49f, [.115, .068, .045], [-.04, .24, .33], [0, -.1, 0], flat);
  return { ...f, h: 2.23, pd: 2.65 };
}

const ANIMALS = [
  { name: '小霸王龙', c: '#64cb99', food: '鸡腿', sound: sfx.roar, say: '嗷呜，我是小霸王龙！', model: rex, yaw: .32 },
  { name: '三角龙', c: '#86bded', food: '蕨叶', sound: sfx.toot, say: '数一数，我有三只角！', model: triceratops, yaw: -.40 },
  { name: '剑龙', c: '#f5ad60', food: '灌木叶', sound: sfx.hoot, say: '我的背上有一排小山！', model: stegosaurus, yaw: .97 },
  { name: '腕龙', c: '#8ad5c5', food: '树顶的嫩叶', sound: sfx.moo, say: '伸长脖子，够到啦！', model: brachiosaurus, yaw: -.48 },
  { name: '翼龙', c: '#ffa27f', food: '小鱼', sound: sfx.chirp, say: '扑扑翅膀，我会飞！', model: pterosaur, yaw: 0 },
  { name: '甲龙', c: '#b69de2', food: '浆果', sound: sfx.thud, say: '摇摇尾巴，小锤子来啦！', model: ankylosaurus, yaw: -1.0 },
  { name: '恐龙宝宝', c: '#f7a7b9', food: '西瓜', sound: sfx.squeak, say: '探个小脑袋，你好呀！', model: baby, yaw: .12 },
];

const FOODS = {
  鸡腿(g) {
    const leg = grp(g); leg.rotation.z = -.8;
    part(leg, CYL, IVORY, [.06, .40, .06], [0, -.18, 0]);
    for (const s of SIDES) part(leg, SPH, IVORY, [.08, .075, .075], [s * .055, -.39, 0], 0, fine);
    part(leg, SPH, 0xe29153, [.25, .34, .24], [0, .17, 0]);
  },
  蕨叶(g) { part(g, FROND, 0x74c475, [.87, .80, .85], [0, -.44, 0], [0, 0, -.25], fine); },
  灌木叶(g) {
    part(g, CYL, 0x97764c, [.032, .65, .032], [0, -.02, 0], [0, 0, -.15], fine);
    for (const [x, y, r] of [[-.14, -.09, .85], [.13, .04, -.86], [-.08, .18, .62]]) {
      part(g, SPH, 0x53ac71, [.13, .23, .067], [x, y, 0], [0, 0, r], fine);
    }
  },
  树顶的嫩叶(g) {
    part(g, CYL, 0x89ad56, [.036, .54, .036], [0, -.12, 0], 0, fine);
    for (const s of SIDES) part(g, SPH, s < 0 ? 0xaedb67 : 0xd3e978, [.15, .30, .07], [s * .15, .13, 0], [0, 0, -s * .63], fine);
    part(g, SPH, 0xf1df74, [.075, .14, .075], [0, .25, 0], 0, fine);
  },
  小鱼(g) {
    part(g, SPH, 0x68cce2, [.33, .19, .14]);
    part(g, CONE, 0xffb468, [.17, .28, .10], [-.39, 0, 0], [0, 0, -PI / 2], fine);
    for (const s of SIDES) part(g, SPH, INK, [.04, .045, .017], [.18, .045, s * .12], 0, flat);
  },
  浆果(g) {
    for (const [x, y, z] of [[-.14, .03, 0], [.14, .03, 0], [0, -.14, .07]]) {
      part(g, SPH, 0xc86aaa, [.18, .18, .18], [x, y, z], 0, fine);
      part(g, SPH, 0xffc5d6, [.044, .046, .022], [x - .036, y + .066, z + .15], 0, flat);
    }
    part(g, SPH, 0x7ac879, [.19, .065, .08], [.09, .22, 0], [0, 0, .45], fine);
  },
  西瓜(g) {
    // 一片带浅色瓜皮的红瓤西瓜，两面都有籽，旋转时也看得清。
    part(g, SPH, 0x53ad76, [.43, .35, .22]);
    for (const s of SIDES) {
      part(g, SPH, 0xd9edaa, [.40, .32, .07], [0, .016, s * .17], 0, flat);
      part(g, SPH, 0xff7f88, [.36, .28, .065], [0, .023, s * .20], 0, flat);
      for (const [x, y] of [[-.16, .05], [0, -.10], [.15, .07]]) {
        part(g, SPH, INK, [.027, .041, .014], [x, y, s * .26], 0, flat);
      }
    }
  },
};

function eggNest(root, tint, spotColor, babyColor) {
  const shell = grp(root), lower = grp(shell, 0, .99, 0), lid = grp(shell, 0, .99, 0);
  const size = [.86, 1.02, .83];
  part(root, SPH, 0xd7b279, [1.17, .18, 1.06], [0, .12, 0]);
  part(root, TOR(.92, .095), 0xf1ca85, [1, 1, .85], [0, .23, 0], [PI / 2, 0, 0], fine);
  part(lower, SHELL_BASE, tint, size); shellSpots(lower, spotColor, size);
  part(lid, SHELL_CAP, tint, size);
  for (const s of SIDES) part(lid, SPH, spotColor, [.13, .115, .04], [s * .36, .57, .57], [0, s * .48, 0], flat);
  const hatchling = grp(root), h = grp(hatchling, 0, .89, .16);
  part(hatchling, SPH, babyColor, [.36, .42, .38], [0, .43, 0]);
  part(hatchling, SPH, CREAM, [.24, .25, .13], [0, .40, .28], 0, flat);
  for (const s of SIDES) part(hatchling, SPH, babyColor, [.14, .095, .19], [s * .20, .095, .08]);
  tailAt(hatchling, babyColor, .38, -.26, .48);
  face(h, babyColor, CREAM, .39, .34, .33);
  part(h, SHELL_CAP, tint, [.29, .25, .28], [-.025, .22, -.02], [0, 0, .24], fine);
  hatchling.visible = false;
  hitBall(root, [1.02, 1.20, 1.01], [0, 1.09, 0]);
  Object.assign(root.userData, { shell, lid, hatchling, taps: 0, shake: 0, hatch: -1 });
}

function stepEgg(egg, dt) {
  const d = egg.userData;
  if (d.hatch < 0) {
    d.shake = Math.max(0, d.shake - dt * 1.6);
    d.shell.rotation.z = Math.sin(d.shake * PI * 5) * .23 * d.shake;
    return;
  }
  const t = d.hatch += dt;
  const open = ease(clamp01(t / .38));
  d.lid.position.set(open * .74, .99 + Math.sin(open * PI) * .80 - open * .42, 0);
  d.lid.rotation.z = -open * 1.35;
  const shellScale = Math.max(.001, 1 - clamp01((t - .50) / .45));
  d.shell.scale.setScalar(shellScale);
  const b = d.hatchling, hop = clamp01((t - .20) / 2.25);
  b.position.set(.48 * Math.sin(hop * PI), .16 + .91 * Math.abs(Math.sin(hop * PI * 3)), .48 * hop);
  b.rotation.z = Math.sin(hop * PI * 6) * .12;
  b.scale.setScalar(Math.max(.001, back(clamp01(t / .42)) * (1 - clamp01((t - 2.55) / .40))));
  if (t >= 3.02) {
    b.visible = false;
    d.lid.position.set(0, .99, 0); d.lid.rotation.z = 0;
    d.shell.scale.setScalar(Math.max(.001, back(clamp01((t - 3.02) / .52))));
    if (t >= 3.54) {
      d.shell.scale.setScalar(1); d.taps = 0; d.hatch = -1;
    }
  }
}

function footprintGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-.27, -.23);
  s.bezierCurveTo(-.31, -.04, -.66, .16, -.57, .35);
  s.bezierCurveTo(-.48, .52, -.27, .32, -.16, .18);
  s.bezierCurveTo(-.15, .45, -.16, .76, .01, .79);
  s.bezierCurveTo(.20, .76, .17, .43, .16, .19);
  s.bezierCurveTo(.31, .33, .49, .53, .58, .36);
  s.bezierCurveTo(.67, .15, .32, -.04, .27, -.23);
  s.bezierCurveTo(.22, -.52, -.20, -.52, -.27, -.23);
  return new THREE.ShapeGeometry(s, 8);
}
const FOOTPRINT = footprintGeometry();

export default function createDino(ctx) {
  const scene = new THREE.Scene(), fx = new Particles(scene), picks = [], rnd = seeded(67);
  const daySky = skyTexture([[0, '#88cfd6'], [.43, '#ffdbb0'], [1, '#fff1cc']]);
  const nightSky = skyTexture([[0, '#14264d'], [.54, '#324475'], [1, '#6376a0']]);
  scene.background = daySky; scene.fog = new THREE.Fog(0xffe4bf, 43, 98);
  const light = addLights(scene, { ground: 0xe2d6a0, sunColor: 0xffefd9, size: 26 });
  const tmp = new V3(), viewPos = new V3(0, 13.5, 21);
  const R = 10.5, count = ANIMALS.length;
  let night = false;

  function pick(obj, kind) { obj.userData.kind = kind; picks.push(obj); return obj; }
  function between(index, r) {
    const angle = (index + .5) * TAU / count;
    const g = grp(scene, Math.sin(angle) * r, 0, Math.cos(angle) * r);
    g.rotation.y = angle;
    return g;
  }
  const ground = pick(part(scene, CYL, 0xbfd77d, [88, 1, 88], [0, -.51, 0], 0, flat), 'ground');
  ground.receiveShadow = true;
  // 未点中前景时，天空也有回音。背面拾取球始终在相机和远景之外。
  const skyHit = HIT.clone(); skyHit.side = THREE.BackSide;
  pick(part(scene, SPH, 0, [145, 145, 145], null, 0, { ...flat, mat: skyHit }), 'sky');

  const meadows = [0xcde69a, 0xd8dfa0, 0xc7de91, 0xdbe6a4, 0xbcdca0, 0xd2df97, 0xe3e6a3];
  const actors = ANIMALS.map((spec, i) => {
    const ang = i * TAU / count, dir = new V3(Math.sin(ang), 0, Math.cos(ang));
    const root = pick(grp(scene, dir.x * R, 0, dir.z * R), 'actor');
    root.rotation.y = ang; root.userData.i = i;
    const turf = pick(part(scene, SPH, meadows[i], [2.6, .13, 2.18], [root.position.x, .005, root.position.z], [0, ang, 0], flat), 'ground');
    turf.receiveShadow = true;
    const flying = spec.model === pterosaur;
    // 主控用 head + dir 拍头像；移动支架独立于 stepActor 的跳跃支架。
    const mount = grp(root, 0, flying ? 2.05 : .13, 0), a = grp(mount), pose = grp(a);
    pose.rotation.y = spec.yaw;
    const model = spec.model(pose); model.head.rotation.y = -spec.yaw * .85;
    hitBall(model.head, [.78, .65, .70], [0, 0, .09]);
    hitBall(pose, [flying ? 1.35 : .88, flying ? .62 : .78, .95], [0, flying ? .68 : .85, 0]);
    return {
      ...spec, ...model, i, ang, dir, root, a, mount, base: 0, ph: rnd() * TAU,
      pokes: 0, wake: 0, sleep: false, zt: 1 + rnd() * 3, celebrateIn: -1
    };
  });
  const flyer = actors.find(an => an.wings);
  let flight = 1;

  const rocks = [];
  function rock(root, w, h, d, color) {
    pick(root, 'rock'); rocks.push(root); root.userData.bump = 0;
    const stone = part(root, SPH, color, [w, h, d], [0, h * .66, 0], [0, .17, -.06]);
    stone.receiveShadow = true;
    part(root, SPH, 0xf2dbb8, [w * .22, h * .08, d * .17], [-w * .35, h * 1.55, d * .24], 0, flat);
    return root;
  }
  const perch = grp(scene, flyer.root.position.x, 0, flyer.root.position.z);
  perch.rotation.y = flyer.ang;
  rock(perch, 1.23, .53, .94, 0xb2a8b3);
  const perchY = .88;
  rock(between(1, 8.5), 1.18, .76, .94, 0xbfa895);
  rock(between(5, 7.6), 1.28, .70, .85, 0xc4a392);
  rock(between(6, 26), 2.5, 1.65, 2.15, 0xbca39b);

  for (const [index, r, w, d] of [[0, 6.7, 2.35, 1.60], [2, 9.8, 2.35, 1.80], [5, 12, 2.15, 1.55]]) {
    const g = pick(between(index, r), 'sand');
    const patch = part(g, CYL, 0xf1cd8f, [w, .11, d], [0, .052, 0], 0, flat); patch.receiveShadow = true;
    for (let k = 0; k < 8; k++) {
      const angle = rnd() * TAU, rad = .36 + rnd() * .51;
      part(g, SPH, k % 2 ? 0xe1b779 : 0xffdf9d, [.11, .03, .07],
        [Math.cos(angle) * rad * w, .113, Math.sin(angle) * rad * d], 0, flat);
    }
  }
  const fossils = Array.from({ length: 4 }, () => {
    const g = pick(grp(scene), 'fossil'); g.visible = false;
    part(g, CYL, IVORY, [.13, .96, .13], null, [0, 0, PI / 2]);
    for (const x of [-.48, .48]) for (const y of [-.11, .11]) part(g, SPH, IVORY, [.18, .17, .16], [x, y, 0], 0, fine);
    hitBall(g, [.77, .36, .34], [0, 0, 0]);
    return g;
  });
  let nextFossil = 0;
  const prints = Array.from({ length: 20 }, () => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x928059, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2
    });
    const m = part(scene, FOOTPRINT, 0, [1, 1, 1], null, [-PI / 2, 0, 0], { ...flat, mat });
    m.visible = false; return m;
  });
  let nextPrint = 0;

  // 中央水潭的浅沙岸、荷叶和一圈从指尖荡开的水纹。
  const pond = pick(grp(scene, -.30, 0, -.18), 'pond');
  part(pond, SPH, 0xe7cd98, [3.45, .16, 2.65], [0, .02, 0]);
  const water = part(pond, SPH, 0x66c9c2, [3.19, .11, 2.40], [0, .135, 0], 0, flat);
  water.receiveShadow = true;
  for (const [x, z, s] of [[-1.65, .69, .38], [-1.21, 1.22, .26], [1.89, -.67, .33]]) {
    part(pond, SPH, 0x94d790, [s, .055, s * .78], [x, .246, z], 0, fine);
  }
  const ripple = part(scene, TOR(.5, .035), 0xbbf3e3, [1, 1, 1], null, [PI / 2, 0, 0], flat);
  ripple.visible = false;
  let rippleT = 0;

  const eggs = [];
  for (const [index, r, tint, spots, c] of [[6, 6.9, 0xffe8bb, 0xe99b77, 0x8bd5aa], [3, 7, 0xc2e9d9, 0x83beb5, 0xffb57d], [1, 12.0, 0xf4cddd, 0xcf9aba, 0x9bbcec]]) {
    const g = pick(between(index, r), 'egg');
    eggNest(g, tint, spots, c); eggs.push(g);
  }

  // 植物只在内圈的间隙或 27 单位以外；特写镜头所在的外圈留空。
  const plants = [];
  function plant(index, r, scale, palm) {
    const root = pick(between(index, r), palm ? 'palm' : 'fern');
    const stem = grp(root); stem.scale.setScalar(scale);
    const height = palm ? 3.12 : .94;
    if (palm) {
      part(stem, CYL, 0xcb9b6b, [.22, 2.98, .22], [.10, 1.47, 0], [0, 0, -.08]);
      for (const y of [.65, 1.45, 2.25]) part(stem, TOR(.213, .031), 0xe9bb83, [1, 1, 1], [y * .08, y, 0], [PI / 2, 0, 0], flat);
      for (let k = 0; k < 7; k++) {
        const leaf = grp(stem, .22, 2.99, 0); leaf.rotation.y = k * TAU / 7;
        const green = k % 2 ? 0x61b687 : 0x81c777;
        part(leaf, SPH, green, [.34, .115, .73], [0, .19, .61], [-.30, 0, 0], fine);
        part(leaf, SPH, green, [.25, .10, .60], [0, .10, 1.54], [.45, 0, 0], fine);
      }
      for (const s of SIDES) part(stem, SPH, 0xa56f4e, [.24, .23, .23], [.2 + s * .23, 2.83, .20]);
    } else {
      for (let k = 0; k < 7; k++) {
        const leaf = grp(stem); leaf.rotation.y = k * TAU / 7;
        part(leaf, FROND, k % 2 ? 0x5da981 : 0x88c872, [1.12, 1.30, 1], [0, .07, 0], [.66 + k % 3 * .16, 0, 0], fine);
      }
      part(stem, SPH, 0xc4df83, [.11, .33, .11], [0, .39, 0]);
    }
    hitBall(root, [scale * (palm ? 1.33 : 1.06), scale * (palm ? 1.60 : .73), scale * (palm ? 1.33 : 1.06)],
      [0, scale * (palm ? 1.78 : .60), 0]);
    // 每株植物复用一个掉落物，相同位置连点也能立刻重播。
    const drop = grp(root);
    if (palm) part(drop, SPH, 0xad7656, [.28, .26, .26]);
    else part(drop, FROND, 0xaad47b, [.52, .58, .5], [0, -.25, 0], [0, 0, .4], fine);
    drop.visible = false;
    Object.assign(root.userData, { stem, drop, height: height * scale, scale, fall: -1, palm });
    plants.push(root);
  }
  plant(4, 7.6, .91, true); plant(2, 6.1, .99, false); plant(0, 12.1, .91, false);
  plant(3, 12, 1.10, false); plant(6, 11.9, 1.03, false); plant(5, 5.0, .77, false);
  for (let k = 0; k < count; k++) plant(k, 28 + k % 3 * 3, 1.0 + (k % 3) * .17, true);

  // 山体由圆锥山麓和截顶火山口组成。熔岩贴着口沿向下垂，随昼夜切换材质。
  const volcano = pick(between(3.23, 32), 'volcano');
  const mountain = grp(volcano); mountain.scale.setScalar(.66);
  part(mountain, CONE, 0xc38c79, [6.1, 7.8, 6.1], [0, 3.60, 0], 0, { t: .07 });
  const craterCone = new THREE.CylinderGeometry(.26, 1, 1, 18);
  part(mountain, craterCone, 0xce9485, [5.15, 7.15, 5.15], [0, 3.91, 0], 0, { t: .055 });
  const lavaColor = 0xff9555, lava = [];
  lava.push(part(mountain, TOR(1.28, .16), lavaColor, [1, 1, .86], [0, 7.47, 0], [PI / 2, 0, 0], fine));
  lava.push(part(mountain, SPH, lavaColor, [1.24, .16, 1.24], [0, 7.49, 0], 0, flat));
  for (let k = 0; k < 6; k++) {
    const g = grp(mountain); g.rotation.y = k * TAU / 6;
    lava.push(part(g, SPH, lavaColor, [.18, .56, .12], [0, 7.10, 1.52], [-.48, 0, 0], fine));
  }
  const vent = grp(mountain, 0, 7.82, 0);
  let eruption = 0, smoke = 0;

  const clouds = [];
  for (let k = 0; k < 6; k++) {
    const a = (k + .22) * TAU / 6, r = 41 + rnd() * 7, y = 8 + rnd() * 4;
    const g = pick(grp(scene, Math.sin(a) * r, y, Math.cos(a) * r), 'cloud');
    for (const [x, h, rad] of [[-1.15, -.16, 1.03], [0, .23, 1.38], [1.31, -.15, .96]]) {
      part(g, SPH, 0xfff0d9, [rad, rad * .73, rad * .88], [x, h, 0], 0, { shadow: false, t: .04 });
    }
    g.rotation.y = a; g.scale.setScalar(1.63);
    Object.assign(g.userData, { a, r, y, puff: 0 }); clouds.push(g);
  }
  const flies = Array.from({ length: 22 }, () => {
    const m = part(scene, SPH, 0, [.073, .073, .073], null, 0, { ...flat, mat: GLOW(0xffed91) });
    const a = rnd() * TAU, r = 4 + rnd() * 8;
    m.userData = { x: Math.sin(a) * r, z: Math.cos(a) * r, h: .65 + rnd() * 1.25, ph: rnd() * TAU };
    m.visible = false; return m;
  });

  const feeder = new Feeder(scene, fx, picks);
  function aboveHead(an) {
    const p = an.head.getWorldPosition(tmp); p.y += .57; return p;
  }
  const feed = {
    build: i => FOODS[actors[i].food],
    mouthOf: i => actors[i].head.localToWorld(tmp.set(...actors[i].mouth)),
    eaten(i) {
      const an = actors[i]; an.wake = 4; an.sleep = false;
      act(an, 'eat', 1.4, true); sfx.chomp(); fx.burst(aboveHead(an), 'heart', 11, .75);
      speak(`${an.food}真好吃！谢谢你！`); ctx.earn(i);
    },
  };
  function wakeUp(an) {
    if (!an.sleep) return false;
    an.wake = 5; an.sleep = false; sfx.yawn(); act(an, 'shake', .85, true);
    fx.burst(aboveHead(an), 'zzz', 2, .35);
    return true;
  }
  function startFossil(m) {
    m.visible = true; m.userData.age = 0; m.scale.setScalar(.08);
    m.rotation.y = Math.atan2(viewPos.x - m.position.x, viewPos.z - m.position.z);
    sfx.coin(); fx.burst(m.position, 'star', 7, .75);
  }
  function stamp(p) {
    const m = prints[nextPrint++ % prints.length];
    m.position.copy(p); m.position.y += .017;
    m.rotation.z = Math.atan2(viewPos.z - p.z, p.x - viewPos.x) - PI / 2 + (rnd() - .5) * .75;
    m.userData.age = 0; m.scale.setScalar(.35); m.material.opacity = .68; m.visible = true;
    sfx.thud(); fx.burst(p, 'puff', 3, .46);
  }
  function stepFlight(dt, T, land) {
    flight += ((land ? 0 : 1) - flight) * (1 - Math.exp(-dt * 3.2));
    const orbit = T * .69;
    flyer.mount.position.set(Math.sin(orbit) * 1.03 * flight,
      perchY + (1.48 + Math.sin(orbit * 2) * .19) * flight, Math.cos(orbit) * .68 * flight);
    flyer.mount.rotation.set(0, Math.sin(orbit) * .48 * flight, Math.cos(orbit) * .10 * flight);
    for (let k = 0; k < flyer.wings.length; k++) {
      const s = SIDES[k], wing = flyer.wings[k];
      wing.rotation.y = s * (1 - flight) * 1.08;
      wing.rotation.z = s * ((-.25 + .035 * Math.sin(T * 2)) * (1 - flight) + (.10 + Math.sin(T * 4.0) * .39) * flight);
    }
  }
  function stepPlants(dt) {
    for (const plant of plants) {
      const d = plant.userData;
      if (d.fall < 0) continue;
      const t = d.fall += dt, u = clamp01(t / (d.palm ? .82 : 1.32));
      d.stem.rotation.z = Math.sin(t * 24) * .12 * (1 - clamp01(t / .85));
      const floor = d.palm ? .26 : .18;
      const y = floor + (d.height - floor) * (1 - u * u) + Math.abs(Math.sin((t - .82) * 9)) * .25 *
        (d.palm && t > .82 ? 1 - clamp01((t - .82) / .60) : 0);
      d.drop.position.set(.22 * d.scale + u * .75 + (d.palm ? 0 : Math.sin(u * TAU) * .22), y, .30 + u * .43);
      d.drop.rotation.set(d.palm ? t * 2 : -u * 1.2, t * 1.6, d.palm ? u : Math.sin(t * 5) * .52);
      d.drop.scale.setScalar(Math.max(.001, 1 - clamp01((t - 1.58) / .45)));
      if (t >= 2.04) { d.drop.visible = false; d.fall = -1; }
    }
  }
  function stepDigging(dt) {
    for (const m of fossils) if (m.visible) {
      const t = m.userData.age += dt;
      m.position.y = m.userData.surface + .23 + Math.sin(PI * clamp01(t / .75)) * 1.24;
      m.rotation.z = .25 + .30 * Math.sin(t * 7) * Math.max(0, 1 - t);
      m.scale.setScalar(Math.max(.001, back(clamp01(t / .34)) * (1 - clamp01((t - 2.3) / .62))));
      if (t >= 2.92) m.visible = false;
    }
    for (const m of prints) if (m.visible) {
      const t = m.userData.age += dt;
      m.scale.setScalar(.88 + .23 * back(clamp01(t / .18)));
      m.material.opacity = .68 * (1 - clamp01((t - .60) / 3.6));
      if (t >= 4.2) m.visible = false;
    }
  }
  return {
    id: 'dino', name: '恐龙乐园', music: 'dino',
    hello: '欢迎来到恐龙乐园！点一点恐龙，喂它吃好吃的吧！',
    scene, fx, picks, actors,

    cam(mode, theta, i, por, pos, look) {
      if (mode === 'focus') {
        const an = actors[i], p = an.root.position;
        // 横屏只有 42° 纵向视角，给腕龙跳跃时的头顶留出空间。
        const tallLandscape = !por && an.model === brachiosaurus;
        const distance = (por ? 7.6 : 5.2) + an.h * .75 + (tallLandscape ? 1.05 : 0);
        pos.copy(p).addScaledVector(an.dir, distance); pos.y = an.h * .70 + 1.9;
        look.copy(p); look.y = an.h * .52 + .13 + (por ? 0 : .14) + (tallLandscape ? .40 : 0);
      } else {
        // 横屏上方留出喷烟空间，近端恐龙仍在星星栏上方。
        const r = por ? 31 : 23, shoulder = por ? 0 : 1.5;
        pos.set(Math.sin(theta) * r, por ? 21 : 12, Math.cos(theta) * r);
        look.set(Math.sin(theta) * shoulder, por ? 0 : 1.7, Math.cos(theta) * shoulder);
      }
    },
    homeTheta(i) { return actors[i].ang; },
    onFocus(i) {
      const an = actors[i]; feeder.reset();
      if (!wakeUp(an)) { an.sound(); act(an, 'shake', .72, true); }
      speak(`这是${an.name}！${an.name}想吃${an.food}。`);
    },
    onHome() { feeder.reset(); },
    poke(i) {
      const an = actors[i];
      if (wakeUp(an)) { fx.burst(aboveHead(an), 'heart', 4, .5); speak('打个哈欠，我醒啦！'); return; }
      const move = MOVES[an.pokes++ % MOVES.length];
      act(an, move, move === 'dance' ? 1.4 : 1.05, true); an.wake = 4;
      an.sound(); speak(an.say); fx.burst(aboveHead(an), 'heart', 8, .68);
    },
    onTap(hit) {
      const { o, p, kind } = hit, d = o.userData;
      switch (kind) {
        case 'food':
          if (feeder.feed()) sfx.pop(); else sfx.ding();
          fx.burst(p, 'spark', 3, .35);
          break;
        case 'volcano':
          eruption = 3.2; smoke = .12; sfx.bang(); sfx.thud(); speak('火山喷发啦！');
          vent.getWorldPosition(tmp); fx.burst(tmp, 'puff', 9, 2.4); fx.burst(tmp, 'star', 14, 2.1);
          break;
        case 'egg':
          if (d.hatch >= 0) { sfx.chirp(); fx.burst(p, 'heart', 5, .6); break; }
          d.shake = 1; d.taps++; sfx.boing(); fx.burst(p, 'spark', 5, .62);
          if (d.taps === 3) {
            d.hatch = 0; d.shake = 0; d.shell.rotation.z = 0;
            d.hatchling.rotation.y = Math.atan2(viewPos.x - o.position.x, viewPos.z - o.position.z) - o.rotation.y;
            d.hatchling.scale.setScalar(.001); d.hatchling.visible = true;
            sfx.chime(); speak('蛋壳开啦，小恐龙你好！');
            fx.burst(o.localToWorld(tmp.set(0, 1.35, 0)), 'star', 10, .96);
          }
          break;
        case 'sand': {
          const m = fossils[nextFossil++ % fossils.length];
          m.position.copy(p); m.userData.surface = p.y; startFossil(m); break;
        }
        case 'fossil': startFossil(o); break;
        case 'ground': stamp(p); break;
        case 'fern': case 'palm':
          d.fall = 0; d.drop.visible = true; d.drop.position.set(.22 * d.scale, d.height, .30);
          d.drop.scale.setScalar(1);
          if (d.palm) sfx.thud(); else sfx.whoosh();
          fx.burst(o.localToWorld(tmp.set(0, d.height, 0)), 'spark', 5, .62); break;
        case 'pond':
          sfx.splash(); tmp.copy(p); tmp.y += .85; fx.burst(tmp, 'drop', 12, 2.8);
          ripple.position.set(p.x, .268, p.z); ripple.scale.setScalar(.12); ripple.visible = true; rippleT = 0; break;
        case 'rock':
          d.bump = 1; sfx.thud(); fx.burst(p, 'puff', 4, .58); break;
        case 'cloud':
          d.puff = 1; sfx.boing(); fx.burst(p, 'star', 9, 1.5); break;
        case 'sky':
          tmp.subVectors(p, viewPos).setLength(6).add(viewPos);
          sfx.chime(); fx.burst(tmp, 'spark', 7, .65); break;
      }
    },
    setNight(on) {
      night = on; scene.background = on ? nightSky : daySky;
      scene.fog.color.set(on ? 0x293960 : 0xffe4bf);
      light.hemi.intensity = on ? .98 : 1.6; light.hemi.color.set(on ? 0xb6c5ff : 0xffffff);
      light.hemi.groundColor.set(on ? 0x796e82 : 0xe2d6a0);
      light.sun.intensity = on ? .80 : 2.4; light.sun.color.set(on ? 0xbac9ff : 0xffefd9);
      for (const m of lava) m.material = on ? GLOW(0xffaa55) : M(lavaColor);
      for (const m of flies) m.visible = on;
      for (const an of actors) { an.sleep = on; an.wake = 0; }
    },
    attract() {
      const an = actors[Math.floor(rnd() * count)];
      if (!an.sleep && act(an, 'jump', 1)) fx.burst(aboveHead(an), 'spark', 4, .56);
    },
    celebrate() {
      for (const an of actors) an.celebrateIn = an.i * .13;
      eruption = 2.4; smoke = 0;
    },
    update(dt, T, st) {
      viewPos.copy(st.tPos);
      for (const an of actors) {
        if (an.celebrateIn >= 0) {
          an.celebrateIn -= dt;
          if (an.celebrateIn < 0) {
            an.wake = 4; act(an, an.i % 2 ? 'spin' : 'jump', 1.06, true);
            fx.burst(aboveHead(an), an.i % 2 ? 'heart' : 'star', 8, .88);
          }
        }
        an.wake = Math.max(0, an.wake - dt); an.sleep = night && an.wake === 0;
        stepActor(an, dt, T);
        if (an.sleep && (an.zt -= dt) <= 0) { an.zt = 2.3 + rnd() * 1.6; fx.burst(aboveHead(an), 'zzz', 1, .28); }
      }
      stepFlight(dt, T, flyer.sleep || (st.mode === 'focus' && st.cur === flyer.i));
      feeder.update(dt, T, st, feed);
      for (const egg of eggs) stepEgg(egg, dt);
      stepPlants(dt); stepDigging(dt);
      for (const rock of rocks) if (rock.userData.bump > 0) {
        const u = rock.userData.bump = Math.max(0, rock.userData.bump - dt * 1.6);
        const squash = Math.sin(u * TAU) * u * .11;
        rock.scale.set(1 + squash, 1 - squash, 1 + squash);
      }
      if (ripple.visible) {
        rippleT += dt; ripple.scale.setScalar(.12 + 1.85 * rippleT);
        if (rippleT >= .88) ripple.visible = false;
      }
      eruption = Math.max(0, eruption - dt);
      mountain.rotation.z = Math.sin(T * 18) * .014 * Math.min(1, eruption);
      if ((smoke -= dt) <= 0) {
        smoke = eruption > 0 ? .23 : 1.12;
        vent.getWorldPosition(tmp);
        fx.burst(tmp, 'puff', eruption > 0 ? 4 : 1, eruption > 0 ? 2.1 : .32);
        if (eruption > 0) fx.burst(tmp, 'star', 5, 2.2);
      }
      for (const cloud of clouds) {
        const d = cloud.userData; d.a += dt * .009; d.puff = Math.max(0, d.puff - dt * 1.35);
        cloud.position.set(Math.sin(d.a) * d.r, d.y + Math.sin(T * .34 + d.a) * .22, Math.cos(d.a) * d.r);
        cloud.rotation.y = d.a;
        cloud.scale.setScalar(1.63 * (1 + .26 * Math.sin(d.puff * PI)));
      }
      if (night) for (const m of flies) {
        const d = m.userData;
        m.position.set(d.x + .66 * Math.sin(T * .7 + d.ph), d.h + .31 * Math.sin(T * 1.34 + d.ph), d.z + .69 * Math.cos(T * .8 + d.ph));
        m.scale.setScalar(.065 + .027 * Math.sin(T * 2.3 + d.ph));
      }
    },
  };
}
