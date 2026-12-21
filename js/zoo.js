// 动物园场景：13 只动物（拿手绝活 + 放屁、打喷嚏等搞笑动作）+ 喂食、挠痒痒、洗泡泡澡、抛球、戴帽子；气球、果树、喷泉、小火车、蝴蝶、小雨云和彩虹、昼夜
import { THREE, V3, PI, TAU, M, part, grp, eyes, cheeks, smile, ez, SPH, CYL, CONE, BOX, TOR, GLOW, HIT, flat,
  ease, back, seeded, skyTexture, addLights, Particles, stepActor, act, Feeder } from './core.js';
import { sfx, speak } from './audio.js';

const TAIL = TOR(.28, .05, PI * 1.4), BAN = TOR(.3, .085, 2.2);

/* ---------- 十三只小动物 ---------- */
function lion(g) {
  const C = 0xf7b045, D = 0xd5692a, L = 0xffe2a6;
  for (const [x, z] of [[-.32, .42], [.32, .42], [-.32, -.42], [.32, -.42]]) part(g, CYL, C, [.15, .55, .15], [x, .28, z]);
  for (const x of [-.32, .32]) part(g, SPH, L, [.17, .1, .2], [x, .06, .48]);
  part(g, SPH, C, [.62, .55, .78], [0, .85, 0]);
  const tail = grp(g, 0, .95, -.7); part(tail, CYL, C, [.05, .6, .05], [0, .15, -.2], [-.9, 0, 0]); part(tail, SPH, D, [.14, .14, .14], [0, .38, -.46]);
  const h = grp(g, 0, 1.48, .62); part(h, SPH, D, [.78, .78, .25], [0, 0, -.2]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; part(h, SPH, D, [.26, .26, .2], [Math.cos(a) * .58, Math.sin(a) * .58, -.08]); }
  part(h, SPH, C, [.56, .52, .48]);
  for (const s of [-1, 1]) { part(h, SPH, C, [.15, .15, .1], [s * .38, .4, .05]); part(h, SPH, L, [.08, .08, .06], [s * .38, .4, .12], 0, flat); }
  part(h, SPH, L, [.27, .17, .16], [0, -.17, .38]); part(h, SPH, 0x6b3a22, [.09, .065, .06], [0, -.07, .52], 0, { t: .015 });
  cheeks(h, .33, -.08, .38);
  return { head: h, eyes: eyes(h, .19, .1, .44), tail, h: 2.1, mouth: [0, -.28, .5],
    extra: (T, a, u) => { const r = a && a.type === 'trick' ? Math.min(1, Math.sin(u * PI) * 1.8) : 0; h.scale.setScalar(1 + r * (.12 + Math.sin(T * 30) * .03)); if (r) h.rotation.x = -r * .45; } };
}
function elephant(g) {
  const C = 0xa7bed3, Pk = 0xf5b6c8;
  for (const [x, z] of [[-.45, .5], [.45, .5], [-.45, -.5], [.45, -.5]]) part(g, CYL, C, [.26, .6, .26], [x, .3, z]);
  part(g, SPH, C, [.85, .68, .95], [0, 1, 0]); const tail = grp(g, 0, 1.05, -.9); part(tail, CYL, C, [.04, .4, .04], [0, -.1, -.1], [-.5, 0, 0]);
  const h = grp(g, 0, 1.62, .82); part(h, SPH, C, [.62, .58, .55]);
  for (const s of [-1, 1]) { part(h, SPH, C, [.48, .52, .08], [s * .66, .05, -.12], [0, -s * .4, 0]); part(h, SPH, Pk, [.35, .39, .05], [s * .63, .03, -.06], [0, -s * .4, 0], flat); }
  const tr = grp(h, 0, -.12, .46);
  [[0, 0, 0, .2], [0, -.2, .1, .17], [0, -.38, .16, .15], [0, -.54, .2, .13], [0, -.68, .24, .12]].forEach(([x, y, z, r]) => part(tr, SPH, C, [r, r, r], [x, y, z]));
  cheeks(h, .38, -.12, .39);
  return { head: h, eyes: eyes(h, .22, .14, .49), tail, h: 2.4, mouth: [0, -.7, .35], spout: () => tr.localToWorld(new V3(0, -.72, .28)),
    extra: (T, a, u) => { tr.rotation.x = a && a.type !== 'eat' ? -Math.sin(u * PI) * 1.5 : Math.sin(T * 1.6) * .12; } };
}
function giraffe(g) {
  const C = 0xf8d24c, S = 0xd08a3a, K = 0x7a4b2a;
  for (const [x, z] of [[-.28, .42], [.28, .42], [-.28, -.42], [.28, -.42]]) { part(g, CYL, C, [.1, 1.3, .1], [x, .65, z]); part(g, SPH, K, [.12, .08, .12], [x, .04, z]); }
  part(g, SPH, C, [.55, .48, .78], [0, 1.5, 0]);
  for (const s of [-1, 1]) for (const [y, z] of [[1.6, .25], [1.45, -.2], [1.75, -.05], [1.38, .5]]) part(g, SPH, S, [.03, .11, .14], [s * ez(.78, .48, .55, z, y - 1.5), y, z], 0, flat);
  const neck = part(g, CYL, C, [.17, 1.7, .17], [0, 2.45, .62], [.3, 0, 0]);
  for (const s of [-1, 1]) for (const [y, z] of [[2.3, .57], [2.85, .74]]) part(g, SPH, S, [.03, .1, .12], [s * .165, y, z], 0, flat);
  const tail = grp(g, 0, 1.55, -.76); part(tail, CYL, C, [.03, .5, .03], [0, -.2, -.05]); part(tail, SPH, K, [.07, .12, .07], [0, -.47, -.05]);
  const h = grp(g, 0, 3.42, .92); part(h, SPH, C, [.34, .32, .42]); part(h, SPH, 0xfbe7a6, [.26, .2, .22], [0, -.1, .32]);
  for (const s of [-1, 1]) { part(h, CYL, C, [.04, .22, .04], [s * .13, .36, -.05]); part(h, SPH, K, [.07, .07, .07], [s * .13, .48, -.05]); part(h, SPH, C, [.15, .06, .08], [s * .34, .15, -.1], [0, 0, s * .4]); }
  cheeks(h, .24, -.06, .29);
  const ax = new V3(0, Math.cos(.3), Math.sin(.3));
  return { head: h, eyes: eyes(h, .17, .1, .34, .085), tail, h: 3.9, mouth: [0, -.18, .52],
    extra: (T, a, u) => { const k = a && a.type === 'trick' ? Math.min(1, Math.sin(u * PI) * 1.6) * .22 : 0;
      neck.scale.y = 1.7 * (1 + k); neck.position.set(0, 2.45, .62).addScaledVector(ax, .85 * k); h.position.set(0, 3.42, .92).addScaledVector(ax, 1.7 * k); } };
}
function panda(g) {
  const W = 0xfbfbf5, K = 0x2a2b33;
  for (const z of [.3, -.25]) for (const s of [-1, 1]) part(g, SPH, K, [.2, .22, .24], [s * .32, .18, z]);
  part(g, SPH, W, [.62, .66, .58], [0, .82, 0]);
  const arms = [-1, 1].map(s => { const a = grp(g, s * .5, 1.2, .18); part(a, SPH, K, [.17, .32, .17], [0, -.25, 0]); a.rotation.z = s * .5; return a; });
  const h = grp(g, 0, 1.76, .12); part(h, SPH, W, [.6, .54, .52]);
  for (const s of [-1, 1]) { part(h, SPH, K, [.18, .18, .12], [s * .42, .44, 0]); part(h, SPH, K, [.14, .19, .06], [s * .2, .04, .47], [0, 0, s * .6], flat); }
  part(h, SPH, K, [.08, .055, .05], [0, -.12, .5], 0, flat); smile(h, -.2, .47, K); cheeks(h, .36, -.14, .38);
  return { head: h, eyes: eyes(h, .2, .06, .52, .07, true), h: 2.4, mouth: [0, -.22, .52],
    extra: (T, a, u) => { const r = a && a.type !== 'eat' ? Math.sin(u * PI) * 2 : 0; arms.forEach((m, k) => m.rotation.z = (k ? 1 : -1) * (.5 + r)); } };
}
function monkey(g) {
  const B = 0x9a6236, F = 0xf6d2a2;
  part(g, SPH, B, [.45, .55, .42], [0, .85, 0]); part(g, SPH, F, [.32, .4, .2], [0, .82, .27], 0, { t: .02 });
  for (const s of [-1, 1]) { part(g, CYL, B, [.12, .38, .12], [s * .2, .25, .05]); part(g, SPH, F, [.13, .07, .18], [s * .2, .05, .12]); }
  const arms = [-1, 1].map(s => { const a = grp(g, s * .4, 1.18, 0); part(a, CYL, B, [.09, .55, .09], [0, -.27, 0]); part(a, SPH, F, [.11, .11, .11], [0, -.56, 0]); a.rotation.z = s * .25; return a; });
  const tail = grp(g, 0, .65, -.42); part(tail, TAIL, B, [1, 1, 1], [0, 0, -.2], [0, PI / 2, 0]);
  const h = grp(g, 0, 1.65, .08); part(h, SPH, B, [.48, .45, .42]);
  for (const s of [-1, 1]) { part(h, SPH, F, [.17, .2, .1], [s * .14, .05, .33], 0, { t: .015 }); part(h, SPH, B, [.17, .17, .07], [s * .5, .02, 0]); part(h, SPH, F, [.1, .1, .05], [s * .5, .02, .04], 0, flat); }
  part(h, SPH, F, [.28, .18, .18], [0, -.14, .3], 0, { t: .015 }); smile(h, -.2, .47);
  return { head: h, eyes: eyes(h, .14, .07, .42, .085), tail, h: 2.2, mouth: [0, -.2, .5],
    extra: (T, a, u) => {
      if (a && a.type === 'trick') { arms.forEach((m, k) => { m.rotation.x = -1.2; m.rotation.z = (k ? -1 : 1) * (.55 + Math.sin(T * 16) * .3); }); return; }
      const r = a && a.type !== 'eat' ? Math.sin(u * PI) * 2.4 : Math.sin(T * 2) * .08; arms.forEach((m, k) => { m.rotation.x = 0; m.rotation.z = (k ? 1 : -1) * (.25 + r); }); } };
}
function penguin(g) {
  const N = 0x2f4370, W = 0xffffff, O = 0xffa33a;
  part(g, SPH, N, [.55, .72, .5], [0, .8, 0]); part(g, SPH, W, [.42, .58, .3], [0, .74, .24], 0, { t: .015 });
  for (const s of [-1, 1]) part(g, SPH, O, [.16, .06, .24], [s * .2, .05, .24]);
  const fl = [-1, 1].map(s => { const a = grp(g, s * .5, 1.12, 0); part(a, SPH, N, [.1, .38, .2], [0, -.3, 0]); return a; });
  const h = grp(g, 0, 1.62, .05); part(h, SPH, N, [.46, .43, .43]); for (const s of [-1, 1]) part(h, SPH, W, [.2, .24, .12], [s * .14, 0, .3], 0, flat);
  part(h, CONE, O, [.09, .2, .09], [0, -.1, .5], [PI / 2, 0, 0], { t: .015 }); cheeks(h, .27, -.1, .34);
  return { head: h, eyes: eyes(h, .14, .03, .42, .08), h: 2.2, mouth: [0, -.1, .55],
    extra: (T, a) => { const f = a ? .3 + Math.sin(T * 28) * .7 : .3 + Math.sin(T * 2) * .05; fl.forEach((m, k) => m.rotation.z = (k ? 1 : -1) * f); } };
}
function rabbit(g) {
  const W = 0xfdfbf7, Pk = 0xffb3c7;
  part(g, SPH, W, [.48, .5, .55], [0, .6, 0]);
  for (const s of [-1, 1]) { part(g, SPH, W, [.15, .1, .28], [s * .24, .08, .28]); part(g, SPH, W, [.1, .15, .1], [s * .17, .38, .46]); }
  const tail = grp(g, 0, .6, -.55); part(tail, SPH, W, [.17, .17, .17]);
  const h = grp(g, 0, 1.25, .28); part(h, SPH, W, [.44, .42, .4]);
  const ears = [-1, 1].map(s => { const e = grp(h, s * .17, .32, -.02); part(e, SPH, W, [.11, .45, .08], [0, .4, 0]); part(e, SPH, Pk, [.065, .34, .04], [0, .4, .05], 0, flat); e.rotation.z = -s * .15; return e; });
  part(h, SPH, Pk, [.06, .045, .04], [0, -.06, .4], 0, flat); part(h, BOX, W, [.07, .07, .02], [0, -.17, .39], 0, { t: .012 }); cheeks(h, .28, -.1, .3);
  return { head: h, eyes: eyes(h, .17, .08, .36, .085), tail, h: 2.2, mouth: [0, -.14, .45],
    extra: (T, a) => { const w = a ? Math.sin(T * 18) * .35 : Math.sin(T * 1.7) * .06; ears.forEach((e, k) => e.rotation.x = k ? w : -w); } };
}
function hippo(g) {
  const H = 0xb59fdc, Mz = 0xd9c6f2;
  for (const [x, z] of [[-.45, .5], [.45, .5], [-.45, -.5], [.45, -.5]]) part(g, CYL, H, [.22, .4, .22], [x, .2, z]);
  part(g, SPH, H, [.85, .62, 1], [0, .78, 0]); const tail = grp(g, 0, .85, -.98); part(tail, CYL, H, [.04, .25, .04], [0, -.08, 0]);
  const h = grp(g, 0, 1.25, .95); part(h, SPH, H, [.5, .42, .45]);
  const jaw = grp(h, 0, -.15, .1); part(jaw, SPH, Mz, [.5, .32, .38], [0, 0, .28]);
  // 打哈欠时上嘴唇抬起来，露出下巴、嘴巴里和舌头
  part(h, SPH, Mz, [.38, .15, .32], [0, -.33, .42], 0, { t: .015 }); part(h, SPH, 0x8a3b52, [.32, .1, .28], [0, -.22, .44], 0, flat); part(h, SPH, 0xff8fa8, [.2, .05, .18], [0, -.24, .5], 0, flat);
  for (const s of [-1, 1]) { part(h, SPH, H, [.14, .14, .12], [s * .2, .32, .15]); part(h, SPH, H, [.08, .11, .05], [s * .33, .4, -.05]); part(jaw, SPH, 0x5a3d6b, [.05, .04, .03], [s * .14, .17, .62], 0, flat); }
  smile(jaw, -.15, .62); cheeks(h, .36, -.12, .6);
  return { head: h, eyes: eyes(h, .2, .36, .25, .075), tail, h: 1.9, mouth: [0, -.25, .8],
    extra: (T, a, u) => { const y = a && a.type === 'trick' ? Math.min(1, Math.sin(u * PI) * 1.6) : 0; jaw.rotation.x = y ? -y * .75 : a && a.type !== 'eat' ? Math.sin(u * PI) * .5 : 0; if (y) h.rotation.x = -y * .3; } };
}

