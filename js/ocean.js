// 海洋馆：海底沙地 + 珊瑚礁 + 7 个海洋小伙伴（特写中点主角 → 招牌动作 → earn）
import { THREE, V3, UP, part, grp, eyes, smile, SPH, CYL, CONE, BOX, TOR, GLOW, HIT, flat,
  ease, back, seeded, skyTexture, addLights, Particles, stepActor, act, PI, TAU, clamp01 } from './core.js';
import { sfx, speak } from './audio.js';

const R = 10.5, N = 7;
// 海洋馆专用的少量共享几何体：水母伞盖（半球）、火山口（圆台）
const DOME = new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, PI / 2);
const VOLC = new THREE.CylinderGeometry(.35, 1, 1, 16);
const ZAX = new V3(0, 0, 1);
const _v = new V3(), _w = new V3();
/** 大一号的腮红（cheeks 的尺寸固定，大动物用这个） */
const blush = (h, x, y, z, s = 1) => { for (const k of [-1, 1]) part(h, SPH, 0xff9eb5, [.1 * s, .065 * s, .03 * s], [k * x, y, z], [0, k * .5, 0], flat); };

export default function createOcean(ctx) {
  const scene = new THREE.Scene();
  const fx = new Particles(scene);
  const picks = [], actors = [];
  const rnd = seeded(29), rr = (a, b) => a + rnd() * (b - a);
  let night = false, camRef = null, anem = null, amb = 0;

  /* ---------- 背景 / 雾 / 灯光 ---------- */
  const DAY_BG = skyTexture([[0, '#a6ecff'], [.4, '#48bdf0'], [1, '#1a74bd']]);
  const NIGHT_BG = skyTexture([[0, '#2d4c9e'], [.5, '#152d6b'], [1, '#08173d']]);
  const DAY_FOG = 0x3aa6dc, NIGHT_FOG = 0x0d2252;
  scene.background = DAY_BG;
  scene.fog = new THREE.Fog(DAY_FOG, 30, 95);
  const L = addLights(scene, { sky: 0xdaf6ff, ground: 0x3d8fc4, hemi: 1.7, sun: 2.1, sunColor: 0xf0fdff, sunPos: [10, 30, 8], size: 30 });

  /* ---------- 注册表 / 小工具 ---------- */
  const glows = [];   // 夜里切成 GLOW 发光材质的网格
  const glowable = m => { glows.push({ m, day: m.material, night: GLOW(m.material.color.getHex()) }); return m; };
  const wobs = [];    // 点一下会弹一弹的装饰
  const deco = (g, kind) => { g.userData = { kind, wob: 0, bs: g.scale.x }; picks.push(g); wobs.push(g); return g; };
  const timers = [], later = (t, fn) => timers.push({ t, fn });
  const tinted = [], _idx = [];
  /** 染色粒子（墨汁、沙粒）：记下这次 burst 会用到的空闲粒子，burst 后染色，粒子消失时再还原成白色 */
  function tintBurst(p, kind, n, sp, col) {
    _idx.length = 0;
    for (let k = 0; k < fx.s.length && _idx.length < n; k++) if (!fx.s[k].visible) _idx.push(k);
    fx.burst(p, kind, n, sp);
    for (const k of _idx) { const s = fx.s[k]; s.material.color.set(col); tinted.push(s, s.userData); }
  }
  const angOf = i => i / N * TAU;
  /** 第 i 个主角的局部坐标（lx 沿切向，lz 朝外为正）→ 世界 [x, z] */
  const loc = (i, lx, lz) => { const a = angOf(i), r = R + lz; return [Math.sin(a) * r + Math.cos(a) * lx, Math.cos(a) * r - Math.sin(a) * lx]; };
  const pol = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];

  /* ---------- 沙地 / 海水 / 光束 ---------- */
  const sand = part(scene, CYL, 0xf4dfa4, [48, 1, 48], [0, -.5, 0], 0, { out: false, shadow: false });
  sand.receiveShadow = true; sand.userData.kind = 'sand'; picks.push(sand);
  for (let k = 0; k < 12; k++) {
    const a = rnd() * TAU, r = rr(4, 30), s = rr(1.6, 4);
    const m = part(scene, CYL, k % 2 ? 0xfae9bd : 0xecd08f, [s, .04, s * rr(.5, .9)], [Math.sin(a) * r, .01 + k * .002, Math.cos(a) * r], [0, rnd() * PI, 0], { out: false, shadow: false });
    m.receiveShadow = true;
  }
  const PEB = [0xffc2cf, 0xc8e6ff, 0xfff1b8, 0xd9c7ff, 0xffffff];
  for (let k = 0; k < 16; k++) {
    const a = rnd() * TAU, r = rr(3, 24), s = rr(.12, .24);
    part(scene, SPH, PEB[k % 5], [s, s * .55, s * .8], [Math.sin(a) * r, .03, Math.cos(a) * r], [0, rnd() * PI, 0], { out: false, shadow: false });
  }
  // 海水：包住整个场景的隐形大球（只用来接点击，点空白处也有泡泡）
  const water = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ visible: false, side: THREE.BackSide }));
  water.scale.setScalar(80); water.userData.kind = 'water'; scene.add(water); picks.push(water);
  // 从水面斜射下来的光束：都在中心半径 ~10 以内，不会碰到镜头
  const beams = [];
  for (let k = 0; k < 6; k++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xeefcff, transparent: true, opacity: .12, depthWrite: false });
    const m = new THREE.Mesh(CONE, mat), a = k / 6 * TAU + .4, r = k % 2 ? 4.5 : 1.8, w = rr(1.1, 1.8);
    m.scale.set(w, 30, w); m.position.set(Math.sin(a) * r, 14.5, Math.cos(a) * r); m.rotation.set(.1, 0, .2);
    m.raycast = () => {}; m.renderOrder = 2; m.userData.ph = rnd() * 6; scene.add(m); beams.push(m);
  }

  /* ---------- 装饰：海草 / 礁石 / 珊瑚 / 海葵 / 海螺 / 石拱门 ---------- */
  const weeds = [], anems = [];
  const WEED = [[0x3fbf5f, 0x7ad96a], [0x2fae8f, 0x5fd6b0], [0x8bc34a, 0xb5e36b]];
  function seaweed(x, z, n = 5, s = 1, out = true, c = WEED[(rnd() * 3) | 0]) {
    const root = grp(scene, x, 0, z); root.scale.setScalar(s); root.rotation.y = rnd() * TAU;
    const segs = []; let g = root;
    for (let k = 0; k < n; k++) {
      g = grp(g, 0, k ? .5 : 0, 0);
      part(g, SPH, c[k % 2], [.17 - k * .012, .34, .09], [0, .28, 0], 0, out ? { t: .025, shadow: false } : flat);
      segs.push(g);
    }
    weeds.push({ root, segs, ph: rnd() * 6 });
    return deco(root, 'weed');
  }
  const ROCK = [0x9aa7c4, 0xb2a4cc, 0x8fb3bf];
  function rock(x, z, s = 1, col = ROCK[(rnd() * 3) | 0], o) {
    const g = grp(scene, x, 0, z); g.scale.setScalar(s); g.rotation.y = rnd() * TAU;
    part(g, SPH, col, [1.1, .72, .9], [0, .25, 0], 0, o);
    part(g, SPH, col, [.55, .42, .5], [.75, .12, .35], 0, o);
    return deco(g, 'rock');
  }
  const CORAL = [[0xff7a8a, 0xffc2cb], [0xff9f43, 0xffe08a], [0xb48cff, 0xe3d4ff], [0x4fd1c5, 0xb8fff4], [0xff6fb5, 0xffd1ea], [0xffd23f, 0xfff4b0], [0x7fb2ff, 0xd2e6ff]];
  /** 分叉珊瑚：枝头小球夜里发光 */
  function branchCoral(x, z, [col, tip], s = 1) {
    const g = grp(scene, x, 0, z); g.scale.setScalar(s); g.rotation.y = rnd() * TAU;
    part(g, CYL, col, [.13, .85, .13], [0, .42, 0]);
    glowable(part(g, SPH, tip, [.17, .17, .17], [0, .88, 0], 0, { t: .025, shadow: false }));
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * TAU + .4, t = .5 + (k % 2) * .25, l = .5 + (k % 2) * .18, b = .32 + k * .07;
      _w.set(Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t));
      const m = part(g, CYL, col, [.09, l, .09], [_w.x * l / 2, b + _w.y * l / 2, _w.z * l / 2]);
      m.quaternion.setFromUnitVectors(UP, _w);
      glowable(part(g, SPH, tip, [.13, .13, .13], [_w.x * l, b + _w.y * l, _w.z * l], 0, { t: .025, shadow: false }));
    }
    return deco(g, 'coral');
  }
  /** 扇形珊瑚 */
  function fanCoral(x, z, [col, dot], s = 1) {
    const g = grp(scene, x, 0, z); g.scale.setScalar(s); g.rotation.y = rnd() * TAU;
    part(g, CYL, col, [.08, .5, .08], [0, .25, 0]);
    part(g, SPH, col, [.85, .7, .07], [0, 1.05, 0]);
    for (const [px, py] of [[-.35, 1.2], [.3, 1.32], [0, .8], [.45, .92], [-.42, .85]]) part(g, SPH, dot, [.09, .09, .075], [px, py, 0], 0, flat);
    return deco(g, 'coral');
  }
  /** 管状珊瑚：管口夜里发光 */
  function tubeCoral(x, z, [col, inner], s = 1) {
    const g = grp(scene, x, 0, z); g.scale.setScalar(s); g.rotation.y = rnd() * TAU;
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * TAU, r = k ? .32 : 0, h = k ? rr(.5, .9) : 1.1, px = Math.sin(a) * r, pz = Math.cos(a) * r;
      part(g, CYL, col, [.16, h, .16], [px, h / 2, pz]);
      glowable(part(g, CYL, inner, [.11, .02, .11], [px, h + .005, pz], 0, flat));
    }
    return deco(g, 'coral');
  }
  /** 脑纹珊瑚（圆顶） */
  function brainCoral(x, z, s = 1) {
    const g = grp(scene, x, 0, z); g.scale.setScalar(s);
    part(g, SPH, 0xffa07a, [.8, .5, .8], [0, .15, 0]);
    part(g, TOR(.55, .04), 0xe57a5a, [1, 1, 1], [0, .51, 0], [PI / 2, 0, 0], flat);
    part(g, TOR(.3, .04), 0xe57a5a, [1, 1, 1], [0, .61, 0], [PI / 2, 0, 0], flat);
    return deco(g, 'coral');
  }
  /** 海葵（小丑鱼的家）：触手各自摆动，触手尖夜里发光 */
  function anemone(x, z) {
    const g = grp(scene, x, 0, z);
    part(g, SPH, 0xc58bd0, [.85, .35, .75], [0, .1, 0]);
    const tents = [];
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * TAU, r = k % 2 ? .55 : .28, t = grp(g, Math.sin(a) * r, .3, Math.cos(a) * r);
      part(t, CYL, 0xff8fc0, [.08, .62, .08], [0, .31, 0], 0, { t: .02, shadow: false });
      glowable(part(t, SPH, 0xffd6ea, [.12, .12, .12], [0, .64, 0], 0, { t: .02, shadow: false }));
      tents.push(t);
    }
    deco(g, 'anemone'); anems.push({ g, tents });
    return g;
  }
  /** 海螺（章鱼的家） */
  function conch(x, z, ry) {
    const g = grp(scene, x, 0, z); g.rotation.y = ry;
    const ax = new V3(-Math.cos(.25), Math.sin(.25), 0), c = new V3(0, .45, 0), b = c.clone().addScaledVector(ax, -.75);
    part(g, CONE, 0xffc9a8, [.55, 1.5, .55], [c.x, c.y, c.z]).quaternion.setFromUnitVectors(UP, ax);
    for (let k = 0; k < 4; k++) {
      const d = .22 + k * .3, r = .55 * (1 - d / 1.5) + .03;
      part(g, TOR(r, .055), 0xf3a07f, [1, 1, 1], [b.x + ax.x * d, b.y + ax.y * d, 0], 0, { t: .015, shadow: false }).quaternion.setFromUnitVectors(ZAX, ax);
    }
    part(g, SPH, 0xff9fb8, [.14, .55, .5], [b.x + .05, b.y, 0], [0, 0, .25]);
    part(g, SPH, 0xd8607e, [.08, .38, .34], [b.x + .12, b.y, 0], [0, 0, .25], flat);
    return deco(g, 'conch');
  }
  /** 石拱门（海豚的家），正对镜头方向 */
  function arch(x, z, ry) {
    const g = grp(scene, x, 0, z); g.rotation.y = ry;
    part(g, TOR(1.35, .38, PI), 0xb9a38c, [1, 1, 1], 0, 0, { t: .04 });
    for (const s of [-1, 1]) part(g, SPH, 0xa8927c, [.55, .4, .55], [s * 1.35, .12, 0]);
    for (const [a, c] of [[.5, 0xff7a8a], [1.4, 0xffd23f], [2.3, 0x7fe0d0]])
      glowable(part(g, SPH, c, [.16, .16, .16], [Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0], 0, { t: .02, shadow: false }));
    return deco(g, 'rock');
  }

  /* ---------- 7 个主角的造型（都面朝 +z，也就是圆外侧的镜头） ---------- */
  const headW = (an, up = .5) => { an.head.getWorldPosition(_v); _v.y += up; return _v; };
  const wp = (an, lx, ly, lz) => _v.copy(an.home).addScaledVector(an.right, lx).addScaledVector(an.dir, lz).setY(ly);

  function clownfish(a, an) {
    const O = 0xff8a3d, W = 0xffffff, sh = an.sh, by = an.by;
    part(a, SPH, O, [.55, .5, .72]);
    part(a, SPH, W, [.53, .49, .09], [0, 0, .3], 0, { t: .025, shadow: false });
    part(a, SPH, W, [.56, .51, .09], [0, 0, -.2], 0, { t: .025, shadow: false });
    part(a, SPH, O, [.06, .3, .34], [0, .48, -.05]);
    const fins = [-1, 1].map(s => { const g = grp(a, s * .5, -.12, .12); part(g, SPH, O, [.05, .16, .24], [s * .04, 0, -.1], [0, 0, s * .3]); return g; });
    const tail = grp(a, 0, 0, -.62);
    part(tail, SPH, O, [.06, .32, .26], [0, 0, -.2]); part(tail, SPH, W, [.065, .2, .07], [0, 0, -.42], 0, { t: .02 });
    const h = grp(a);
    an.eyes = eyes(h, .2, .12, .64, .1, true); blush(h, .33, -.1, .55); smile(h, -.17, .67);
    an.head = h; an.tail = tail;
    an.idle = t => { fins[0].rotation.y = -Math.sin(t * 7 + an.ph) * .45; fins[1].rotation.y = Math.sin(t * 7 + an.ph) * .45; };
    // 招牌动作：在海葵里钻进钻出两次
    const hide = () => { if (anem) anem.userData.wob = 1; sfx.bubble(); fx.burst(wp(an, 0, 1, -1.75), 'bubble', 6, .8); };
    const pop = () => { sfx.boing(); fx.burst(wp(an, 0, 2.4, -.9), 'star', 6, .8); };
    an.dur = 3.6;
    an.ev = [[0, sfx.giggle], [.6, hide], [1.05, pop], [2.4, hide], [2.85, pop], [3.1, sfx.giggle]];
    an.anim = (u, t) => {
      const c = (t % 1.8) / 1.8; let y = 0, z = 0, s = 1, ry = 0;
      if (c < .3) { const k = ease(c / .3); z = -1.75 * k; y = -.75 * k; s = 1 - .45 * k; ry = k * PI; }
      else if (c < .55) { z = -1.75; y = -.75 + Math.sin((c - .3) / .25 * PI * 3) * .05; s = .55; ry = PI; }
      else if (c < .82) { const k = (c - .55) / .27; z = -1.75 * (1 - ease(k)); y = -.75 * (1 - k) + Math.sin(k * PI) * 1.3; s = .55 + .45 * k; ry = PI + k * PI; }
      sh.position.set(0, by + y, z); sh.scale.setScalar(s); sh.rotation.y = ry;
    };
  }

  function whale(a, an) {
    const B = 0x5b9cf5, Bl = 0xe4f5ff, D = 0x4682de, sh = an.sh, by = an.by;
    part(a, SPH, B, [1, .85, 1.15]);
    part(a, SPH, Bl, [.78, .55, .95], [0, -.32, .22], 0, { t: .02 });
    part(a, SPH, D, [.13, .05, .1], [0, .84, -.08], 0, flat);
    const fl = [-1, 1].map(s => { const g = grp(a, s * .9, -.3, .25); part(g, SPH, B, [.42, .08, .22], [s * .28, 0, 0], [0, 0, -s * .3]); return g; });
    const tail = grp(a, 0, .05, -1.02);
    part(tail, SPH, B, [.34, .3, .45], [0, 0, -.22]);
    for (const s of [-1, 1]) part(tail, SPH, B, [.5, .07, .25], [s * .32, .12, -.58], [0, -s * .35, s * .25]);
    // 喷水柱：平时藏起来
    const spout = grp(a, 0, .86, -.08), col = grp(spout), crown = grp(spout);
    part(col, CYL, 0xa8e8ff, [.13, 1, .13], [0, .5, 0], 0, { t: .02, shadow: false });
    for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; part(crown, SPH, 0xc8f2ff, [.2, .16, .2], [Math.sin(b) * .2, .02, Math.cos(b) * .2], 0, { t: .02, shadow: false }); }
    spout.visible = false;
    const h = grp(a);
    an.eyes = eyes(h, .36, .2, 1.03, .12, true); blush(h, .58, -.05, .92, 1.5); smile(h, -.2, 1.16).scale.setScalar(1.6);
    an.head = h;
    an.idle = t => { tail.rotation.x = Math.sin(t * 2.2 + an.ph) * .22; fl[0].rotation.z = -Math.sin(t * 1.8) * .25; fl[1].rotation.z = Math.sin(t * 1.8) * .25; };
    // 招牌动作：头顶喷水柱
    an.dur = 3.4; an.pt = 0;
    an.ev = [[0, sfx.whale], [.5, sfx.splash], [1.3, sfx.drip], [2.0, sfx.splash], [2.9, sfx.giggle]];
    an.anim = (u, t, dt) => {
      const pre = Math.sin(clamp01(t / .5) * PI);
      sh.scale.set(1 + .06 * pre, 1 - .08 * pre, 1 + .06 * pre); sh.rotation.x = -.12 * Math.sin(u * PI);
      const sy = t < .5 ? 0 : t < .9 ? back((t - .5) / .4) * 1.6 : t < 2.6 ? 1.6 + Math.sin(t * 14) * .08 : Math.max(0, 1.6 * (1 - (t - 2.6) / .4));
      spout.visible = sy > .01; col.scale.y = Math.max(.001, sy); crown.position.y = sy; crown.scale.setScalar(clamp01(sy));
      if (spout.visible && (an.pt -= dt) < 0) {
        an.pt = .1; crown.getWorldPosition(_v); fx.burst(_v, 'drop', 2, 1.4);
        if (Math.random() < .4) fx.burst(_v, 'bubble', 1, .6);
      }
    };
    an.reset = () => { spout.visible = false; };
    void by;
  }

  function octopus(a, an) {
    const P = 0xc07af0, Lc = 0xe6c4ff, sh = an.sh, by = an.by;
    part(a, SPH, P, [.6, .38, .55], [0, .62, 0]);
    const legs = [];
    for (let k = 0; k < 8; k++) {
      const b = (k + .5) / 8 * TAU, g = grp(a, Math.sin(b) * .36, .55, Math.cos(b) * .36); g.rotation.y = b;
      part(g, SPH, P, [.17, .16, .22], [0, -.12, .2]);
      part(g, SPH, P, [.14, .13, .2], [0, -.26, .48]);
      part(g, SPH, P, [.11, .1, .17], [0, -.28, .74]);
      part(g, SPH, Lc, [.08, .08, .08], [0, -.18, .92], 0, flat);
      legs.push(g);
    }
    const h = grp(a, 0, 1.35, 0);
    part(h, SPH, P, [.75, .8, .7]);
    for (const [x, y, z, r] of [[.42, .52, -.25, .14], [-.5, .4, -.3, .12], [.08, .74, -.1, .16], [-.2, .62, .35, .1], [.55, .18, -.4, .1]])
      part(h, SPH, Lc, [r, r, r], [x, y, z], 0, flat);
    an.eyes = eyes(h, .26, .02, .65, .11, true); blush(h, .46, -.22, .51, 1.2); smile(h, -.28, .65).scale.setScalar(1.3);
    an.head = h; an.wild = 0;
    an.idle = t => {
      const w = an.wild, f = w ? 10 : 2, amp = .16 + w * .6;
      for (let k = 0; k < 8; k++) legs[k].rotation.x = Math.sin(t * f + k * .8) * amp - w * .35;
    };
    // 招牌动作：八条腿挥舞 → 吐墨汁 → 往上一窜转个圈
    const ink = () => { tintBurst(wp(an, 0, .8, .9), 'puff', 8, 1.3, 0x3a2a5a); fx.burst(_v, 'bubble', 4, 1); };
    an.dur = 3.2;
    an.ev = [[0, sfx.squeak], [.35, sfx.giggle], [1.5, () => { sfx.whoosh(); ink(); }], [1.75, ink], [2.1, sfx.bubble], [2.7, sfx.squeak]];
    an.anim = (u, t) => {
      an.wild = t < 1.5 ? 1 : t < 2.9 ? .4 : 0;
      const k = clamp01((t - 1.5) / 1.4);
      sh.position.y = by + Math.sin(k * PI) * 1.0; sh.rotation.y = ease(k) * TAU;
    };
    an.reset = () => { an.wild = 0; };
  }

  function turtle(a, an) {
    const G = 0x3dbb5c, Gl = 0x9be37f, Pl = 0xf6e6a0, Sk = 0xa8e27a, sh = an.sh, by = an.by;
    part(a, SPH, G, [.85, .5, .95], [0, .08, 0]);
    part(a, SPH, Pl, [.8, .22, .9], [0, -.08, 0], 0, { t: .025 });
    part(a, SPH, Gl, [.3, .06, .32], [0, .56, 0], 0, flat);
    for (const [x, z] of [[.42, .38], [-.42, .38], [.42, -.38], [-.42, -.38]])
      part(a, SPH, Gl, [.2, .06, .22], [x, .46, z], [z > 0 ? .35 : -.35, 0, x > 0 ? -.35 : .35], flat);
    const fls = [];
    for (const s of [-1, 1]) {
      const f = grp(a, s * .72, -.02, .42); part(f, SPH, Sk, [.46, .07, .2], [s * .32, 0, .06], [0, s * .35, 0]); fls.push(f);
      const b = grp(a, s * .55, -.04, -.6); part(b, SPH, Sk, [.26, .06, .15], [s * .15, 0, -.08], [0, s * .6, 0]); fls.push(b);
    }
    part(a, CONE, Sk, [.08, .22, .08], [0, -.02, -.98], [-PI / 2, 0, 0]);
    const h = grp(a, 0, .12, .98), h0z = .98;
    part(h, SPH, Sk, [.2, .18, .3], [0, -.02, -.12]);
    part(h, SPH, Sk, [.36, .33, .34], [0, .05, .15]);
    an.eyes = eyes(h, .14, .13, .44, .085, true); blush(h, .23, -.02, .41); smile(h, -.08, .47);
    an.head = h;
    an.idle = t => {
      const p = Math.sin(t * 2.2 + an.ph);
      fls[0].rotation.z = -p * .35; fls[2].rotation.z = p * .35;
      fls[1].rotation.y = -Math.sin(t * 2.2 + 1) * .25; fls[3].rotation.y = Math.sin(t * 2.2 + 1) * .25;
    };
    // 招牌动作：缩头 → 伸出来 → 转一圈
    an.dur = 3.6;
    an.ev = [[0, sfx.pop], [.25, sfx.drip], [1.3, () => { sfx.boing(); fx.burst(headW(an, .4), 'star', 6, .7); }], [1.8, sfx.whoosh], [3.0, sfx.giggle]];
    an.anim = (u, t) => {
      const inn = t < .35 ? ease(t / .35) : t < 1.25 ? 1 : t < 1.6 ? 1 - back((t - 1.25) / .35) : 0;
      h.position.z = h0z - .55 * inn; h.scale.setScalar(1 - .6 * inn);
      for (const f of fls) f.scale.setScalar(1 - .55 * clamp01(inn));
      sh.rotation.z = inn > .5 ? Math.sin(t * 30) * .04 : 0;
      const k = clamp01((t - 1.7) / 1.4);
      sh.rotation.y = ease(k) * TAU; sh.position.y = by + Math.sin(k * PI) * .6;
    };
    an.reset = () => { h.position.z = h0z; h.scale.setScalar(1); for (const f of fls) f.scale.setScalar(1); };
  }

  function crab(a, an) {
    const Rd = 0xff5a4f, Lc = 0xffb0a0, sh = an.sh;
    part(a, SPH, Rd, [.72, .42, .55], [0, .62, 0]);
    part(a, SPH, Lc, [.52, .26, .2], [0, .52, .4], 0, { t: .02 });
    const h = grp(a, 0, .62, 0);
    for (const s of [-1, 1]) {
      part(h, CYL, Rd, [.05, .36, .05], [s * .22, .4, .2], [.15, 0, -s * .2]);
      part(h, SPH, 0xffffff, [.15, .15, .15], [s * .26, .62, .25]);
    }
    an.eyes = eyes(h, .26, .62, .37, .075);
    smile(a, .5, .61); blush(a, .4, .64, .45);
    an.head = h;
    const claws = [], jaws = [];
    for (const s of [-1, 1]) {
      const c = grp(a, s * .62, .7, .2);
      part(c, CYL, Rd, [.07, .42, .07], [s * .14, .14, .08], [.5, 0, -s * .75]);
      const p = grp(c, s * .32, .34, .26);
      part(p, SPH, Rd, [.24, .14, .22], [0, -.05, 0]);
      const j = grp(p, 0, .02, -.12); part(j, SPH, Rd, [.21, .11, .18], [0, .07, .14]);
      claws.push(c); jaws.push(j);
    }
    const legs = [];
    for (const s of [-1, 1]) for (const z of [.18, -.04, -.26]) {
      const g = grp(a, s * .58, .52, z); part(g, CYL, Rd, [.05, .5, .05], [s * .22, -.25, 0], [0, 0, s * .95]); legs.push(g);
    }
    an.walk = 0; an.walkIdle = 0;
    an.idle = t => {
      const wk = Math.min(1.6, Math.max(an.walk, an.walkIdle));
      for (let k = 0; k < 6; k++) legs[k].rotation.x = Math.sin(t * 14 + k * 1.7) * .4 * wk;
      if (!an.show) for (let k = 0; k < 2; k++) jaws[k].rotation.x = -Math.max(0, Math.sin(t * 1.6 + k * 1.3)) * .35;
    };
    // 招牌动作：举起大钳子咔嚓咔嚓 → 横着跑一段再回来
    const dust = () => tintBurst(wp(an, an.mv.position.x + sh.position.x, .25, 0), 'puff', 4, .8, 0xe9cf8a);
    an.dur = 3.4;
    an.ev = [[0, sfx.chomp], [.85, sfx.chomp], [1.6, () => { sfx.whoosh(); dust(); }], [2.0, dust], [2.4, dust], [2.8, dust], [3.15, sfx.giggle]];
    an.anim = (u, t) => {
      const raise = t < 1.6 ? Math.sin(clamp01(t / 1.6) * PI) : 0;
      claws[0].rotation.z = -raise * .7; claws[1].rotation.z = raise * .7;
      if (t < 1.6) for (const j of jaws) j.rotation.x = -(.5 + .5 * Math.sin(t * PI * 8)) * .75;
      if (t >= 1.6) { const k = clamp01((t - 1.6) / 1.6); sh.position.x = Math.sin(k * TAU) * 2.1; an.walk = 1.6 * Math.sin(k * PI); }
    };
    an.reset = () => { an.walk = 0; claws[0].rotation.z = claws[1].rotation.z = 0; };
  }

  function jelly(a, an) {
    const Pk = 0xff9ad5, Rim = 0xffc8ea, T1 = 0xffb3e0, T2 = 0xc9a7ff, sh = an.sh, by = an.by;
    const g0 = glows.length;
    const body = grp(a);
    glowable(part(body, DOME, Pk, [.8, .75, .8]));
    glowable(part(body, CYL, Rim, [.8, .1, .8], [0, -.02, 0]));
    for (let k = 0; k < 8; k++) { const b = k / 8 * TAU; glowable(part(body, SPH, Rim, [.14, .1, .14], [Math.sin(b) * .76, -.05, Math.cos(b) * .76], 0, flat)); }
    const tents = [];
    for (let k = 0; k < 5; k++) {
      const b = k / 5 * TAU + .3; let g = grp(body, Math.sin(b) * .38, -.08, Math.cos(b) * .38); const chain = [];
      for (let j = 0; j < 3; j++) {
        if (j) g = grp(g, 0, -.36, 0);
        glowable(part(g, SPH, k % 2 ? T2 : T1, [.07, .2, .07], [0, -.18, 0], 0, { t: .02, shadow: false }));
        chain.push(g);
      }
      tents.push(chain);
    }
    const jg = glows.slice(g0);
    const h = grp(body);
    an.eyes = eyes(h, .26, .3, .68, .1, true); blush(h, .47, .16, .62); smile(h, .14, .78);
    an.head = h; an.fast = 0;
    an.idle = t => {
      const c = an.fast ? (t * 2.2) % 1 : an.pc, s = c < .3 ? Math.sin(c / .3 * PI) : 0;
      body.scale.set(1 - .14 * s, 1 + .12 * s, 1 - .14 * s);
      for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) {
        const g = tents[k][j]; g.rotation.x = Math.sin(t * 2.2 + k + j * .7) * (.22 + s * .2); g.rotation.z = Math.cos(t * 1.7 + k * 1.3 + j) * .15;
      }
    };
    // 招牌动作：一闪一闪变颜色，转圈上浮，周围一圈星光
    const FL = [0xfff36b, 0x7ff0ff, 0xff9ad5, 0xb8ff8a];
    const ring = () => {
      const y = an.mv.position.y + sh.position.y;
      for (let k = 0; k < 8; k++) { const b = k / 8 * TAU; fx.burst(wp(an, Math.cos(b) * 1.3, y, Math.sin(b) * 1.3), 'spark', 1, .3); }
    };
    an.dur = 3.0; an.ci = -1;
    an.ev = [[0, sfx.chime], [.2, ring], [.8, ring], [1.4, () => { sfx.ding(); ring(); }], [2.0, ring], [2.6, () => { sfx.giggle(); ring(); }]];
    an.anim = (u, t) => {
      an.fast = 1; sh.position.y = by + Math.sin(u * PI) * 1.0; sh.rotation.y = ease(u) * TAU;
      const ci = Math.floor(t / .18) % 4;
      if (ci !== an.ci) { an.ci = ci; for (const g of jg) g.m.material = GLOW(FL[(ci + (g.m.geometry === SPH ? 1 : 0)) % 4]); }
    };
    an.reset = () => { an.fast = 0; an.ci = -1; for (const g of jg) g.m.material = night ? g.night : g.day; };
  }

  function dolphin(a, an) {
    const D = 0x63c3f2, Bl = 0xeefbff, Dk = 0x479fdc, sh = an.sh, by = an.by;
    part(a, SPH, D, [.62, .6, 1.1], [0, 0, -.15]);
    part(a, SPH, Bl, [.48, .4, .9], [0, -.24, 0], 0, { t: .02 });
    part(a, CONE, Dk, [.13, .5, .3], [0, .68, -.35], [-.55, 0, 0]);
    const fl = [-1, 1].map(s => { const g = grp(a, s * .5, -.22, .2); part(g, SPH, Dk, [.32, .06, .15], [s * .2, 0, -.05], [0, s * .4, -s * .35]); return g; });
    const tail = grp(a, 0, 0, -1.12);
    part(tail, SPH, D, [.24, .24, .4], [0, 0, -.18]);
    for (const s of [-1, 1]) part(tail, SPH, Dk, [.42, .06, .2], [s * .26, 0, -.52], [0, s * .5, 0]);
    const h = grp(a, 0, .12, .68);
    part(h, SPH, D, [.55, .5, .52]);
    part(h, SPH, Bl, [.22, .15, .3], [0, -.15, .45], 0, { t: .02 });
    an.eyes = eyes(h, .22, .12, .45, .1, true); blush(h, .36, -.06, .38); smile(h, -.12, .76);
    an.head = h;
    an.idle = t => { tail.rotation.x = Math.sin(t * 3 + an.ph) * .3; fl[0].rotation.z = -Math.sin(t * 2) * .2; fl[1].rotation.z = Math.sin(t * 2) * .2; };
    // 招牌动作：跃起 + 后空翻 + 落水溅水花
    an.dur = 2.8;
    an.ev = [[0, sfx.dolphin], [.35, () => { sfx.splash(); fx.burst(wp(an, 0, by - .4, 0), 'bubble', 8, 1.2); }], [1.1, sfx.whistle],
      [2.15, () => { sfx.splash(); fx.burst(wp(an, 0, by + .4, 0), 'drop', 10, 1.6); fx.burst(_v, 'bubble', 6, 1.2); }], [2.4, sfx.dolphin]];
    an.anim = (u, t) => {
      let y = 0, rx = 0;
      if (t < .35) y = -.35 * Math.sin(t / .35 * PI / 2);
      else if (t < 2.15) { const k = (t - .35) / 1.8; y = -.35 * (1 - k) + 2 * 4 * k * (1 - k); rx = -ease(k) * TAU; }
      else y = -Math.sin(clamp01((t - 2.15) / .65) * PI) * .3;
      sh.position.y = by + y; sh.rotation.x = rx;
    };
  }

  /* ---------- 主角表 ---------- */
  const DEFS = [
    { name: '小丑鱼', c: '#ff8a3d', b: clownfish, by: 1.35, h: 2.2, ly: 1.35, pd: 2.8, hit: 1, hy: 0, swim: 'swim', rad: [.8, .4],
      say: '这是小丑鱼！橙色的小丑鱼！点点它吧！', line: '小丑鱼钻进海葵，又钻出来啦！', snd: () => { sfx.bubble(); sfx.giggle(); } },
    { name: '小鲸鱼', c: '#5b9cf5', b: whale, by: 1.7, h: 2.6, ly: 1.6, pd: 4.4, hit: 1.5, hy: 0, swim: 'swim', rad: [.6, .3],
      say: '这是小鲸鱼！大大的小鲸鱼！点点它吧！', line: '小鲸鱼喷水啦！哗啦啦！', snd: sfx.whale },
    { name: '章鱼', c: '#c07af0', b: octopus, by: .35, h: 2.5, ly: 1.35, pd: 3.6, hit: 1.25, hy: 1.1, swim: 'hover', rad: [.35, .15],
      say: '这是章鱼！章鱼有八条腿！点点它吧！', line: '章鱼八条腿，挥呀挥！噗，吐墨汁！', snd: sfx.squeak },
    { name: '小海龟', c: '#3dbb5c', b: turtle, by: 1.15, h: 1.9, ly: 1.15, pd: 3, hit: 1.2, hy: 0, swim: 'swim', rad: [.7, .35],
      say: '这是小海龟！背着硬硬的壳！点点它吧！', line: '小海龟缩起头，再伸出来，转个圈！', snd: sfx.boing },
    { name: '小螃蟹', c: '#ff5a4f', b: crab, by: 0, h: 1.5, ly: .7, pd: 3, hit: 1.1, hy: .6, swim: 'crab', rad: [1.5, 0],
      say: '这是小螃蟹！小螃蟹横着走！点点它吧！', line: '小螃蟹，咔嚓咔嚓！横着走！', snd: sfx.chomp },
    { name: '水母', c: '#ff9ad5', b: jelly, by: 2.0, h: 2.9, ly: 1.85, pd: 3.4, hit: 1.15, hy: -.1, swim: 'jelly', rad: [.3, 0],
      say: '这是水母！软软的水母！点点它吧！', line: '水母亮晶晶，闪呀闪！', snd: sfx.chime },
    { name: '小海豚', c: '#63c3f2', b: dolphin, by: 1.4, h: 2.2, ly: 1.4, pd: 3.2, hit: 1.25, hy: 0, swim: 'swim', rad: [.9, .4],
      say: '这是小海豚！小海豚最爱跳！点点它吧！', line: '小海豚跳起来，翻跟头！', snd: sfx.dolphin },
  ];
  DEFS.forEach((d, i) => {
    const ang = angOf(i), dir = new V3(Math.sin(ang), 0, Math.cos(ang)), right = new V3(Math.cos(ang), 0, -Math.sin(ang));
    const home = dir.clone().multiplyScalar(R);
    const root = grp(scene, home.x, 0, home.z); root.rotation.y = ang; root.userData = { kind: 'actor', i }; picks.push(root);
    const mv = grp(root), sh = grp(mv, 0, d.by, 0), a = grp(sh);   // mv：游动偏移；sh：招牌动作；a：stepActor 待机
    const hit = new THREE.Mesh(SPH, HIT); hit.scale.setScalar(d.hit); hit.position.y = d.hy; a.add(hit);
    const an = { ...d, i, ang, dir, right, home, root, mv, sh, a, ph: rnd() * 6, sw: 1, sink: 0, tt: 0, pc: 0,
      wake: 0, zt: rr(1, 3), show: null, hi: 0, pend: 0, act: null, sleep: false };
    d.b(a, an);
    actors.push(an);
  });

  /* ---------- 每个主角的“家”（放在主角身后，靠圆心一侧） ---------- */
  anem = anemone(...loc(0, 0, -1.75));
  rock(...loc(1, 1.0, -2.9), 1.2); rock(...loc(1, -1.2, -2.6), .7, 0xb2a4cc);
  seaweed(...loc(1, 2.1, -2.2), 5); seaweed(...loc(1, -2.1, -2.3), 5);
  conch(...loc(2, -1.1, -2.1), angOf(2) + .6); rock(...loc(2, 1.1, -2.4), .8);
  seaweed(...loc(3, -1.2, -2.0), 5); seaweed(...loc(3, 0, -2.7), 6); seaweed(...loc(3, 1.2, -2.0), 5); rock(...loc(3, .5, -3.4), .5);
  rock(...loc(4, -1.0, -2.0), .6); rock(...loc(4, .9, -2.3), .5); tubeCoral(...loc(4, 0, -2.7), [0xff9f43, 0xfff0b0]);
  branchCoral(...loc(5, .3, -2.6), CORAL[4], 1.4); fanCoral(...loc(5, -1.4, -2.3), [0xb48cff, 0xe3d4ff]);
  arch(...loc(6, 0, -2.8), angOf(6));

  /* ---------- 两个主角之间的装饰（避开特写镜头所在的方向） ---------- */
  for (let k = 0; k < N; k++) {
    const hb = (k + .5) / N * TAU;
    branchCoral(...pol(13.2, hb), CORAL[k], rr(1.05, 1.35));
    seaweed(...pol(12.4, hb + .16), 4, rr(1, 1.3));
    rock(...pol(13.9, hb - .14), rr(.5, .7));
    if (k % 2) fanCoral(...pol(7.6, hb), CORAL[(k + 3) % 7], rr(.9, 1.1));
    else tubeCoral(...pol(7.6, hb), CORAL[(k + 2) % 7], rr(.8, 1));
    seaweed(...pol(8.2, hb + .2), 4, rr(.9, 1.1));
  }
  /* ---------- 远景：外圈（半径 ≥ 25，比特写镜头更远）+ 天际的大礁石剪影 ---------- */
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * TAU + rr(-.08, .08), r = rr(25, 31), [x, z] = pol(r, a);
    if (k % 3 === 0) seaweed(x, z, 8, rr(1.3, 1.6), false);
    else if (k % 3 === 1) rock(x, z, rr(1.4, 2.4), undefined, { out: false, shadow: false });
    else tubeCoral(x, z, CORAL[k % 7], rr(1.4, 1.8));
  }
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * TAU + rr(0, .3), [x, z] = pol(rr(44, 52), a);
    part(scene, SPH, k % 2 ? 0x3c8fc8 : 0x4a9bd0, [rr(6, 10), rr(4, 8), rr(5, 8)], [x, 0, z], 0, { out: false, shadow: false });
  }

  /* ---------- 中央：宝箱 ---------- */
  const chest = grp(scene, 1.9, 0, -1.3); chest.rotation.y = -.4;
  chest.userData = { kind: 'chest', open: 0, tgt: 0, timer: 0 }; picks.push(chest);
  const WOOD = 0xc07a3e, GOLD = 0xffc94a;
  part(chest, BOX, WOOD, [1.5, .8, 1], [0, .42, 0]);
  for (const x of [-.55, .55]) part(chest, BOX, GOLD, [.14, .84, 1.04], [x, .42, 0], 0, { t: .02 });
  glowable(part(chest, SPH, 0xffd23f, [.62, .14, .38], [0, .8, 0], 0, flat));
  const lid = grp(chest, 0, .82, -.5);
  part(lid, BOX, WOOD, [1.5, .3, 1], [0, .15, .5]);
  part(lid, CYL, 0xcf8a4c, [.28, 1.5, .5], [0, .3, .5], [0, 0, PI / 2]);
  for (const x of [-.55, .55]) part(lid, CYL, GOLD, [.3, .14, .52], [x, .3, .5], [0, 0, PI / 2], { t: .02 });
  glowable(part(lid, BOX, GOLD, [.26, .3, .08], [0, .05, 1.02], 0, { t: .02 }));
  const coins = [];
  for (let k = 0; k < 8; k++) {
    const c = part(chest, CYL, 0xffcf3a, [.17, .04, .17], 0, [PI / 2, 0, 0], { t: .02, shadow: false });
    c.visible = false; c.userData = { v: new V3(), t: 0, rest: 0 }; coins.push(c);
  }

  /* ---------- 中央：冒泡泡的火山口 ---------- */
  const vent = grp(scene, -2.5, 0, -1.2); vent.userData = { kind: 'vent', boost: 0, t: 0, bt: 0 }; picks.push(vent);
  part(vent, VOLC, 0x8e7fa6, [1, .9, 1], [0, .45, 0]);
  glowable(part(vent, TOR(.33, .08), 0xff9a4a, [1, 1, 1], [0, .9, 0], [PI / 2, 0, 0], { t: .02, shadow: false }));
  part(vent, CYL, 0x3b2d55, [.3, .04, .3], [0, .89, 0], 0, flat);
  for (const [x, z, s] of [[.9, .5, .3], [-.8, .6, .25], [.2, -1, .28]]) part(vent, SPH, 0x9aa7c4, [s, s * .7, s], [x, .08, z]);
  const ventTop = new V3(-2.5, 1.0, -1.2);

  /* ---------- 中央装饰 ---------- */
  brainCoral(-.5, 2.0, 1.1);
  tubeCoral(2.7, 1.8, CORAL[5], .9);
  seaweed(0, -3.6, 5); seaweed(-4.1, .4, 5); seaweed(4.0, -.6, 5);

  /* ---------- 海星（点一下转圈蹦一下） ---------- */
  const stars = [];
  function starfish(x, z, col, s = 1) {
    const g = grp(scene, x, 0, z), ry = rnd() * TAU; g.rotation.y = ry;
    g.userData = { kind: 'star', t: 9, ry }; picks.push(g);
    const f = grp(g, 0, .08, 0); f.rotation.x = -PI / 2; f.scale.setScalar(s);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; part(f, CONE, col, [.17, .55, .1], [Math.sin(a) * .3, Math.cos(a) * .3, 0], [0, 0, -a], { t: .02 }); }
    part(f, SPH, col, [.26, .26, .12], 0, 0, { t: .02 });
    eyes(f, .08, .05, .1, .05); smile(f, -.05, .115);
    const hit = new THREE.Mesh(SPH, HIT); hit.scale.setScalar(.75 * s); g.add(hit);
    stars.push(g);
  }
  starfish(.5, .2, 0xff9f43, 1.3);
  starfish(...loc(1, -1.7, 2.6), 0xff7aa8);
  starfish(...loc(4, 1.8, 2.3), 0xffd23f);
  starfish(...loc(0, 1.7, 2.5), 0xb48cff);

  /* ---------- 贝壳（点一下张开，露出珍珠） ---------- */
  const clams = [];
  function clam(x, z, ry, col, stripe) {
    const g = grp(scene, x, 0, z); g.rotation.y = ry;
    g.userData = { kind: 'shell', open: 0, tgt: 0, timer: 0 }; picks.push(g);
    part(g, SPH, col, [.55, .2, .45], [0, .14, 0]);
    const top = grp(g, 0, .16, -.4);
    part(top, SPH, col, [.55, .24, .45], [0, 0, .4]);
    for (const x2 of [-.25, 0, .25]) part(top, SPH, stripe, [.05, .26, .43], [x2, 0, .4], 0, flat);
    eyes(top, .17, .1, .8, .06);
    const pearl = glowable(part(g, SPH, 0xfff4fb, [.17, .17, .17], [0, .3, .05], 0, { t: .02, shadow: false })); pearl.visible = false;
    const hit = new THREE.Mesh(SPH, HIT); hit.scale.setScalar(.8); g.add(hit);
    clams.push({ g, top, pearl });
  }
  clam(-2.6, 1.9, .6, 0xffb3c7, 0xffd9e3);
  clam(...loc(6, 1.8, 2.4), angOf(6) - .4, 0xffd9a8, 0xfff0d8);
  clam(...loc(2, -1.8, 2.4), angOf(2) + .4, 0xc9b8ff, 0xe8e0ff);

  /* ---------- 小鱼群 ---------- */
  const schools = [];
  function school(r, y, n, col, tcol, speed, a0, s = 1) {
    const g = grp(scene, 0, y, 0); g.rotation.y = a0; g.userData = { kind: 'school', st: 99, speed }; picks.push(g);
    const dirn = Math.sign(speed), fish = [];
    for (let k = 0; k < n; k++) {
      const b = (k - n / 2) * .9 / r + (rnd() - .5) * .3 / r, rad = r + (rnd() - .5) * 1.2, yy = (rnd() - .5) * .8;
      const f = grp(g, Math.sin(b) * rad, yy, Math.cos(b) * rad); f.scale.setScalar(s);
      part(f, SPH, col, [.14, .18, .3], 0, 0, { t: .02, shadow: false });
      part(f, CONE, tcol, [.04, .2, .16], [0, 0, -.36], [PI / 2, 0, 0], flat);
      for (const e of [-1, 1]) part(f, SPH, 0x1d1d2b, [.035, .045, .035], [e * .11, .05, .17], 0, flat);
      const hit = new THREE.Mesh(SPH, HIT); hit.scale.setScalar(.55); f.add(hit);
      const ry = b + dirn * PI / 2; f.rotation.y = ry;
      f.userData = { hp: f.position.clone(), sd: new V3(), ry };
      fish.push(f);
    }
    schools.push({ g, fish });
  }
  school(3.8, 3.4, 6, 0xffd23f, 0xff9f1c, .35, 0);
  school(9.2, 7.2, 6, 0x4fc3f7, 0x2a8fd6, -.2, 2);
  school(26, 3.5, 6, 0xff7aa8, 0xff4f8b, .08, 4, 1.6);

  /* ---------- 小黄潜水艇（在中心上方慢慢巡游） ---------- */
  const sub = grp(scene); sub.userData = { kind: 'sub', a: 1, spin: 0, bt: 0 }; picks.push(sub);
  const sb = grp(sub), Y = 0xffd23f, Y2 = 0xffa928, STEEL = 0x8a8f99;
  part(sb, SPH, Y, [.8, .72, 1.3]);
  part(sb, CYL, Y, [.32, .55, .5], [0, .85, -.1]);
  part(sb, CYL, STEEL, [.05, .45, .05], [.12, 1.3, -.2]);
  part(sb, CYL, STEEL, [.05, .22, .05], [.12, 1.5, -.12], [PI / 2, 0, 0]);
  glowable(part(sb, SPH, 0xfff3a0, [.13, .13, .07], [0, .9, .4], 0, { t: .02 }));
  for (const s of [-1, 1]) for (const z of [.4, -.3]) {
    part(sb, TOR(.16, .045), 0xb0b8c4, [1, 1, 1], [s * .74, .05, z], [0, PI / 2, 0], { t: .015, shadow: false });
    glowable(part(sb, SPH, 0x9fe8ff, [.04, .13, .13], [s * .75, .05, z], 0, flat));
  }
  part(sb, BOX, Y2, [.95, .06, .32], [0, 0, -1.0]);
  part(sb, BOX, Y2, [.06, .7, .32], [0, 0, -1.0]);
  eyes(sb, .25, .2, 1.22, .1, true); smile(sb, -.12, 1.28).scale.setScalar(1.5);
  const prop = grp(sb, 0, 0, -1.38);
  part(prop, SPH, STEEL, [.12, .12, .15]);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; part(prop, BOX, 0xff8a3d, [.1, .4, .03], [Math.sin(a) * .22, Math.cos(a) * .22, 0], [0, 0, -a], { t: .015 }); }
  { const hit = new THREE.Mesh(SPH, HIT); hit.scale.set(1.2, 1.2, 1.7); sb.add(hit); }

  /* ---------- 主角逻辑 ---------- */
  function swim(an, dt) {
    const tgt = an.show ? 0 : an.sleep ? .3 : 1;
    an.sw += (tgt - an.sw) * Math.min(1, dt * 2);
    an.sink += ((an.sleep && an.swim !== 'crab' ? -.3 : 0) - an.sink) * Math.min(1, dt * 1.5);
    an.tt += dt * (an.sleep ? .45 : 1);
    const w = an.sw, t = an.tt, ph = an.ph, mv = an.mv, [rx, rz] = an.rad;
    if (an.swim === 'swim') {
      const th = t * .55 + ph;
      mv.position.set(Math.cos(th) * rx * w, Math.sin(t * 1.3 + ph) * .18 * w + an.sink, Math.sin(th) * rz * w);
      mv.rotation.y = -Math.sin(th) * .55 * w;
    } else if (an.swim === 'hover') {
      const th = t * .5 + ph;
      mv.position.set(Math.sin(th) * rx * w, Math.sin(t * 1.1 + ph) * .15 * w + an.sink * .5, Math.sin(th * 2) * rz * w);
      mv.rotation.y = Math.sin(th) * .2 * w;
    } else if (an.swim === 'crab') {
      const th = t * .5 + ph;
      mv.position.set(Math.sin(th) * rx * w, 0, 0);
      an.walkIdle = an.sleep ? 0 : Math.abs(Math.cos(th)) * w;
    } else {   // 水母：一缩一放往上浮，再慢慢沉
      const c = (t * .62 + ph) % 1, jump = c < .3 ? ease(c / .3) * .14 : .14 * (1 - (c - .3) / .7);
      an.pc = c;
      mv.position.set(Math.sin(t * .21 + ph) * rx * w, (.45 * Math.sin(t * .3 + ph) + jump) * w + an.sink, 0);
    }
  }
  function startShow(an) {
    an.act = null; an.head.rotation.x = 0; an.pend = 0; an.show = { t: 0, k: 0 };
    if (night) an.wake = Math.max(an.wake, an.dur + 4);
    speak(an.line); fx.burst(headW(an, .7), 'star', 6, .8);
  }
  function runShow(an, dt) {
    const s = an.show; s.t += dt;
    while (s.k < an.ev.length && s.t >= an.ev[s.k][0]) an.ev[s.k++][1]();
    an.anim(Math.min(1, s.t / an.dur), s.t, dt);
    if (s.t >= an.dur) {
      an.show = null; an.sh.position.set(0, an.by, 0); an.sh.rotation.set(0, 0, 0); an.sh.scale.setScalar(1); an.reset?.();
      fx.burst(headW(an, .7), 'heart', 10, 1);
      ctx?.earn?.(an.i);
    }
  }
  function burstSand(p) { fx.burst(p, 'bubble', 5, .8); tintBurst(p, 'puff', 4, .7, 0xe8cf8a); tintBurst(p, 'spark', 5, .9, 0xd9b56a); }

  return {
    id: 'ocean', name: '海洋馆', music: 'ocean',
    hello: '我们来到海洋馆啦！点一点海里的小伙伴吧！',
    scene, fx, picks, actors,

    cam(mode, theta, i, por, pos, look) {
      if (mode === 'focus' && actors[i]) {
        const an = actors[i], D = (por ? 7.6 : 5.2) + an.h * .75;
        pos.copy(an.home).addScaledVector(an.dir, D); pos.y = an.h * .7 + 1.9;
        look.copy(an.home); look.y = an.ly;
      } else {
        const r = por ? 31 : 21, h = por ? 21 : 13.5, o = por ? 0 : 1.5;
        pos.set(Math.sin(theta) * r, h, Math.cos(theta) * r); look.set(Math.sin(theta) * o, .5, Math.cos(theta) * o);
      }
    },
    homeTheta: i => actors[i].ang,

    onFocus(i) {
      const an = actors[i]; if (!an) return;
      if (an.sleep) { speak(`嘘——${an.name}睡着啦。点点它，叫醒它吧！`); fx.burst(headW(an, .7), 'zzz', 2, .4); return; }
      speak(an.say); if (!an.show) an.hi = .35;
    },
    onHome() {},

    poke(i) {
      const an = actors[i]; if (!an) return;
      if (an.show || an.pend > 0) { sfx.giggle(); fx.burst(headW(an, .6), 'heart', 4, .5); return; }
      if (an.sleep) {   // 睡着的：先醒一下打个哈欠，再表演
        an.wake = 8; an.pend = 1.5; sfx.yawn(); speak(`${an.name}醒啦！啊——打个哈欠。`);
        act(an, 'shake', 1, true); fx.burst(headW(an, .6), 'bubble', 5, .6); return;
      }
      startShow(an);
    },

    onTap({ o, p, kind }) {
      const d = o.userData;
      switch (kind) {
        case 'sand': sfx.pop(); burstSand(p); break;
        case 'water': {
          if (camRef) { _w.copy(p).sub(camRef).normalize(); _v.copy(camRef).addScaledVector(_w, 9); } else _v.copy(p).setLength(12);
          fx.burst(_v, 'bubble', 8, 1.3); sfx.bubble(); later(.12, sfx.bubble); later(.25, sfx.bubble); break;
        }
        case 'chest': {
          sfx.coin(); later(.15, sfx.coin); later(.32, sfx.coin);
          if (!d.tgt) speak('哇！宝箱打开啦，好多金币！');
          d.tgt = 1; d.timer = 3.5;
          let n = 0;
          for (const c of coins) if (!c.visible && n < 5) {
            n++; const cd = c.userData; c.visible = true; cd.t = 0; cd.rest = 0;
            c.position.set((Math.random() - .5) * .6, .9, (Math.random() - .5) * .4); c.rotation.set(PI / 2, 0, 0); c.scale.set(.17, .04, .17);
            cd.v.set((Math.random() - .5) * 2.8, 3.5 + Math.random() * 1.5, -.6 + Math.random() * 2);
          }
          chest.localToWorld(_v.set(0, 1.3, 0)); fx.burst(_v, 'star', 8, 1); fx.burst(_v, 'spark', 6, .8);
          break;
        }
        case 'vent': d.boost = 2; sfx.bubble(); speak('咕噜咕噜，好多泡泡！'); break;
        case 'school': {
          d.st = 0; sfx.whoosh(); speak('小鱼游走啦！又回来啦！');
          for (const s of schools) if (s.g === o) for (const f of s.fish) f.userData.sd.set(Math.random() - .5, (Math.random() - .5) * .6, Math.random() - .5).normalize();
          fx.burst(p, 'bubble', 6, 1); break;
        }
        case 'star': d.t = 0; sfx.boing(); speak('小海星，转圈圈！'); fx.burst(p, 'star', 8, 1); break;
        case 'shell': {
          if (!d.tgt) { sfx.ding(); speak('贝壳打开啦，里面有珍珠！'); } else sfx.pop();
          d.tgt = 1; d.timer = 2.8; o.localToWorld(_v.set(0, .5, .1)); fx.burst(_v, 'spark', 8, .8); break;
        }
        case 'sub': {
          d.spin = 1; sfx.toot(); speak('黄色潜水艇，嘟嘟！');
          prop.getWorldPosition(_v); fx.burst(_v, 'bubble', 10, 1.2); break;
        }
        case 'anemone': d.wob = 1; sfx.boing(); fx.burst(p, 'heart', 4, .6); fx.burst(p, 'bubble', 4, .6); break;
        case 'conch': d.wob = 1; sfx.whistle(); fx.burst(p, 'note', 5, .8); break;
        case 'coral': d.wob = 1; sfx.boing(); fx.burst(p, 'spark', 5, .7); fx.burst(p, 'bubble', 3, .6); break;
        case 'weed': d.wob = 1; sfx.bubble(); fx.burst(p, 'bubble', 5, .7); break;
        case 'rock': d.wob = 1; sfx.thud(); fx.burst(p, 'bubble', 6, .8); break;
        default: if (p) { sfx.pop(); fx.burst(p, 'bubble', 5, .8); }
      }
    },

    update(dt, T, st) {
      camRef = st?.tPos || null;
      for (let k = timers.length - 1; k >= 0; k--) if ((timers[k].t -= dt) <= 0) { const f = timers[k].fn; timers.splice(k, 1); f(); }
      // 染色粒子用完后还原成白色
      for (let k = tinted.length - 2; k >= 0; k -= 2) { const s = tinted[k]; if (!s.visible || s.userData !== tinted[k + 1]) { s.material.color.set(0xffffff); tinted.splice(k, 2); } }

      // 主角
      for (const an of actors) {
        if (an.wake > 0) an.wake -= dt;
        an.sleep = night && an.wake <= 0 && !an.show && an.pend <= 0;
        if (an.hi > 0 && (an.hi -= dt) <= 0 && !an.show) { act(an, 'jump', .9); an.snd(); }
        if (an.pend > 0 && (an.pend -= dt) <= 0) startShow(an);
        stepActor(an, dt, T);
        swim(an, dt);
        if (an.show) runShow(an, dt);
        an.idle(an.tt, dt);
        if (an.sleep && (an.zt -= dt) < 0) { an.zt = 2.2 + Math.random() * 1.2; fx.burst(headW(an, .8), 'zzz', 1, .3); }
      }

      // 海草 / 海葵摆动，装饰弹一弹
      for (const w of weeds) {
        const a = .13 + w.root.userData.wob * .35;
        for (let k = 0; k < w.segs.length; k++) { const s = w.segs[k]; s.rotation.z = Math.sin(T * 1.4 + w.ph - k * .55) * a; s.rotation.x = Math.sin(T * 1.05 + w.ph * 1.3 - k * .5) * a * .6; }
      }
      for (const an of anems) {
        const a = 1 + an.g.userData.wob * 2.5;
        for (let k = 0; k < an.tents.length; k++) { const t = an.tents[k]; t.rotation.x = Math.sin(T * 1.8 + k) * .22 * a; t.rotation.z = Math.cos(T * 1.5 + k * 1.3) * .18 * a; }
      }
      for (const g of wobs) {
        const d = g.userData; if (d.wob <= 0) continue;
        d.wob = Math.max(0, d.wob - dt * 1.6); const q = Math.sin(d.wob * 20) * d.wob;
        g.scale.set(d.bs * (1 + q * .1), d.bs * (1 - q * .08), d.bs * (1 + q * .1));
      }

      // 光束微微闪
      for (let k = 0; k < beams.length; k++) { const b = beams[k]; b.material.opacity = (night ? .05 : .12) * (.7 + .3 * Math.sin(T * .6 + b.userData.ph)); }

      // 宝箱 + 金币
      const cd = chest.userData;
      cd.open += (cd.tgt - cd.open) * Math.min(1, dt * 7); lid.rotation.x = -cd.open * 1.9;
      if (cd.tgt && (cd.timer -= dt) <= 0) { cd.tgt = 0; later(.25, sfx.thud); }
      for (const c of coins) {
        if (!c.visible) continue; const d = c.userData; d.t += dt;
        if (!d.rest) {
          d.v.y -= 9 * dt; c.position.addScaledVector(d.v, dt); c.rotation.y += dt * 9;
          if (d.v.y < 0 && c.position.y < .85 && Math.abs(c.position.x) < .7 && Math.abs(c.position.z) < .45) c.visible = false;
          else if (c.position.y < .05) { c.position.y = .05; d.rest = 1; c.rotation.set(0, c.rotation.y, 0); }
        } else if (d.t > 3) { const s = Math.max(0, 1 - (d.t - 3) * 3); c.scale.set(.17 * s + .001, .04 * s + .001, .17 * s + .001); if (s <= 0) c.visible = false; }
      }

      // 火山口冒泡泡
      const vd = vent.userData;
      if ((vd.t -= dt) < 0) { vd.t = vd.boost > 0 ? .09 : .4; fx.burst(ventTop, 'bubble', vd.boost > 0 ? 2 : 1, vd.boost > 0 ? .7 : .25); }
      if (vd.boost > 0) { vd.boost -= dt; if ((vd.bt -= dt) < 0) { vd.bt = .2; sfx.bubble(); } vent.scale.y = 1 + Math.sin(T * 25) * .04; } else vent.scale.y = 1;
      // 环境小泡泡
      if ((amb -= dt) < 0) { amb = .7; _v.set((Math.random() - .5) * 16, .2, (Math.random() - .5) * 16); fx.burst(_v, 'bubble', 1, .3); }

      // 海星
      for (const g of stars) {
        const d = g.userData; if (d.t >= 1) continue;
        d.t = Math.min(1, d.t + dt * 1.1); g.position.y = Math.sin(d.t * PI) * 1.1; g.rotation.y = d.ry + ease(d.t) * TAU * 2;
      }
      // 贝壳
      for (const c of clams) {
        const d = c.g.userData;
        if (d.tgt && (d.timer -= dt) <= 0) { d.tgt = 0; sfx.pop(); }
        d.open += (d.tgt - d.open) * Math.min(1, dt * 6); c.top.rotation.x = -d.open * .9;
        c.pearl.visible = d.open > .25; if (c.pearl.visible) c.pearl.scale.setScalar(.17 * Math.min(1, d.open * 1.4) * (1 + Math.sin(T * 5) * .05));
      }
      // 小鱼群：绕圈游；点了四散再聚拢
      for (const s of schools) {
        const d = s.g.userData; d.st += dt;
        const off = d.st < .35 ? ease(d.st / .35) : Math.max(0, 1 - (d.st - .35) / 2.2);
        s.g.rotation.y += dt * d.speed * (1 + off * 1.5);
        for (let k = 0; k < s.fish.length; k++) {
          const f = s.fish[k], u = f.userData;
          f.position.copy(u.hp).addScaledVector(u.sd, off * 2.6);
          f.rotation.y = u.ry + Math.sin(T * 9 + k) * .2;
        }
      }
      // 潜水艇
      const sd = sub.userData;
      sd.a += dt * (.07 + sd.spin * .2);
      sub.position.set(Math.sin(sd.a) * 6.8, 5.6 + Math.sin(T * .8) * .25, Math.cos(sd.a) * 6.8); sub.rotation.y = sd.a + PI / 2;
      sb.rotation.z = Math.sin(T * .9) * .06; sb.rotation.x = Math.sin(T * .7) * .04;
      prop.rotation.z += dt * (5 + sd.spin * 35);
      if ((sd.bt -= dt) < 0) { sd.bt = sd.spin > 0 ? .08 : .6; prop.getWorldPosition(_v); fx.burst(_v, 'bubble', sd.spin > 0 ? 2 : 1, .4); }
      sd.spin = Math.max(0, sd.spin - dt * .4);
    },

    setNight(on) {
      night = !!on;
      scene.background = night ? NIGHT_BG : DAY_BG; scene.fog.color.set(night ? NIGHT_FOG : DAY_FOG);
      L.hemi.intensity = night ? 1.05 : 1.7; L.hemi.color.set(night ? 0x8fb0ff : 0xdaf6ff); L.hemi.groundColor.set(night ? 0x2a4f9a : 0x3d8fc4);
      L.sun.intensity = night ? .8 : 2.1; L.sun.color.set(night ? 0xa9b9ff : 0xf0fdff);
      for (const b of beams) b.material.color.set(night ? 0x9fb4ff : 0xeefcff);
      for (const g of glows) g.m.material = night ? g.night : g.day;
      for (const an of actors) { an.wake = 0; if (an.show) an.reset?.(); if (an.show) an.ci = -1; }
    },

    attract() {
      const an = actors[(Math.random() * N) | 0];
      if (!an.sleep && !an.show && act(an, 'jump')) fx.burst(headW(an, .6), 'bubble', 5, .6);
    },

    celebrate() {
      actors.forEach((an, k) => later(k * .15, () => { if (!an.show) { an.act = null; act(an, 'spin', 1.2); } fx.burst(headW(an, .8), 'star', 10, 1.2); }));
      vent.userData.boost = 2;
    },
  };
}