function tiger(g) {
  const C = 0xff9a3c, W = 0xfff4e6, K = 0x3a2a2a;
  for (const [x, z] of [[-.3, .42], [.3, .42], [-.3, -.42], [.3, -.42]]) { part(g, CYL, C, [.15, .52, .15], [x, .27, z]); part(g, SPH, W, [.16, .09, .19], [x, .05, z + .05]); }
  part(g, SPH, C, [.6, .52, .8], [0, .82, 0]);
  // 身上的条纹：两侧竖条 + 背上横条
  for (const z of [.4, .12, -.16, -.44]) {
    for (const s of [-1, 1]) part(g, SPH, K, [.03, .2, .06], [s * ez(.8, .52, .6, z, .08) * .99, .9, z], [0, 0, s * .15], flat);
    part(g, SPH, K, [.26, .03, .06], [0, .82 + .52 * Math.sqrt(1 - (z / .8) ** 2) * .99, z], 0, flat);
  }
  const tail = grp(g, 0, .9, -.75); part(tail, CYL, C, [.05, .6, .05], [0, .15, -.2], [-.9, 0, 0]); part(tail, SPH, K, [.09, .09, .09], [0, .38, -.46]);
  const h = grp(g, 0, 1.38, .66); part(h, SPH, C, [.52, .48, .46]);
  for (const s of [-1, 1]) {
    part(h, SPH, C, [.14, .14, .09], [s * .33, .38, 0]); part(h, SPH, W, [.08, .08, .05], [s * .33, .38, .06], 0, flat);
    part(h, SPH, K, [.03, .1, .03], [s * .12, .31, ez(.52, .48, .46, .12, .31)], [0, 0, s * .2], flat);
    for (const y of [.08, -.08]) part(h, SPH, K, [.1, .025, .03], [s * .42, y, ez(.52, .48, .46, .42, y) + .01], [0, s * .9, 0], flat);
  }
  part(h, SPH, K, [.03, .12, .03], [0, .36, ez(.52, .48, .46, 0, .36)], 0, flat);
  part(h, SPH, W, [.3, .2, .2], [0, -.15, .33]); part(h, SPH, 0xd9667a, [.08, .055, .05], [0, -.06, .51], 0, { t: .015 });
  cheeks(h, .3, -.1, .37);
  return { head: h, eyes: eyes(h, .18, .1, .43), tail, h: 2, mouth: [0, -.25, .45] };
}
function zebra(g) {
  const W = 0xffffff, K = 0x2b2b35, Gr = 0x9a9aa6;
  const legs = [[-.25, .45], [.25, .45], [-.25, -.45], [.25, -.45]].map(([x, z]) => { const l = grp(g, x, .95, z); part(l, CYL, W, [.11, .9, .11], [0, -.45, 0]); part(l, CYL, K, [.12, .12, .12], [0, -.88, 0]); return l; });
  part(g, SPH, W, [.5, .45, .8], [0, 1.15, 0]);
  for (const z of [.5, .25, 0, -.25, -.5]) {
    for (const s of [-1, 1]) part(g, SPH, K, [.03, .3, .06], [s * ez(.8, .45, .5, z, 0) * .99, 1.15, z], [0, 0, s * .1], flat);
    part(g, SPH, K, [.2, .03, .06], [0, 1.15 + .45 * Math.sqrt(1 - (z / .8) ** 2) * .99, z], 0, flat);
  }
  part(g, CYL, W, [.16, .8, .16], [0, 1.72, .78], [.5, 0, 0]);
  for (let k = 0; k <= 5; k++) { const f = k / 5; part(g, SPH, K, [.06, .1, .07], [0, 1.37 + f * .7 + .48 * .14, .59 + f * .38 - .88 * .14], [.5, 0, 0], { t: .015 }); }
  const tail = grp(g, 0, 1.25, -.8); part(tail, CYL, W, [.03, .5, .03], [0, -.2, -.05]); part(tail, SPH, K, [.07, .14, .07], [0, -.47, -.05]);
  const h = grp(g, 0, 2.2, 1.05); part(h, SPH, W, [.28, .3, .3]);
  part(h, SPH, Gr, [.2, .17, .2], [0, -.16, .3], 0, { t: .015 });
  for (const s of [-1, 1]) {
    part(h, CONE, W, [.07, .2, .07], [s * .14, .33, -.05], [0, 0, -s * .2]);
    part(h, SPH, K, [.025, .02, .02], [s * .08, -.1, .53], 0, flat);
    part(h, SPH, K, [.03, .1, .03], [s * .08, .17, ez(.28, .3, .3, .08, .17)], 0, flat);
  }
  part(h, SPH, K, [.05, .12, .06], [0, .3, .02], [-.3, 0, 0], { t: .015 }); smile(h, -.24, .46, 0x1d1d2b);
  return { head: h, eyes: eyes(h, .18, .06, .21, .075), tail, h: 2.7, mouth: [0, -.25, .52],
    extra: (T, a) => { const run = a && a.type === 'trick'; legs.forEach((l, k) => l.rotation.x = run ? Math.sin(T * 20 + (k % 3 ? PI : 0)) * .6 : 0); } };
}
function kangaroo(g) {
  const C = 0xc98b5a, L = 0xf0d1a8, D = 0x6b3a22;
  for (const s of [-1, 1]) { part(g, SPH, C, [.14, .09, .4], [s * .2, .07, .2]); part(g, SPH, C, [.24, .32, .32], [s * .25, .42, -.05]); }
  part(g, SPH, C, [.42, .62, .38], [0, 1, 0], [-.12, 0, 0]);
  part(g, SPH, L, [.3, .45, .2], [0, .98, .2], 0, { t: .015 });
  const joey = grp(g, 0, .78, .3);   // 口袋里的小宝宝
  part(joey, SPH, C, [.13, .12, .12]); for (const s of [-1, 1]) part(joey, SPH, C, [.04, .09, .03], [s * .07, .12, -.02], [0, 0, -s * .3]);
  part(joey, SPH, D, [.03, .022, .02], [0, -.02, .12], 0, flat); eyes(joey, .05, .03, .1, .03);
  part(g, SPH, L, [.3, .15, .15], [0, .7, .3]);   // 口袋边
  const arms = [-1, 1].map(s => { const a = grp(g, s * .3, 1.22, .2); part(a, CYL, C, [.06, .34, .06], [0, -.15, .06], [.5, 0, 0]); part(a, SPH, C, [.07, .07, .07], [0, -.3, .15]); return a; });
  const tail = grp(g, 0, .55, -.3); part(tail, CONE, C, [.15, 1.1, .15], [0, -.18, -.52], [-1.9, 0, 0]);
  const h = grp(g, 0, 1.8, .1); part(h, SPH, C, [.3, .3, .3]);
  part(h, SPH, C, [.18, .15, .24], [0, -.08, .25]); part(h, SPH, D, [.06, .045, .04], [0, -.02, .48], 0, { t: .015 });
  for (const s of [-1, 1]) { const e = grp(h, s * .15, .3, -.05); e.rotation.z = -s * .25; part(e, SPH, C, [.08, .24, .05], [0, .1, 0]); part(e, SPH, L, [.045, .17, .02], [0, .1, .035], 0, flat); }
  smile(h, -.16, .44); cheeks(h, .2, -.06, .25);
  return { head: h, eyes: eyes(h, .13, .07, .27, .07), tail, h: 2.3, mouth: [0, -.12, .45],
    extra: (T, a, u) => {
      const t = a && a.type === 'trick', w = a && a.type !== 'eat' ? Math.sin(u * PI) : 0;
      arms.forEach((m, k) => m.rotation.x = -w * 1.2 + (t ? Math.sin(T * 14 + k) * .3 : 0));
      joey.position.y = .78 + (t ? Math.min(1, Math.sin(u * PI) * 2) * .2 : Math.max(0, Math.sin(T * .7)) * .03);
    } };
}
function peacock(g) {
  const B = 0x2f6fd6, G = 0x2fa86a, Gd = 0x1f7a4d, O = 0xffa33a, E = 0x1d3c8a, Y = 0xffd23f;
  const fan = grp(g, 0, .85, -.35), N = 9;
  const feathers = [...Array(N)].map(() => {
    const f = grp(fan); part(f, CYL, Gd, [.015, 1.4, .015], [0, .7, 0], 0, flat);
    part(f, SPH, G, [.17, .42, .03], [0, 1.05, 0], 0, { t: .015 });
    part(f, SPH, Y, [.085, .1, .02], [0, 1.2, .022], 0, flat); part(f, SPH, E, [.05, .065, .02], [0, 1.2, .036], 0, flat);
    return f;
  });
  for (const s of [-1, 1]) { part(g, CYL, O, [.05, .45, .05], [s * .15, .25, 0]); part(g, SPH, O, [.1, .04, .14], [s * .15, .03, .06]); part(g, SPH, 0x9b7b55, [.1, .26, .36], [s * .32, .77, -.05]); }
  part(g, SPH, B, [.38, .42, .48], [0, .75, 0]);
  part(g, CYL, B, [.12, .55, .12], [0, 1.2, .18], [.25, 0, 0]);
  const h = grp(g, 0, 1.55, .28); part(h, SPH, B, [.2, .2, .22]);
  for (const s of [-1, 1]) part(h, SPH, 0xffffff, [.04, .06, .03], [s * .12, .05, .14], [0, s * .6, 0], flat);
  part(h, CONE, 0xf2c46a, [.05, .14, .05], [0, -.03, .26], [PI / 2, 0, 0], { t: .015 });
  for (const k of [-1, 0, 1]) { part(h, CYL, B, [.012, .22, .012], [k * .05, .3, -.02], [0, 0, -k * .3], flat); part(h, SPH, B, [.04, .04, .04], [k * .09, .41, -.02], 0, { t: .012 }); }
  let open = 0;
  return { head: h, eyes: eyes(h, .1, .05, .17, .05), h: 2.1, mouth: [0, -.03, .36],
    extra: (T, a, u) => {
      const want = a && a.type === 'trick' && u < .88 ? 1 : 0; open += (want - open) * .12;
      fan.rotation.x = -1.35 + open * 1.15;
      feathers.forEach((f, k) => f.rotation.z = (k - (N - 1) / 2) / ((N - 1) / 2) * (.18 + open * 1.2) + (open > .5 ? Math.sin(T * 9 + k) * .03 : 0));
    } };
}

function capybara(g) {
  const C = 0xa87b4f, D = 0x7a5534, N = 0x3a2a22, O = 0xffa033;
  for (const [x, z] of [[-.32, .45], [.32, .45], [-.32, -.45], [.32, -.45]]) { part(g, CYL, C, [.15, .42, .15], [x, .22, z]); part(g, SPH, D, [.15, .07, .18], [x, .03, z + .04]); }
  part(g, SPH, C, [.62, .55, .92], [0, .78, 0]);
  const h = grp(g, 0, 1.22, .78); part(h, SPH, C, [.4, .4, .5]);
  part(h, SPH, C, [.36, .32, .34], [0, -.06, .36]);   // 方方的大鼻头
  part(h, SPH, D, [.18, .06, .09], [0, .04, .62], [-.3, 0, 0], flat);
  for (const s of [-1, 1]) { part(h, SPH, N, [.04, .03, .02], [s * .1, .02, .68], 0, flat); part(h, SPH, D, [.09, .07, .06], [s * .27, .33, -.12]); }
  smile(h, -.2, .66, N); cheeks(h, .3, -.05, .33);
  const ey = eyes(h, .24, .16, ez(.4, .4, .5, .24, .16), .055);
  // 头顶的小橘子：泡温泉时一颠一颠
  const ora = grp(h, 0, .52, -.02); part(ora, SPH, O, [.17, .15, .17], 0, 0, { t: .015 });
  part(ora, CYL, 0x5a3b20, [.015, .06, .015], [0, .16, 0], 0, flat); part(ora, SPH, 0x5cc84a, [.08, .025, .05], [.06, .18, 0], [0, 0, -.4]);
  return { head: h, eyes: ey, h: 1.9, mouth: [0, -.22, .7],
    extra: (T, a, u) => {
      const r = a && a.type === 'trick' ? Math.min(1, Math.sin(u * PI) * 2) : 0;
      if (r > .3) ey.forEach(e => e.scale.y = .12);   // 舒服得眯起眼睛
      ora.position.y = .52 + Math.abs(Math.sin(T * 6)) * .12 * r; ora.rotation.z = Math.sin(T * 6) * .2 * r;
      if (r) h.rotation.x = -r * .25;
    } };
}

/* ---------- 食物 ---------- */
const FOODS = {
  鸡腿: g => { part(g, SPH, 0xc8763a, [.3, .24, .24], [.08, 0, 0]); part(g, CYL, 0xfff8ec, [.06, .35, .06], [-.3, 0, 0], [0, 0, PI / 2]); for (const y of [.05, -.05]) part(g, SPH, 0xfff8ec, [.08, .08, .08], [-.48, y, 0]); },
  苹果: g => { part(g, SPH, 0xff4d4d, [.32, .3, .32]); part(g, CYL, 0x7a4b2a, [.025, .14, .025], [0, .33, 0]); part(g, SPH, 0x5bc24a, [.12, .04, .07], [.1, .36, 0], [0, 0, .5]); },
  树叶: g => { part(g, CYL, 0x8a5a2b, [.025, .7, .025], 0, [0, 0, .3]); for (const [x, y, r] of [[-.15, .15, .6], [.15, 0, -.6], [-.1, -.18, .6], [.12, .25, -.5]]) part(g, SPH, 0x5cc84a, [.17, .07, .11], [x, y, 0], [0, 0, r]); },
  竹子: g => { for (let i = 0; i < 3; i++) { part(g, CYL, 0x7bd05a, [.07, .24, .07], [0, i * .26 - .26, 0]); part(g, CYL, 0x4f9a36, [.08, .03, .08], [0, i * .26 - .13, 0], 0, flat); } part(g, SPH, 0x5cc84a, [.16, .04, .07], [.14, .3, 0], [0, 0, -.5]); },
  香蕉: g => { part(g, BAN, 0xffd93b, [1, 1, 1], 0, [0, 0, -.6]); },
  小鱼: g => { part(g, SPH, 0x58b6f0, [.32, .2, .12]); part(g, CONE, 0x58b6f0, [.14, .2, .05], [-.4, 0, 0], [0, 0, -PI / 2]); part(g, SPH, 0x1d1d2b, [.04, .04, .03], [.18, .05, .1], 0, flat); },
  胡萝卜: g => { part(g, CONE, 0xff8c2a, [.13, .55, .13], 0, [PI, 0, 0]); for (const r of [-.35, 0, .35]) part(g, SPH, 0x5cc84a, [.04, .15, .04], [r * .25, .38, 0], [0, 0, r]); },
  西瓜: g => { part(g, SPH, 0x4cb04a, [.34, .3, .34]); for (const r of [0, 1.05, 2.1]) part(g, SPH, 0x2e7d32, [.345, .302, .06], 0, [0, r, 0], flat); },
  牛排: g => { part(g, SPH, 0xb5563a, [.36, .1, .26], 0, [0, 0, .2]); part(g, SPH, 0xffe9d6, [.37, .07, .27], [0, -.02, 0], [0, 0, .2], flat); part(g, CYL, 0xfff8ec, [.05, .3, .05], [.38, .08, 0], [0, 0, PI / 2 + .2]); part(g, SPH, 0xfff8ec, [.07, .07, .07], [.54, .11, 0]); },
  青草: g => { for (let k = 0; k < 7; k++) { const a = (k - 3) * .22; part(g, CONE, k % 2 ? 0x5cc84a : 0x7bd05a, [.06, .6, .04], [Math.sin(a) * .25, .05, 0], [0, 0, -a]); } part(g, CYL, 0xd9a35a, [.13, .08, .13], [0, -.2, 0]); },
  玉米: g => { part(g, SPH, 0xffd23f, [.15, .36, .15], 0, 0, { t: .02 }); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) part(g, SPH, 0xffe680, [.04, .04, .02], [s * .07, -.22 + k * .11, .13], 0, flat); for (const s of [-1, 1]) part(g, SPH, 0x6fd35c, [.08, .3, .05], [s * .13, -.12, 0], [0, 0, s * .35]); },
  橘子: g => { part(g, SPH, 0xffa033, [.3, .27, .3], 0, 0, { t: .02 }); part(g, CYL, 0x7a4b2a, [.025, .1, .025], [0, .3, 0]); part(g, SPH, 0x5cc84a, [.13, .04, .07], [.1, .32, 0], [0, 0, -.4]); },
  葡萄: g => { for (const [x, y] of [[-.15, .15], [0, .17], [.15, .15], [-.08, 0], [.08, 0], [0, -.15], [-.18, -.01], [.18, -.01]]) part(g, SPH, 0x8e5bd6, [.1, .1, .1], [x, y, 0], 0, { t: .015 }); part(g, CYL, 0x7a4b2a, [.02, .14, .02], [0, .32, 0]); part(g, SPH, 0x5cc84a, [.12, .04, .07], [.1, .34, 0], [0, 0, -.4]); },
};

// trick：每只动物的拿手绝活（台词 + 身体动作 tm + 时长 td + 音效 ts）
const ANIMALS = [
  { name: '小狮子', say: '嗷呜！我是小狮子！', food: '鸡腿', pad: 0xf1d79c, b: lion, deco: 'rock', c: '#f7b045', snd: 'roar', trick: '嗷呜——我是森林之王！', tm: 'roar', td: 1.6, ts: 'roar' },
  { name: '大象', say: '我是大象，长长的鼻子！', food: '苹果', pad: 0xe9d6a6, b: elephant, deco: 'pool', c: '#a7bed3', snd: 'trumpet', trick: '看我用鼻子喷水，哗啦啦！', tm: 'spray', td: 2.2, ts: 'trumpet' },
  { name: '长颈鹿', say: '我是长颈鹿，脖子长长！', food: '树叶', pad: 0xc4e68e, b: giraffe, deco: 'tree', c: '#f8d24c', snd: 'giggle', trick: '我的脖子伸呀伸，伸得高高的！', tm: 'stretch', td: 2, ts: 'boing' },
  { name: '大熊猫', say: '我是大熊猫，圆滚滚！', food: '竹子', pad: 0xaadf8c, b: panda, deco: 'bamboo', c: '#4a4b55', snd: 'giggle', trick: '看我翻个跟头，骨碌碌！', tm: 'roll', td: 1.3, ts: 'boing' },
  { name: '小猴子', say: '吱吱吱，我是小猴子！', food: '香蕉', pad: 0xcbe88e, b: monkey, deco: 'palm', c: '#9a6236', snd: 'monkey', trick: '拍拍手，跳一跳，吱吱吱！', tm: 'clap', td: 1.8, ts: 'monkey' },
  { name: '小企鹅', say: '我是小企鹅，摇摇摆摆！', food: '小鱼', pad: 0xdaf3ff, b: penguin, deco: 'ice', c: '#2f4370', snd: 'squeak', trick: '肚皮贴地，滑呀滑！', tm: 'slide', td: 2, ts: 'whoosh' },
  { name: '小白兔', say: '我是小白兔，蹦蹦跳跳！', food: '胡萝卜', pad: 0xbde89e, b: rabbit, deco: 'carrot', c: '#ff9eb5', snd: 'boing', trick: '一二三，跳高高！', tm: 'hop3', td: 1.5, ts: 'boing' },
  { name: '河马', say: '我是河马，嘴巴大大！', food: '西瓜', pad: 0xe7dba8, b: hippo, deco: 'pond', c: '#b59fdc', snd: 'yawn', trick: '啊——打个大大的哈欠！', tm: 'yawn', td: 2.2, ts: 'yawn' },
  { name: '小老虎', say: '嗷！我是小老虎，身上有花纹！', food: '牛排', pad: 0xe9d99a, b: tiger, deco: 'log', c: '#ff9a3c', snd: 'roar', trick: '小老虎扑一扑，嗷！', tm: 'pounce', td: 1.3, ts: 'roar' },
  { name: '斑马', say: '我是斑马，穿着黑白条纹衣！', food: '青草', pad: 0xd3eb9b, b: zebra, deco: 'grass', c: '#55555f', snd: 'neigh', trick: '嗒嗒嗒，斑马跑得快！', tm: 'gallop', td: 1.8, ts: 'neigh' },
  { name: '袋鼠', say: '我是袋鼠，口袋里有宝宝！', food: '玉米', pad: 0xf0dca8, b: kangaroo, deco: 'bush', c: '#c98b5a', snd: 'boing', trick: '袋鼠宝宝探出头，你好呀！', tm: 'hop3', td: 1.8, ts: 'giggle' },
  { name: '孔雀', say: '我是孔雀，尾巴好漂亮！', food: '葡萄', pad: 0xc9ecb0, b: peacock, deco: 'flowers', c: '#2f6fd6', snd: 'chirp', trick: '看，孔雀开屏啦！', tm: 'fan', td: 3, ts: 'chime' },
  { name: '卡皮巴拉', say: '我是卡皮巴拉，慢悠悠，不着急！', food: '橘子', pad: 0xd9e8a0, b: capybara, deco: 'spring', c: '#a87b4f', snd: 'squeak', trick: '头顶小橘子，泡泡温泉，好舒服呀！', tm: 'relax', td: 2.6, ts: 'splash' },
];
const NA = ANIMALS.length;
// 戳动物时依次做的动作：先表演拿手绝活，中间穿插放屁、打喷嚏、摔屁墩这些搞笑动作
const MOVES = ['trick', 'fart', 'jump', 'sneeze', 'flop', 'roll', 'dizzy', 'face', 'hop3', 'hiccup', 'dance', 'spin', 'pounce'];
// 搞笑动作：时长 d、台词 line、音效 s（at 秒后播）
const FUN = {
  fart: { d: 2.4, line: '噗——哎呀，我放了个屁！', s: 'fart', at: .45 },
  sneeze: { d: 1.6, line: '啊……啊……阿嚏！', s: 'sneeze', at: 0 },
  flop: { d: 1.9, line: '哎哟，摔了个屁墩儿！', s: 'boing', at: 0 },
  dizzy: { d: 2.6, line: '转呀转，头好晕呀！', s: 'whoosh', at: 0 },
  face: { d: 2.2, line: '略略略，做个鬼脸！', s: 'giggle', at: .2 },
  hiccup: { d: 2.2, line: '嗝！嗝！我打嗝啦！', s: null },
};
// 帽子：0 不戴，依次换皇冠、生日帽、草帽、墨镜
const HATS = [
  { line: '帽子摘掉啦！' },
  { line: '戴上小皇冠，我是小国王！', b: g => {
    part(g, CYL, 0xffd23f, [.24, .14, .24], [0, .07, 0], 0, { t: .015 });
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; part(g, CONE, 0xffd23f, [.06, .16, .06], [Math.sin(a) * .2, .21, Math.cos(a) * .2], 0, { t: .012 }); part(g, SPH, 0xffe680, [.035, .035, .035], [Math.sin(a) * .2, .3, Math.cos(a) * .2], 0, flat); }
    part(g, SPH, 0xff4d6d, [.05, .05, .025], [0, .07, .24], 0, flat);
  } },
  { line: '戴上生日帽，祝我生日快乐！', b: g => {
    g.rotation.z = .25; part(g, CONE, 0xff6f91, [.2, .5, .2], [0, .25, 0], 0, { t: .015 });
    part(g, CYL, 0xffd23f, [.155, .035, .155], [0, .12, 0], 0, flat); part(g, CYL, 0x6ec6ff, [.085, .035, .085], [0, .3, 0], 0, flat);
    part(g, SPH, 0xffffff, [.075, .075, .075], [0, .52, 0], 0, { t: .012 });
  } },
  { line: '戴上大草帽，去晒太阳啦！', b: g => {
    part(g, CYL, 0xf2d27a, [.46, .03, .46], [0, .02, 0], 0, { t: .015 }); part(g, CYL, 0xf2d27a, [.24, .2, .24], [0, .12, 0], 0, { t: .015 });
    part(g, CYL, 0xff6f91, [.245, .06, .245], [0, .06, 0], 0, flat); part(g, SPH, 0xffffff, [.06, .06, .03], [.17, .07, .17], 0, flat);
  } },
  { line: '戴上墨镜，酷不酷？', glasses: true },
];

export default function createZoo(ctx) {
  const scene = new THREE.Scene(), fx = new Particles(scene), picks = [], rnd = seeded(11);
  const daySky = skyTexture([[0, '#4fc0ff'], [.55, '#9fe0ff'], [1, '#e6fbff']]);
  const nightSky = skyTexture([[0, '#0b1240'], [.6, '#233a7a'], [1, '#4a5fa0']]);
  scene.background = daySky; scene.fog = new THREE.Fog(0xcdf1ff, 50, 120);
  const L = addLights(scene);

  /* ---------- 围栏 / 树 / 装饰 ---------- */
  function fence(root, r) {
    const n = 14, gap = .75, c = 0xffe9c7, pts = [];
    for (let i = 0; i <= n; i++) { const f = gap + (TAU - 2 * gap) * i / n; pts.push([Math.sin(f) * r, Math.cos(f) * r]); }
    pts.forEach(([x, z]) => { part(root, CYL, c, [.09, .7, .09], [x, .45, z]); part(root, SPH, c, [.12, .12, .12], [x, .82, z]); });
    for (let i = 0; i < n; i++) {
      const [x1, z1] = pts[i], [x2, z2] = pts[i + 1], g = grp(root, (x1 + x2) / 2, .58, (z1 + z2) / 2);
      g.rotation.y = Math.atan2(x2 - x1, z2 - z1); part(g, CYL, c, [.05, Math.hypot(x2 - x1, z2 - z1), .05], 0, [PI / 2, 0, 0]);
    }
  }
  const trees = [];
  function tree(par, x, z, s) {
    const g = grp(par, x, 0, z); g.scale.setScalar(s); g.userData = { kind: 'tree', shake: 0 };
    part(g, CYL, 0x9c6b3c, [.28, 2, .28], [0, 1, 0]); part(g, SPH, 0x5cbf4a, [1.4, 1.2, 1.4], [0, 2.6, 0]);
    part(g, SPH, 0x72d35c, [1, .9, 1], [.5, 3.4, .2]); part(g, SPH, 0x4fae45, [.9, .8, .9], [-.5, 3.3, -.3]);
    for (const [ax, ay, az] of [[.9, 2.4, .8], [-.8, 2.9, .7], [.2, 3.1, 1.1]]) part(g, SPH, 0xff5a5a, [.16, .15, .16], [ax, ay, az], 0, { t: .02 });
    trees.push(g); picks.push(g); return g;
  }
  const pool = (r, x, z, sx, sz, c = 0x63c2ee) => { const m = part(r, CYL, c, [sx, .05, sz], [x, .23, z], 0, { t: .05, shadow: false }); m.receiveShadow = true; };
  const DECO = {
    rock: r => part(r, SPH, 0xc9b8a0, [1, .6, .8], [-1.5, .25, -1.2]),
    pool: r => pool(r, 1.5, -1.2, .9, .7),
    tree: r => tree(r, -1.7, -1.3, .75),
    bamboo: r => { for (const [x, z, h] of [[1.5, -1.5, 2.6], [1.9, -1, 2], [1.1, -1.9, 2.2]]) for (let k = 0; k < h / .5; k++) part(r, CYL, 0x7bd05a, [.09, .5, .09], [x, .45 + k * .5, z], 0, { t: .025 }); },
    palm: r => tree(r, 1.7, -1.3, .7),
    ice: r => { pool(r, -.9, -1.3, 1.1, .8, 0x5fb8f0); part(r, BOX, 0xeaf8ff, [.6, .5, .6], [1.5, .45, -1.2], [0, .4, 0]); part(r, BOX, 0xeaf8ff, [.4, .35, .4], [1.9, .38, -.5], [0, .2, 0]); },
    carrot: r => { for (const [x, z] of [[1.4, -1.4], [1.8, -.9], [1, -1.8]]) { part(r, CONE, 0xff8c2a, [.1, .25, .1], [x, .3, z]); part(r, SPH, 0x5cc84a, [.05, .18, .05], [x, .55, z]); } },
    pond: r => pool(r, 0, -1.2, 1.7, 1.1),
    log: r => { part(r, CYL, 0xa0703f, [.35, 1.8, .35], [-1.2, .35, -1.4], [0, .5, PI / 2]); for (const s of [-1, 1]) part(r, CYL, 0xe6c08a, [.3, .02, .3], [-1.2 + s * .78, .35, -1.4 - s * .43], [0, .5, PI / 2], flat); },
    grass: r => { for (const [x, z] of [[1.5, -1.4], [1.9, -.8], [1.1, -1.9], [-1.6, -1.3]]) for (let k = 0; k < 5; k++) { const a = (k - 2) * .3; part(r, CONE, k % 2 ? 0x5cc84a : 0x7bd05a, [.07, .7, .05], [x + Math.sin(a) * .15, .45, z], [0, 0, -a]); } },
    bush: r => { for (const [x, z, s] of [[1.5, -1.3, .55], [1.9, -.6, .4], [-1.6, -1.4, .5]]) { part(r, SPH, 0x5cbf4a, [s, s * .8, s], [x, .3 + s * .5, z]); part(r, SPH, 0xff6f91, [.06, .06, .06], [x + s * .5, .4 + s * .7, z + s * .5], 0, flat); } },
    spring: r => { pool(r, 1.3, -1.3, .85, .7, 0x7fd6e0); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; part(r, SPH, 0xbfb3a3, [.2, .15, .18], [1.3 + Math.cos(a) * .95, .25, -1.3 + Math.sin(a) * .8]); } },
    flowers: r => { for (let k = 0; k < 9; k++) { const a = -2.4 + k * .6, x = Math.sin(a) * 2.1, z = Math.cos(a) * 2.1; part(r, CYL, 0x4caf50, [.03, .4, .03], [x, .4, z], 0, flat); part(r, SPH, [0xff6f91, 0xffc93c, 0xb388ff][k % 3], [.13, .08, .13], [x, .62, z], 0, { t: .015 }); } },
  };

  /* ---------- 地面、动物 ---------- */
  const R = 13.9, RD = 19.2, OUT0 = RD + 2.3;   // 动物场地半径 / 外圈小路半径 / 外圈树木开始的半径
  const ground = part(scene, CYL, 0x8fd16a, [80, 1, 80], [0, -.5, 0], 0, flat); ground.receiveShadow = true; ground.userData.kind = 'ground'; picks.push(ground);
  const plaza = part(scene, CYL, 0xf4e2b6, [5.6, .06, 5.6], [0, .03, 0], 0, flat); plaza.receiveShadow = true; plaza.userData.kind = 'ground'; picks.push(plaza);
  const road = part(scene, TOR(RD, .85), 0xe8cf9a, [1, 1, .06], [0, .04, 0], [PI / 2, 0, 0], flat); road.receiveShadow = true; road.userData.kind = 'ground'; picks.push(road);
  const actors = ANIMALS.map((d, i) => {
    const ang = i / NA * TAU, dir = new V3(Math.sin(ang), 0, Math.cos(ang));
    const path = part(scene, BOX, 0xf4e2b6, [1.7, .06, R - 8.4], [dir.x * (R + 2.6) / 2, .03, dir.z * (R + 2.6) / 2], [0, ang, 0], flat); path.receiveShadow = true; path.userData.kind = 'ground'; picks.push(path);
    const root = grp(scene, dir.x * R, 0, dir.z * R); root.rotation.y = ang; root.userData = { kind: 'actor', i }; picks.push(root);
    const pad = part(root, CYL, d.pad, [3.2, .24, 3.2], [0, .1, 0], 0, { t: .06, shadow: false }); pad.receiveShadow = true;
    fence(root, 3); DECO[d.deco](root);
    const a = grp(root, 0, .22, 0), r = d.b(a);
    return { ...d, ...r, i, ang, dir, root, a, pokes: 0, wake: 0, zt: rnd() * 3 };
  });

  const _box = new THREE.Box3();
  for (const an of actors) {
    const ry = an.root.rotation.y; an.root.rotation.y = 0; an.root.updateMatrixWorld(true);
    _box.setFromObject(an.a); an.box = _box.clone().translate(an.root.position.clone().negate());   // 以场地为原点、动物朝 +z 的包围盒
    an.root.rotation.y = ry; an.root.updateMatrixWorld(true);
    const h = an.head, c0 = h.children.find(o => o.isMesh), [mx, my, mz] = an.mouth;
    an.hTop = an.hatY ?? c0.position.y + c0.scale.y * .88; an.hW = c0.scale.x; an.hZ = c0.position.z;
    an.tongue = part(h, SPH, 0xff7a9a, [.075, .035, .1], [mx, my - .02, mz + .03], [.5, 0, 0], { t: .012 }); an.tongue.visible = false;
    an.hatG = grp(h); an.hatK = 0; an.hatT = 1; an.tk = 0; an.tkCool = 0; an.tkSay = 0;
  }

  // 中央喷泉
  const ftn = grp(scene); ftn.userData.kind = 'fountain'; picks.push(ftn);
  part(ftn, CYL, 0xdcd3c4, [2.1, .55, 2.1], [0, .27, 0], 0, { t: .05 }); part(ftn, CYL, 0x6cc7f0, [1.85, .05, 1.85], [0, .55, 0], 0, flat);
  part(ftn, CYL, 0xdcd3c4, [.25, 1.4, .25], [0, 1.1, 0]); part(ftn, SPH, 0xdcd3c4, [.85, .25, .85], [0, 1.8, 0]); part(ftn, SPH, 0x8fd8f7, [.62, .14, .62], [0, 1.95, 0], 0, flat);
  const drops = [...Array(16)].map((_, k) => { const m = part(scene, SPH, 0x9fe0ff, [.09, .09, .09], 0, 0, flat); m.userData.a = k / 16 * TAU; return m; });
  let ftnBoost = 0;

  // 路灯（夜里亮）
  const bulbs = [0, 3, 6, 10].map(k => {
    const a = (k + .5) / NA * TAU, g = grp(scene, Math.sin(a) * 5, 0, Math.cos(a) * 5); g.userData.kind = 'lamp'; picks.push(g);
    part(g, CYL, 0x3f7d5a, [.09, 2.6, .09], [0, 1.3, 0]); part(g, CYL, 0x3f7d5a, [.22, .1, .22], [0, .05, 0]);
    const b = part(g, SPH, 0xfff1b8, [.3, .3, .3], [0, 2.75, 0], 0, { t: .03 }); part(g, CONE, 0x3f7d5a, [.32, .22, .32], [0, 3.05, 0]);
    const hit = new THREE.Mesh(SPH, HIT); hit.scale.set(.6, 1.8, .6); hit.position.y = 1.6; g.add(hit);
    return b;
  });

  // 外圈树（只种在两个动物之间的方向上，避开特写镜头）/ 远山 / 小花
  for (let k = 0; k < 36; k++) { const a = ((k % NA) + .5) / NA * TAU + (rnd() - .5) * .25, r = OUT0 + rnd() * 10; tree(scene, Math.sin(a) * r, Math.cos(a) * r, .8 + rnd() * .6); }
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + rnd() * .3, r = 55 + rnd() * 10; part(scene, SPH, k % 2 ? 0x7cc46a : 0x8ccf72, [14 + rnd() * 6, 6 + rnd() * 6, 14], [Math.sin(a) * r, 0, Math.cos(a) * r], 0, flat); }
  const PET = [0xff6f91, 0xffc93c, 0xffffff, 0xb388ff, 0x6ec6ff];
  function flowerAt(p, s, big) {
    const g = grp(scene, p.x, 0, p.z), c = PET[(rnd() * PET.length) | 0];
    part(g, CYL, 0x4caf50, [.03, .4, .03], [0, .2, 0], 0, flat);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; part(g, SPH, c, [.1, .05, .1], [Math.cos(a) * .11, .42, Math.sin(a) * .11], 0, big ? { t: .015 } : flat); }
    part(g, SPH, 0xffd23f, [.07, .06, .07], [0, .44, 0], 0, flat); g.scale.setScalar(s); return g;
  }
  for (let k = 0; k < 80; k++) { const a = rnd() * TAU, r = OUT0 - 1 + rnd() * 13; flowerAt(new V3(Math.sin(a) * r, 0, Math.cos(a) * r), .9 + rnd() * .5); }
  const flowers = [], apples = [];

  // 高处的云
  const cloudShape = (g, col = 0xffffff) => [[0, 0, 0, 1.6], [1.4, -.2, 0, 1.1], [-1.4, -.25, 0, 1.15], [.5, .6, .2, 1.1]].forEach(([x, y, z, r]) => part(g, SPH, col, [r, r * .85, r], [x, y, z], 0, { shadow: false, t: .06 }));
  const clouds = [...Array(7)].map((_, k) => { const g = grp(scene); g.userData = { kind: 'cloud', a: k / 7 * TAU, r: 44 + rnd() * 10, h: 15 + rnd() * 7, puff: 0 }; cloudShape(g); g.scale.setScalar(1.4); picks.push(g); return g; });

  // 会下雨的小云朵（带脸），点它 → 下雨 → 开花 → 彩虹
  const rain = grp(scene); rain.userData = { kind: 'raincloud', a: .8, t: 0, puff: 0 }; picks.push(rain);
  cloudShape(rain); const rf = grp(rain, 0, 0, 1.45); const rEyes = eyes(rf, .45, .15, 0, .14); smile(rf, -.25, .02); cheeks(rf, .8, -.15, -.1);
  rain.scale.setScalar(.75);
  const rainbow = grp(scene); rainbow.visible = false;
  const RB = [0xff5a5a, 0xff9f40, 0xffd93b, 0x6fd35c, 0x4fb5ff, 0x9c7bff];
  const rbMats = RB.map((c, k) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, fog: false }); const mesh = new THREE.Mesh(TOR(15 - k * .75, .4, PI), m); mesh.raycast = () => {}; rainbow.add(mesh); return m; });
  let rbT = 0;

  // 气球
  const balloons = [...Array(6)].map((_, k) => {
    const c = [0xff5d73, 0xffc53d, 0x4fc3f7, 0x9c7bff, 0x5bd36a, 0xff8a3d][k], g = grp(scene);
    part(g, SPH, c, [.42, .5, .42]); part(g, CONE, c, [.1, .12, .1], [0, -.52, 0], [PI, 0, 0]); part(g, CYL, 0xffffff, [.012, 1.6, .012], [0, -1.35, 0], 0, flat);
    part(g, SPH, 0xffffff, [.1, .16, .06], [-.18, .18, .34], 0, flat);
    const a = k / 6 * TAU + .4; g.userData = { kind: 'balloon', x: Math.sin(a) * 3.7, z: Math.cos(a) * 3.7, h: 3 + rnd() * 1.5, ph: rnd() * 6, wait: 0, rise: 1 }; picks.push(g); return g;
  });

  // 小火车：沿外圈小路跑，车厢里坐着小黄鸭
  const train = grp(scene); train.userData = { kind: 'train', boost: 0 }; picks.push(train);
  const cars = [];
  {
    const loco = grp(train); cars.push(loco);
    part(loco, BOX, 0x3a6fd8, [1.1, .25, 2.2], [0, .45, 0]);
    part(loco, CYL, 0xff5d5d, [.5, 1.3, .5], [0, 1.05, .35], [PI / 2, 0, 0]);
    part(loco, BOX, 0xffc53d, [1, 1, .9], [0, 1.1, -.65]); part(loco, BOX, 0xff5d5d, [1.2, .12, 1.1], [0, 1.66, -.65]);
    part(loco, CYL, 0x3b3b4a, [.14, .5, .14], [0, 1.6, .7]); part(loco, CONE, 0x3b3b4a, [.26, .2, .26], [0, 1.9, .7], [PI, 0, 0]);
    const face = grp(loco, 0, 1.05, 1.02); part(face, CYL, 0xffe7c2, [.42, .06, .42], 0, [PI / 2, 0, 0], { t: .02 });
    eyes(face, .15, .08, .05, .08); cheeks(face, .26, -.08, .04); smile(face, -.12, .05);
    for (const z of [.65, -.6]) for (const s of [-1, 1]) part(loco, CYL, 0x2b2b38, [.28, .12, .28], [s * .56, .3, z], [0, 0, PI / 2], { t: .02 });
    for (let k = 0; k < 2; k++) {
      const c = grp(train); cars.push(c); const col = k ? 0x6fd35c : 0xff9f40;
      part(c, BOX, col, [1.1, .7, 1.6], [0, .75, 0]); part(c, BOX, 0x3a6fd8, [1.1, .2, 1.8], [0, .35, 0]);
      for (const z of [.5, -.5]) for (const s of [-1, 1]) part(c, CYL, 0x2b2b38, [.24, .12, .24], [s * .56, .3, z], [0, 0, PI / 2], { t: .02 });
      for (const z of [.35, -.35]) { const d = grp(c, 0, 1.25, z); part(d, SPH, 0xffe14d, [.24, .22, .22]); part(d, CONE, 0xff9f40, [.07, .12, .07], [0, -.04, .24], [PI / 2, 0, 0], { t: .015 }); eyes(d, .09, .06, .19, .045); }
    }
  }
  let trainA = 0, trainV = .12;

  // 蝴蝶
  const butterflies = [...Array(7)].map((_, k) => {
    const g = grp(scene), col = [0xff8ac2, 0xffd23f, 0x8fd3ff, 0xb48cff, 0xff9f40, 0x7be08a, 0xff6f91][k];
    part(g, CYL, 0x3b2b2b, [.04, .32, .04], 0, [PI / 2, 0, 0], flat);
    const wings = [-1, 1].map(s => { const w = grp(g); part(w, SPH, col, [.24, .03, .2], [s * .22, 0, .06], 0, { t: .02, shadow: false }); part(w, SPH, col, [.16, .03, .14], [s * .17, 0, -.16], 0, { t: .02, shadow: false }); return w; });
    const hit = new THREE.Mesh(SPH, HIT); hit.scale.setScalar(.8); g.add(hit);
    const a = rnd() * TAU, r = OUT0 + rnd() * 7;
    g.position.set(Math.sin(a) * r, 1.5, Math.cos(a) * r);
    g.userData = { kind: 'butterfly', wings, tgt: g.position.clone(), ph: rnd() * 6, fly: 0 }; picks.push(g); return g;
  });

  // 夜空：星星、月亮、萤火虫
  const starsGeo = new THREE.BufferGeometry(), sp = [];
  for (let k = 0; k < 260; k++) { const a = rnd() * TAU, e = .15 + rnd() * 1.2, r = 85; sp.push(Math.cos(e) * Math.sin(a) * r, Math.sin(e) * r, Math.cos(e) * Math.cos(a) * r); }
  starsGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xfff6c8, size: 1.1, fog: false })); stars.visible = false; scene.add(stars);
  const moon = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })); moon.scale.setScalar(4); moon.position.set(-28, 34, -40); moon.visible = false; scene.add(moon);
  const flies = [...Array(24)].map(() => { const m = new THREE.Mesh(SPH, GLOW(0xd8ff7a)); m.scale.setScalar(.08); m.visible = false; m.raycast = () => {}; const a = rnd() * TAU, r = OUT0 - 1 + rnd() * 9; m.userData = { x: Math.sin(a) * r, z: Math.cos(a) * r, ph: rnd() * 6 }; scene.add(m); return m; });
  let night = false;

  const feeder = new Feeder(scene, fx, picks);
  const headPos = an => an.head.getWorldPosition(new V3()).add(new V3(0, .4, 0));
  function sleepy(an) { return night && an.wake <= 0; }

  // 动物园自己的动作（通用的 jump/spin/dance/shake/eat 在 core.js 的 stepActor 里）
  const DUR = { roll: 1.3, hop3: 1.5, nod: 1.2, pounce: 1.3 };
  const rearPos = an => { const s = Math.random() < .5 ? -1 : 1; return an.root.localToWorld(new V3(s * (an.box.max.x * .8 + Math.random() * .5), (an.box.min.y + an.box.max.y) * .4, an.box.min.z + .35 + Math.random() * .3)); };   // 屁股两侧冒烟，正面镜头也看得到
  const mouthPos = an => an.head.localToWorld(new V3(...an.mouth));
  function moveFx(an, dt, T) {
    const A = an.act, a = an.a; a.rotation.x = 0; a.position.z = 0; an.head.rotation.y = 0; an.tongue.visible = false;
    if (!A) return;
    const u = Math.min(1, A.t / A.dur), ty = A.type === 'trick' ? an.tm : A.type;
    if (ty === 'roll') { a.position.y = an.base + 5 * u * (1 - u); a.rotation.x = ease(u) * TAU; }
    else if (ty === 'hop3') { a.position.y = an.base + Math.abs(Math.sin(u * PI * 3)) * .9; a.rotation.x = Math.sin(u * PI * 6) * .12; }
    else if (ty === 'nod') an.head.rotation.x = Math.sin(u * PI * 4) * .35;
    else if (ty === 'pounce') {   // 先蹲下蓄力，再往前一扑
      if (u < .3) { const q = 1 - Math.sin(u / .3 * PI / 2) * .18; a.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); }
      else { const v = (u - .3) / .7; a.position.y = an.base + 3 * v * (1 - v); a.position.z = Math.sin(v * PI) * 1.1; a.rotation.x = -Math.sin(v * PI) * .3; }
    }
    else if (ty === 'slide') { const k = Math.min(1, Math.sin(u * PI) * 2.5); a.rotation.x = k * 1.2; a.position.y = an.base + k * .25; a.position.z = Math.sin(u * TAU) * .9; }
    else if (ty === 'gallop') { a.position.y = an.base + Math.abs(Math.sin(u * PI * 8)) * .22; a.rotation.x = Math.sin(u * PI * 8) * .08; }
    else if (ty === 'clap') a.position.y = an.base + Math.abs(Math.sin(u * PI * 4)) * .35;
    else if (ty === 'fan') a.rotation.y = Math.sin(u * TAU) * .35;
    else if (ty === 'relax') {   // 泡温泉：身子往下沉一点，冒泡泡
      a.position.y = an.base - Math.min(1, Math.sin(u * PI) * 2) * .12;
      if (Math.random() < dt * 10) fx.burst(an.root.localToWorld(new V3((Math.random() - .5) * 1.6, .9, (Math.random() - .5) * 1.4)), 'bubble', 1, .3);
    }
    else if (ty === 'fart') {
      if (u < .19) { const q = 1 - Math.sin(u / .19 * PI / 2) * .12; a.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); an.eyes?.forEach(e => e.scale.y = .25); }   // 憋一下
      else if (u < .42) { const v = (u - .19) / .23; a.position.y = an.base + Math.sin(v * PI) * .55; a.position.z = Math.sin(v * PI) * .6; }   // 被屁崩得往前一窜
      else { const v = (u - .42) / .58; an.head.rotation.y = Math.sin(Math.min(1, v * 3) * PI / 2) * (v < .8 ? 1 : (1 - v) / .2); a.rotation.z = Math.sin(T * 9) * .05; }   // 回头看看：谁放的屁？
      if (u > .19 && !A.fx) { A.fx = 1; for (let k = 0; k < 10; k++) fx.burst(rearPos(an), 'gas', 1, .5); }
    }
    else if (ty === 'sneeze') {
      if (u < .6) { const v = u / .6; an.head.rotation.x = -v * .45; a.scale.y *= 1 + v * .06; an.eyes?.forEach(e => e.scale.y = 1 - v * .8); }   // 啊……啊……
      else { const v = (u - .6) / .4; an.head.rotation.x = .4 * (1 - v); a.position.z = -Math.sin(Math.min(1, v * 2) * PI) * .45; }   // 阿嚏！
      if (u > .6 && !A.fx) { A.fx = 1; fx.burst(mouthPos(an), 'drop', 10, 1.4); fx.burst(mouthPos(an), 'bubble', 4, 1); }
    }
    else if (ty === 'flop') {   // 蹦起来，一屁股坐在地上
      if (u < .35) a.position.y = an.base + Math.sin(u / .35 * PI) * 1.3;
      else if (u < .88) { a.rotation.x = -.55 * back(Math.min(1, (u - .35) / .08)); const q = 1 - .15 * Math.max(0, 1 - (u - .35) / .12); a.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); an.eyes?.forEach(e => e.scale.y = .2); }
      else a.rotation.x = -.55 * (1 - (u - .88) / .12);
      if (u > .36 && !A.fx) { A.fx = 1; sfx.thud(); fx.burst(headPos(an), 'spark', 8, .8); fx.burst(an.root.localToWorld(new V3(0, .2, an.box.min.z + .2)), 'puff', 3, .5); }
    }
    else if (ty === 'dizzy') {   // 原地转三圈，然后晕乎乎地摇晃，头上转星星
      if (u < .4) a.rotation.y = ease(u / .4) * TAU * 3;
      else {
        const w = 1 - (u - .4) / .6; a.rotation.z = Math.sin(T * 7) * .22 * w; a.rotation.y = Math.sin(T * 3.5) * .3 * w; an.head.rotation.z = Math.sin(T * 7 + 1) * .3 * w;
        an.eyes?.forEach((e, k) => e.scale.y = k ? .25 : 1.3);
        if (Math.random() < dt * 14) { const k = T * 6; fx.burst(headPos(an).add(new V3(Math.cos(k) * .6, .15, Math.sin(k) * .6)), 'spark', 1, .1); }
      }
    }
    else if (ty === 'face') {   // 吐舌头、左右晃脑袋、挤眼睛
      const on = u > .1 && u < .9; an.tongue.visible = on;
      if (on) { an.head.rotation.y = Math.sin(u * PI * 6) * .35; an.tongue.scale.y = .035 * (1 + Math.abs(Math.sin(T * 12)) * .4); an.eyes?.forEach((e, k) => e.scale.y = (Math.sin(u * PI * 6) > 0) === !!k ? .2 : 1.25); }
    }
    else if (ty === 'hiccup') {   // 每隔一会儿“嗝”地一抖
      const k = Math.floor(u * 4), v = u * 4 - k;
      if (v < .25) { const b = Math.sin(v / .25 * PI); a.position.y = an.base + b * .35; a.scale.set(1 - b * .06, 1 + b * .12, 1 - b * .06); an.eyes?.forEach(e => e.scale.y = 1 + b * .5); }
      if (k > (A.fx ?? -1)) { A.fx = k; sfx.hiccup(); fx.burst(mouthPos(an), 'bubble', 1, .3); }
    }
    else if (ty === 'wiggle') { a.rotation.z = Math.sin(u * PI * 6) * .14; an.eyes?.forEach(e => e.scale.y = .25); an.head.rotation.y = Math.sin(u * PI * 4) * .2; }
    else if (ty === 'rofl') {   // 被挠得笑倒在地上打滚
      const v = u < .15 ? back(u / .15) : u > .85 ? 1 - ease((u - .85) / .15) : 1;
      a.rotation.z = v * 1.3 + Math.sin(T * 16) * .12 * v; a.position.y = an.base + v * .25 + Math.abs(Math.sin(T * 16)) * .08 * v;
      an.eyes?.forEach(e => e.scale.y = .2); an.tongue.visible = v > .5;
      if (Math.random() < dt * 6) fx.burst(headPos(an), Math.random() < .5 ? 'heart' : 'note', 1, .6);
    }
    else if (ty === 'shake2') { a.rotation.y = Math.sin(u * PI * 14) * .5 * (1 - u * .5); a.rotation.z = Math.sin(u * PI * 14 + 1) * .12; an.eyes?.forEach(e => e.scale.y = .2); }   // 洗完澡甩水
    else if (ty === 'header') { an.head.rotation.x = -Math.sin(u * PI) * .45; a.position.y = an.base + Math.sin(u * PI) * .22; }   // 用头顶球
    else if (ty === 'roar') a.rotation.x = -Math.sin(u * PI) * .12;
    else if (ty === 'spray' && an.spout && u > .25 && u < .9 && Math.random() < dt * 22) fx.burst(an.spout(), Math.random() < .3 ? 'bubble' : 'drop', 2, .9);
  }

  /* ---------- 互动道具 ---------- */
  let stNow = null, ballN = 0;
  function setHat(an) {
    an.hatK = (an.hatK + 1) % HATS.length; const H = HATS[an.hatK], g = an.hatG;
    while (g.children.length) g.remove(g.children[0]);
    g.rotation.set(0, 0, 0);
    if (H.glasses) {   // 墨镜贴在两只眼睛前面
      g.position.set(0, 0, 0); g.userData.s = 1;
      const [e1, e2] = an.eyes, r = Math.max(.08, (e1.children.at(-2)?.scale.x || .08) * 1.9), y = (e1.position.y + e2.position.y) / 2;
      for (const e of an.eyes) { part(g, SPH, 0x1d1d2b, [r, r * .8, .03], [e.position.x, e.position.y, e.position.z + .05], 0, { t: .012 }); part(g, SPH, 0xffffff, [r * .25, r * .15, .01], [e.position.x - r * .35, e.position.y + r * .35, e.position.z + .085], 0, flat); }
      const dx = Math.abs(e1.position.x - e2.position.x) - r * 1.6; if (dx > 0) part(g, CYL, 0x1d1d2b, [.018, dx, .018], [0, y + r * .2, e1.position.z + .05], [0, 0, PI / 2], flat);
    } else if (H.b) { g.position.set(0, an.hTop, an.hZ); g.userData.s = Math.min(1.8, Math.max(.7, an.hW / .45)); H.b(g); }
    an.hatT = 0; act(an, 'spin', 1, true); sfx[an.hatK ? 'chime' : 'pop'](); speak(H.line); fx.burst(headPos(an), 'star', 8, .6);
  }
  function startBath(an) {
    if (an.bath) return;
    const B = an.box, c = B.getCenter(new V3()), e = B.getSize(new V3()).multiplyScalar(.5), top = B.max.y + .55;
    const sh = grp(an.root, c.x, top, c.z);   // 花洒
    part(sh, CYL, 0xbfe3f5, [.5, .14, .5], 0, 0, { t: .02 }); part(sh, CYL, 0x7fb3d8, [.42, .02, .42], [0, -.08, 0], 0, flat);
    part(sh, CYL, 0xbfe3f5, [.07, .8, .07], [0, .45, 0]); part(sh, SPH, 0xbfe3f5, [.11, .11, .11], [0, .86, 0]); sh.scale.setScalar(.01);
    const foam = grp(an.a, 0, -an.a.position.y, 0), bubbles = [];   // 泡泡跟着动物一起动
    for (let k = 0; k < 30; k++) {
      const d = new V3(Math.random() * 2 - 1, Math.random() * 1.5 - .45, Math.random() * 2 - 1).normalize(), r = .13 + Math.random() * .15;
      const m = part(foam, SPH, 0xf4fbff, [r, r, r], [c.x + d.x * e.x * .85, c.y + d.y * e.y * .8, c.z + d.z * e.z * .85], 0, { t: .012 }); m.scale.setScalar(.001);
      bubbles.push({ m, r, at: .5 + k * .06 });
    }
    an.bath = { t: 0, sh, foam, bubbles, top, c };
    sfx.shower(); speak('洗泡泡澡啦，搓搓搓！');
  }
  function stepBath(an, dt, T) {
    const b = an.bath, t = (b.t += dt);
    b.sh.scale.setScalar(t < 2.6 ? Math.max(.01, back(Math.min(1, t * 3))) : Math.max(.001, 1 - (t - 2.6) * 4)); b.sh.rotation.z = Math.sin(T * 3) * .08;
    if (t > .3 && t < 2.6 && Math.random() < dt * 45) fx.burst(an.root.localToWorld(new V3(b.c.x + (Math.random() - .5) * .8, b.top - .15, b.c.z + (Math.random() - .5) * .8)), 'drop', 1, .4);
    if (t > .6 && t < 2.5 && !an.act) act(an, 'wiggle', .6);
    b.bubbles.forEach((q, k) => {
      if (t > q.at && !q.on) { q.on = 1; if (k % 3 === 0) sfx.bubble(); }
      if (q.on && !q.gone) q.m.scale.setScalar(q.r * back(Math.min(1, (t - q.at) * 4)) * (1 + Math.sin(T * 5 + k) * .05));
      if (t > 2.9 + k * .045 && !q.gone) { q.gone = 1; q.m.visible = false; fx.burst(q.m.getWorldPosition(new V3()), 'bubble', 1, .8); }
    });
    if (t > 2.8 && !b.shook) { b.shook = 1; act(an, 'shake2', 1.4, true); sfx.splash(); speak('甩一甩，干净啦！'); }
    if (b.shook && t < 4.2 && Math.random() < dt * 30) fx.burst(an.root.localToWorld(b.c.clone()), 'drop', 2, 3);
    if (t > 4.4) { an.root.remove(b.sh); an.a.remove(b.foam); fx.burst(headPos(an), 'spark', 12, 1); an.bath = null; }
  }
  const headTop = an => an.head.localToWorld(new V3(0, an.hTop * .6 + .3, an.hZ + an.hW * .8 + .25));   // 球在额头前上方弹，避开顶部的名字气泡
  function throwBall(an) {
    if (an.ball || !stNow) return;
    const g = grp(scene); part(g, SPH, 0xff5a5a, [.3, .3, .3], 0, 0, { t: .02 }); part(g, SPH, 0xffffff, [.302, .302, .1], 0, 0, flat); part(g, SPH, 0x4fa3ff, [.1, .302, .302], 0, 0, flat);
    const fw = stNow.tLook.clone().sub(stNow.tPos).normalize();
    an.ball = { g, t: 0, ph: 'fly', from: stNow.tPos.clone().addScaledVector(fw, 2.2).add(new V3(0, -1.1, 0)), n: 0, bonk: ++ballN % 3 === 0, v: new V3() };
    g.position.copy(an.ball.from); sfx.whoosh();
  }
  function stepBall(an, dt) {
    const b = an.ball, g = b.g; b.t += dt; g.rotation.x += dt * 7; g.rotation.z += dt * 3;
    if (b.ph === 'fly') {
      const u = Math.min(1, b.t / .7); g.position.lerpVectors(b.from, headTop(an), u); g.position.y += Math.sin(u * PI) * 1.3;
      if (u >= 1) {
        b.t = 0; fx.burst(g.position, 'star', 5, .5);
        if (b.bonk) { b.ph = 'fall'; b.v.copy(an.dir).multiplyScalar(1.8).add(new V3(0, 3.5, 0)); act(an, 'dizzy', FUN.dizzy.d, true); sfx.thud(); sfx.boing(); speak('哎哟！砸到头啦！'); }
        else { b.ph = 'juggle'; act(an, 'header', .35, true); sfx.boing(); speak('顶顶顶，我会顶球！'); }
      }
    } else if (b.ph === 'juggle') {   // 用头顶三下
      const k = b.t / .75, n = Math.floor(k); g.position.copy(headTop(an)); g.position.y += Math.sin((k - n) * PI) * .45;
      if (n > b.n) { b.n = n; if (n >= 3) { b.ph = 'fall'; b.t = 0; b.v.copy(an.dir).multiplyScalar(2.4).add(new V3(0, 6.5, 0)); } act(an, 'header', .35, true); sfx.boing(); fx.burst(g.position, 'star', 3, .4); }
    } else {   // 掉到地上弹几下，然后消失
      b.v.y -= 12 * dt; g.position.addScaledVector(b.v, dt);
      if (g.position.y < .3 && b.v.y < 0) { g.position.y = .3; b.v.y *= -.55; b.v.x *= .7; b.v.z *= .7; if (b.v.y > 1) sfx.thud(); }
      if (b.t > 2.4) g.scale.setScalar(Math.max(.001, 1 - (b.t - 2.4) * 3));
      if (b.t > 2.75) { scene.remove(g); fx.burst(g.position, 'spark', 8, .6); an.ball = null; }
    }
  }
  function rub(i, dist, p) {
    const an = actors[i]; an.wake = Math.max(an.wake, 5);
    if (an.act?.type === 'rofl') return;
    an.tk += dist;
    if (an.tk > 2600) { an.tk = 0; act(an, 'rofl', 3.2, true); sfx.laugh(); speak('哈哈哈哈，不要挠啦，笑死我啦！'); return; }
    if (an.tk > 120 && an.tkCool <= 0) {
      an.tkCool = .45; sfx.giggle(); fx.burst(p, Math.random() < .5 ? 'heart' : 'note', 1, .5);
      if (!an.act) act(an, 'wiggle', .6);
      if (an.tkSay <= 0) { an.tkSay = 5; speak('哈哈，好痒呀！'); }
    }
  }

  return {
    id: 'zoo', name: '动物园', music: 'zoo', hello: '欢迎来到动物园！点一点小动物吧！',
    scene, fx, picks, actors,
    cam(mode, theta, i, por, pos, look) {
      if (mode === 'overview') { const r = por ? 40 : 27, h = por ? 27 : 17, o = por ? 0 : 1.5; pos.set(Math.sin(theta) * r, h, Math.cos(theta) * r); look.set(Math.sin(theta) * o, 0, Math.cos(theta) * o); }
      else { const an = actors[i], p = an.root.position, D = (por ? 7.6 : 5.2) + an.h * .75; pos.copy(p).addScaledVector(an.dir, D); pos.y = an.h * .7 + 1.9; look.copy(p); look.y = an.h * .5; }
    },
    homeTheta: i => actors[i].ang,
    tools: [
      { id: 'bath', name: '洗泡泡澡', c: '#4fb4ff', svg: '<svg viewBox="0 0 24 24"><path d="M6 10.5a6 6 0 0112 0z"/><path d="M12 4.5V2.5"/><path d="M8 14v1.5M12 14v3M16 14v1.5M10 19v1.5M14 19v1.5"/></svg>' },
      { id: 'ball', name: '抛球', c: '#ff6b6b', svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 2.5 3 14.5 0 17"/></svg>' },
      { id: 'hat', name: '戴帽子', c: '#b07cff', svg: '<svg viewBox="0 0 24 24"><path d="M3 17.5h18"/><path d="M7 17.5V9.5a5 3 0 0110 0v8"/><path d="M7 14h10"/></svg>' },
    ],
    tool(id, i) {
      const an = actors[i]; an.wake = Math.max(an.wake, 6);
      if (id === 'hat') setHat(an); else if (id === 'bath') startBath(an); else if (id === 'ball') throwBall(an);
    },
    rub,
    onFocus(i) {
      const an = actors[i]; feeder.reset(1.2);
      if (sleepy(an)) { speak(`${an.name}睡着啦，嘘——`); return; }
      sfx[an.snd]?.(); speak(`这是${an.name}！${an.name}想吃${an.food}。`); setTimeout(() => act(an, 'spin'), 350);
    },
    onHome() { feeder.drop(); },
    poke(i) {
      const an = actors[i];
      if (sleepy(an)) { an.wake = 3; act(an, 'shake', .8, true); sfx.yawn(); speak('嘘，我要睡觉啦，晚安！'); return; }
      const mv = MOVES[an.pokes % MOVES.length], tr = mv === 'trick', fn = FUN[mv];
      if (!act(an, mv, tr ? an.td : fn ? fn.d : DUR[mv] || 1.1)) return; an.pokes++;
      if (fn) { if (fn.s) setTimeout(() => sfx[fn.s](), fn.at * 1000); speak(fn.line); return; }
      sfx[tr ? an.ts : an.snd]?.(); speak(tr ? an.trick : an.say); fx.burst(headPos(an), tr ? 'star' : an.pokes % 2 ? 'heart' : 'note', tr ? 12 : 7, tr ? 1 : .6);
    },
    onTap({ o, p, kind }) {
      if (kind === 'food') { if (feeder.feed()) sfx.pop(); }
      else if (kind === 'balloon') { o.visible = false; o.userData.wait = 4; sfx.bang(); fx.burst(o.position, 'star', 14, 1.2); }
      else if (kind === 'tree') {
        o.userData.shake = 1; sfx.thud(); const q = o.localToWorld(new V3(rnd() * 1.6 - .8, 2.8, rnd() * 1.6 - .8)), m = grp(scene, q.x, q.y, q.z);
        part(m, SPH, 0xff4d4d, [.25, .23, .25]); part(m, CYL, 0x7a4b2a, [.02, .12, .02], [0, .26, 0], 0, flat); apples.push({ m, vy: 0, life: 0 });
      }
      else if (kind === 'cloud') { o.userData.puff = 1; sfx.boing(); fx.burst(p, 'star', 8, 1.5); }
      else if (kind === 'raincloud') { const d = rain.userData; if (d.t <= 0) { d.t = 3; d.puff = 1; sfx.splash(); speak('下雨啦，滴答滴答！'); } }
      else if (kind === 'fountain') { ftnBoost = 2; sfx.splash(); fx.burst(new V3(0, 2.4, 0), 'drop', 14, 2); }
      else if (kind === 'lamp') { sfx.ding(); fx.burst(p, 'spark', 8, 1); }
      else if (kind === 'train') { train.userData.boost = 3; sfx.toot(); speak('小火车，呜呜呜！'); fx.burst(cars[0].localToWorld(new V3(0, 2, .7)), 'puff', 6, .6); }
      else if (kind === 'butterfly') { o.userData.fly = 2; sfx.whistle(); fx.burst(o.position, 'spark', 8, 1); }
      else if (kind === 'ground') {
        const f = flowerAt(p, .01, true); f.userData.t = 0; flowers.push(f); if (flowers.length > 40) scene.remove(flowers.shift());
        sfx.pop(); fx.burst(p, 'star', 4, .5);
      }
    },
    attract() { const an = actors[(Math.random() * NA) | 0]; if (!sleepy(an) && act(an, 'jump')) fx.burst(headPos(an), 'spark', 5, .5); },
    celebrate() { actors.forEach((an, k) => setTimeout(() => { an.act = null; act(an, 'spin'); }, k * 120)); rbT = 7; rainbow.visible = true; },
    setNight(on) {
      night = on; scene.background = on ? nightSky : daySky; scene.fog.color.set(on ? 0x223066 : 0xcdf1ff);
      L.hemi.intensity = on ? .7 : 1.6; L.hemi.color.set(on ? 0x8fa2ff : 0xffffff); L.sun.intensity = on ? .7 : 2.4; L.sun.color.set(on ? 0x9fb3ff : 0xfff2d8);
      stars.visible = moon.visible = on; flies.forEach(f => f.visible = on);
      bulbs.forEach(b => b.material = on ? GLOW(0xfff3a0) : M(0xfff1b8));
      actors.forEach(an => { an.sleep = on; an.wake = 0; });
    },
    update(dt, T, st) {
      stNow = st;
      for (const an of actors) {
        if (an.wake > 0) { an.wake -= dt; an.sleep = an.wake <= 0 && night; } else an.sleep = night;
        stepActor(an, dt, T); moveFx(an, dt, T);
        an.tk = Math.max(0, an.tk - dt * 220); an.tkCool -= dt; an.tkSay -= dt;
        if (an.hatT < 1) { an.hatT = Math.min(1, an.hatT + dt * 2.5); an.hatG.scale.setScalar((an.hatG.userData.s || 1) * Math.max(.01, back(an.hatT))); }
        if (an.bath) stepBath(an, dt, T);
        if (an.ball) stepBall(an, dt);
        if (an.sleep && (an.zt -= dt) < 0) { an.zt = 2.4 + Math.random(); fx.burst(headPos(an), 'zzz', 1, .3); }
      }
      feeder.update(dt, T, st, {
        build: i => FOODS[actors[i].food], mouthOf: i => actors[i].head.localToWorld(new V3(...actors[i].mouth)),
        eaten: i => {
          const an = actors[i]; act(an, 'eat', 1.6, true); an.wake = 3; sfx.chomp(); fx.burst(headPos(an), 'heart', 14, .8);
          setTimeout(() => speak(`${an.food}真好吃！谢谢你！`), 650); ctx.earn(i);
        },
      });
      ftnBoost = Math.max(0, ftnBoost - dt);
      const fh = 2.6 + ftnBoost * 1.2;
      drops.forEach(m => { const t = (T * .7 + m.userData.a / TAU) % 1, r = .25 + t * 1.5; m.position.set(Math.cos(m.userData.a) * r, 2 + fh * t - (fh + .6) * t * t, Math.sin(m.userData.a) * r); });
      for (const t of trees) { const s = t.userData; if (s.shake > 0) { s.shake = Math.max(0, s.shake - dt * 1.4); t.rotation.z = Math.sin(T * 32) * .07 * s.shake; } }
      for (let i = apples.length - 1; i >= 0; i--) {
        const a = apples[i]; a.vy -= 18 * dt; a.m.position.y += a.vy * dt; if (a.m.position.y < .25) { a.m.position.y = .25; a.vy *= -.45; }
        if ((a.life += dt) > 3) { a.m.scale.setScalar(Math.max(.001, 1 - (a.life - 3) * 3)); if (a.life > 3.4) { scene.remove(a.m); apples.splice(i, 1); } }
      }
      for (const f of flowers) if (f.userData.t < 1) { f.userData.t += dt * 2.2; f.scale.setScalar(1.6 * back(Math.min(1, f.userData.t))); }
      for (const c of clouds) {
        const d = c.userData; d.a += dt * .015; d.puff = Math.max(0, d.puff - dt * 1.5); c.position.set(Math.sin(d.a) * d.r, d.h, Math.cos(d.a) * d.r);
        c.scale.setScalar(1.4 * (1 + Math.sin(d.puff * 14) * .12 * d.puff)); c.lookAt(0, d.h, 0);
      }
      // 小雨云
      { const d = rain.userData; d.a += dt * .05; d.puff = Math.max(0, d.puff - dt * 1.2);
        rain.position.set(Math.sin(d.a) * 7.5, 8.5 + Math.sin(T * .8) * .3, Math.cos(d.a) * 7.5); rain.scale.setScalar(.75 * (1 + Math.sin(d.puff * 14) * .15 * d.puff));
        rain.lookAt(st.tPos.x, rain.position.y, st.tPos.z);
        rEyes.forEach(e => e.scale.y = d.t > 0 ? .3 : 1);
        if (d.t > 0) {
          d.t -= dt; if (Math.random() < dt * 14) fx.burst(rain.position.clone().add(new V3((Math.random() - .5) * 2, -.6, (Math.random() - .5) * 1.2)), 'drop', 2, .4);
          if (Math.random() < dt * 2.5) { const f = flowerAt(new V3(rain.position.x + (Math.random() - .5) * 3, 0, rain.position.z + (Math.random() - .5) * 3), .01, true); f.userData.t = 0; flowers.push(f); if (flowers.length > 40) scene.remove(flowers.shift()); }
          if (d.t <= 0) { rbT = 7; rainbow.visible = true; sfx.chime(); speak('哇，彩虹出来啦！'); }
        }
      }
      if (rainbow.visible) {
        rbT -= dt; const o = Math.min(1, Math.min(7 - rbT, rbT) * 1.2) * .85; rbMats.forEach(m => m.opacity = Math.max(0, o));
        const a = Math.atan2(st.tPos.x, st.tPos.z); rainbow.rotation.y = a; rainbow.position.set(-Math.sin(a) * 5, -2.5, -Math.cos(a) * 5);
        if (rbT <= 0) rainbow.visible = false;
      }
      for (const b of balloons) {
        const d = b.userData; if (!b.visible) { if ((d.wait -= dt) < 0) { b.visible = true; d.rise = 0; } continue; }
        d.rise = Math.min(1, d.rise + dt * .5); b.position.set(d.x + Math.sin(T * .7 + d.ph) * .3, ease(d.rise) * (d.h + Math.sin(T * 1.3 + d.ph) * .25), d.z + Math.cos(T * .6 + d.ph) * .3); b.rotation.z = Math.sin(T + d.ph) * .12;
      }
      // 小火车
      const tb = train.userData; tb.boost = Math.max(0, tb.boost - dt); trainA += dt * (trainV + tb.boost * .08);
      cars.forEach((c, k) => { const a = trainA - k * .131; c.position.set(Math.sin(a) * RD, Math.abs(Math.sin(T * 14 + k)) * .04, Math.cos(a) * RD); c.rotation.y = a + PI / 2; });
      if (tb.boost > 0 && Math.random() < dt * 6) fx.burst(cars[0].localToWorld(new V3(0, 2, .7)), 'puff', 1, .3);
      // 蝴蝶
      for (const b of butterflies) {
        const d = b.userData; d.wings.forEach((w, k) => w.rotation.z = (k ? -1 : 1) * Math.sin(T * (d.fly > 0 ? 40 : 18) + d.ph) * .9);
        if (d.fly > 0) { d.fly -= dt; b.position.y += dt * 2.5; if (d.fly <= 0) { const a = Math.random() * TAU, r = OUT0 + Math.random() * 7; d.tgt.set(Math.sin(a) * r, 1.2 + Math.random() * 1.5, Math.cos(a) * r); } }
        else { if (b.position.distanceTo(d.tgt) < .5) { const a = Math.atan2(b.position.x, b.position.z) + (Math.random() - .5) * .6, r = OUT0 + Math.random() * 7; d.tgt.set(Math.sin(a) * r, 1.2 + Math.random() * 1.5, Math.cos(a) * r); }
          const v = d.tgt.clone().sub(b.position); const l = v.length(); b.position.addScaledVector(v, Math.min(1, dt * 1.2 / l)); b.position.y += Math.sin(T * 3 + d.ph) * dt * .6; b.rotation.y = Math.atan2(v.x, v.z); }
      }
      if (night) flies.forEach(f => { const d = f.userData; f.position.set(d.x + Math.sin(T * .5 + d.ph) * 1.5, 1.2 + Math.sin(T * .9 + d.ph * 2) * .8, d.z + Math.cos(T * .4 + d.ph) * 1.5); f.scale.setScalar(.06 + Math.abs(Math.sin(T * 2 + d.ph)) * .06); });
    },
  };
}
