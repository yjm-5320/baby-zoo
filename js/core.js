// 公共 3D 工具：卡通材质、描边、拼装零件、粒子、通用动物动画
import * as THREE from 'three';
export { THREE };
export const V3 = THREE.Vector3, UP = new V3(0, 1, 0), PI = Math.PI, TAU = Math.PI * 2;
export const seeded = (s = 11) => () => (s = s * 16807 % 2147483647) / 2147483647;
export const ease = u => u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
export const back = u => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
export const clamp01 = u => Math.max(0, Math.min(1, u));

/* ---------- 卡通材质 + 描边 ---------- */
const gm = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1);
gm.minFilter = gm.magFilter = THREE.NearestFilter; gm.needsUpdate = true;
const mats = {};
/** 同色共享的卡通材质 */
export const M = c => mats[c] ||= new THREE.MeshToonMaterial({ color: c, gradientMap: gm });
/** 发光材质（夜晚的灯、水母等），不受光照影响 */
const glows = {};
export const GLOW = c => glows[c] ||= new THREE.MeshBasicMaterial({ color: c });
export const OUT = new THREE.MeshBasicMaterial({ color: 0x3b2b2b, side: THREE.BackSide });
export const HIT = new THREE.MeshBasicMaterial({ visible: false });
export const SPH = new THREE.SphereGeometry(1, 28, 18), CYL = new THREE.CylinderGeometry(1, 1, 1, 20),
  CONE = new THREE.ConeGeometry(1, 1, 18), BOX = new THREE.BoxGeometry(1, 1, 1),
  SMILE = new THREE.TorusGeometry(.07, .02, 6, 14, Math.PI);
const tori = {};
/** 圆环（可只取一段弧）：TOR(半径, 管粗, 弧度) */
export const TOR = (r, t, arc = TAU) => tori[`${r},${t},${arc}`] ||= new THREE.TorusGeometry(r, t, 10, 28, arc);
export const noop = () => {};

/**
 * 拼一个零件。geo 都是单位尺寸，用 s=[sx,sy,sz] 控制大小（球体 s 就是半径）。
 * o.out=false 不描边；o.shadow=false 不投影；o.t 描边粗细（默认 .03）；o.mat 指定材质
 */
export function part(par, geo, col, s, p, r, o = {}) {
  const m = new THREE.Mesh(geo, o.mat || M(col));
  m.scale.set(...s); if (p) m.position.set(...p); if (r) m.rotation.set(...r);
  m.castShadow = o.shadow !== false;
  if (o.out !== false) {
    const t = o.t || .03, h = new THREE.Mesh(geo, OUT);
    h.scale.set(1 + t / s[0], 1 + t / s[1], 1 + t / s[2]); h.raycast = noop; m.add(h);
  }
  par.add(m); return m;
}
export const flat = { out: false, shadow: false };
export const grp = (par, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); return g; };
/** 椭球表面 z 坐标：方便把眼睛贴在头的表面 */
export const ez = (a, b, c, x, y) => c * Math.sqrt(Math.max(0, 1 - (x / a) ** 2 - (y / b) ** 2));
/** 一对卡通眼睛，返回两个 Group（眨眼时缩放 scale.y） */
export function eyes(h, x, y, z, r = .1, white) {
  const o = [];
  for (const s of [-1, 1]) {
    const g = grp(h, s * x, y, z);
    if (white) part(g, SPH, 0xffffff, [r * 1.3, r * 1.4, r * .5], [0, 0, -.015], 0, flat);
    part(g, SPH, 0x1d1d2b, [r, r * 1.18, r * .55], 0, 0, flat);
    part(g, SPH, 0xffffff, [r * .38, r * .38, r * .2], [r * .3, r * .42, r * .45], 0, flat);
    o.push(g);
  }
  return o;
}
export const cheeks = (h, x, y, z) => { for (const s of [-1, 1]) part(h, SPH, 0xff9eb5, [.1, .065, .03], [s * x, y, z], [0, s * .5, 0], flat); };
export const smile = (h, y, z, c = 0x5a2d2d) => part(h, SMILE, c, [1, 1, 1], [0, y, z], [0, 0, Math.PI], flat);

/* ---------- 天空 / 灯光 ---------- */
export function skyTexture(stops) {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** 标准灯光：半球光 + 投影太阳光，返回 {hemi, sun} 以便昼夜切换时调亮度/颜色 */
export function addLights(scene, { sky = 0xffffff, ground = 0xa8d98f, hemi = 1.6, sun = 2.4, sunColor = 0xfff2d8, sunPos = [16, 30, 14], size = 26 } = {}) {
  const h = new THREE.HemisphereLight(sky, ground, hemi); scene.add(h);
  const s = new THREE.DirectionalLight(sunColor, sun); s.position.set(...sunPos); s.castShadow = true;
  s.shadow.mapSize.set(2048, 2048);
  Object.assign(s.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 90 });
  s.shadow.bias = -.0004; s.shadow.normalBias = .03; scene.add(s);
  return { hemi: h, sun: s };
}

/* ---------- 粒子 ---------- */
function tex(fn) {
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  x.translate(48, 50); x.lineWidth = 7; x.strokeStyle = '#fff'; x.lineJoin = 'round'; fn(x);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const starPath = (x, r1 = 40, r2 = 17) => { x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? r2 : r1, a = k / 10 * TAU - PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); };
let TX;
const textures = () => TX ||= {
  heart: tex(x => { x.fillStyle = '#ff5c8a'; x.beginPath(); x.moveTo(0, 30); x.bezierCurveTo(-48, -2, -28, -42, 0, -20); x.bezierCurveTo(28, -42, 48, -2, 0, 30); x.stroke(); x.fill(); }),
  star: tex(x => { x.fillStyle = '#ffd23f'; starPath(x); x.stroke(); x.fill(); }),
  bubble: tex(x => { x.fillStyle = '#bfefff55'; x.strokeStyle = '#e8fbff'; x.lineWidth = 5; x.beginPath(); x.arc(0, -2, 36, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-13, -16, 9, 6, -.6, 0, TAU); x.fill(); }),
  note: tex(x => { x.fillStyle = '#7c6cff'; x.beginPath(); x.ellipse(-10, 22, 15, 11, -.4, 0, TAU); x.moveTo(3, 20); x.rect(1, -32, 7, 52); x.rect(1, -32, 28, 9); x.stroke(); x.fill(); }),
  zzz: tex(x => { x.font = 'bold 72px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#9fb4ff'; x.strokeText('Z', 0, 0); x.fillText('Z', 0, 0); }),
  puff: tex(x => { x.fillStyle = '#ffffff'; x.strokeStyle = '#e6eef5'; x.beginPath(); for (const [cx, cy, r] of [[-16, 6, 22], [14, 6, 22], [0, -12, 24]]) { x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, TAU); } x.stroke(); x.fill(); }),
  gas: tex(x => { x.fillStyle = '#d9e86a'; x.strokeStyle = '#b3c43f'; x.beginPath(); for (const [cx, cy, r] of [[-16, 6, 22], [14, 6, 22], [0, -12, 24]]) { x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, TAU); } x.stroke(); x.fill(); }),
  drop: tex(x => { x.fillStyle = '#5ec8ff'; x.beginPath(); x.moveTo(0, -38); x.bezierCurveTo(26, -4, 26, 30, 0, 30); x.bezierCurveTo(-26, 30, -26, -4, 0, -38); x.stroke(); x.fill(); }),
  spark: tex(x => { x.fillStyle = '#fff6a8'; starPath(x, 42, 9); x.fill(); }),
};
// 每种粒子的运动参数：g 重力（负数=往上飘）、vy 初速度范围、sz 大小范围、sp 水平扩散、grow 变大速度、life 寿命
const KIND = {
  heart: { g: 2.4, vy: [1.8, 4.4], sz: [.35, .65], sp: 3, life: [1, 1.6] },
  star: { g: 2.4, vy: [1.8, 4.4], sz: [.35, .65], sp: 3, life: [1, 1.6] },
  spark: { g: 0, vy: [-.5, .8], sz: [.25, .5], sp: 2, life: [.5, .9] },
  bubble: { g: -1.6, vy: [.3, 1], sz: [.18, .45], sp: 1, life: [1.6, 2.6] },
  note: { g: -.6, vy: [.6, 1.4], sz: [.35, .55], sp: 1.5, life: [1.2, 1.8] },
  zzz: { g: -.2, vy: [.5, .8], sz: [.3, .5], sp: .4, life: [1.6, 2.2] },
  puff: { g: -.6, vy: [.4, 1], sz: [.5, .9], sp: 1, life: [1, 1.6], grow: 1.2 },
  gas: { g: -.3, vy: [.2, .6], sz: [.35, .6], sp: 1.2, life: [1.2, 1.8], grow: 1.4 },   // 放屁的小黄烟
  drop: { g: 12, vy: [-2, -.5], sz: [.14, .24], sp: .4, life: [.6, 1] },
};
const rr = ([a, b]) => a + Math.random() * (b - a);
/** 每个场景一份粒子池：burst(位置, 种类, 数量, 扩散倍数) */
export class Particles {
  constructor(scene, n = 220) {
    const T = textures();
    this.s = [...Array(n)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.star, transparent: true, depthWrite: false })); s.visible = false; s.raycast = noop; scene.add(s); return s; });
  }
  burst(p, kind = 'star', n = 10, sp = 1) {
    const T = textures(), K = KIND[kind] || KIND.star;
    for (let k = 0; k < n; k++) {
      const s = this.s.find(s => !s.visible); if (!s) return;
      s.visible = true; s.material.map = T[kind] || T.star; s.position.copy(p);
      const h = K.sp * sp;
      s.userData = { v: new V3((Math.random() - .5) * h, rr(K.vy), (Math.random() - .5) * h), life: 0, max: rr(K.life), sz: rr(K.sz), K };
    }
  }
  update(dt) {
    for (const s of this.s) if (s.visible) {
      const d = s.userData; d.life += dt; d.v.y -= d.K.g * dt; s.position.addScaledVector(d.v, dt);
      s.scale.setScalar(d.sz * Math.min(1, d.life * 8) * (1 + (d.K.grow || 0) * d.life));
      s.material.opacity = 1 - (d.life / d.max) ** 2; if (d.life > d.max) s.visible = false;
    }
  }
}

/* ---------- 通用动物动画 ----------
 * actor 至少包含：a（整体跳跃/旋转的 Group）、head（头 Group）、eyes（eyes() 的返回值）
 * 可选：tail、extra(T, act, u)、base（a 的基准 y）、ph（相位）
 * 动作：an.act = {type:'jump'|'spin'|'eat'|'dance'|'shake', t:0, dur:秒}
 */
export function stepActor(an, dt, T) {
  an.ph ??= Math.random() * 6; an.blink ??= 2 + Math.random() * 3; an.base ??= an.a.position.y;
  let y = Math.sin(T * 2.4 + an.ph) * .03, ry = 0, rz = 0, sq = 1, u = 0;
  if (an.act) {
    an.act.t += dt; u = Math.min(1, an.act.t / an.act.dur); const ty = an.act.type;
    if (ty === 'jump' || ty === 'spin') { y += 4 * 1.1 * u * (1 - u); if (ty === 'spin') ry = ease(u) * TAU; sq = u < .12 ? 1 - u * 1.5 : 1 + Math.sin(u * PI) * .08; }
    else if (ty === 'eat') an.head.rotation.x = Math.sin(u * PI * 6) * .22;
    else if (ty === 'dance') { rz = Math.sin(u * PI * 6) * .25; y += Math.abs(Math.sin(u * PI * 6)) * .3; }
    else if (ty === 'shake') ry = Math.sin(u * PI * 8) * .35 * (1 - u);
    if (u >= 1) { an.act = null; an.head.rotation.x = 0; }
  }
  an.a.position.y = an.base + y; an.a.rotation.y = ry; an.a.rotation.z = rz;
  an.a.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  an.head.rotation.z = Math.sin(T * 1.5 + an.ph) * .07;
  if (an.tail) an.tail.rotation.y = Math.sin(T * 3 + an.ph) * .5;
  an.blink -= dt;
  const shut = an.sleep || an.blink < 0;
  an.eyes?.forEach(e => e.scale.y = shut ? .12 : 1);
  if (an.blink < -.13) an.blink = 2 + Math.random() * 3;
  an.extra?.(T, an.act, u);
}
/* ---------- 喂食助手：看某只动物时，镜头右下方飘出食物，点一下飞进嘴里 ----------
 * const feeder = new Feeder(scene, fx, picks);
 * 每帧：feeder.update(dt, T, st, { build: i => g => {...画食物...}, mouthOf: i => V3世界坐标, eaten: i => {...} })
 * onTap 里 kind==='food' 时：feeder.feed()；onFocus 时：feeder.reset()
 */
const _f = new V3(), _r = new V3(), _u = new V3();
export class Feeder {
  constructor(scene, fx, picks) { this.scene = scene; this.fx = fx; this.picks = picks; this.f = null; this.timer = 0; }
  drop() { if (this.f) { this.scene.remove(this.f.obj); const k = this.picks.indexOf(this.f.obj); if (k >= 0) this.picks.splice(k, 1); this.f = null; } }
  reset(delay = 1.2) { this.drop(); this.timer = delay; }
  feed() { if (!this.f || this.f.phase !== 'float') return false; this.f.phase = 'fly'; this.f.t = 0; this.f.from = this.f.obj.position.clone(); return true; }
  update(dt, T, st, { build, mouthOf, eaten }) {
    if (st.mode !== 'focus') { this.drop(); return; }
    if (this.f && this.f.i !== st.cur) this.reset();
    if (!this.f) {
      if ((this.timer -= dt) > 0) return;
      const g = new THREE.Group(); build(st.cur)(g);
      const hit = new THREE.Mesh(SPH, HIT); hit.scale.setScalar(.9); g.add(hit);
      g.userData.kind = 'food'; g.scale.setScalar(.01); this.scene.add(g); this.picks.unshift(g);
      this.f = { obj: g, i: st.cur, phase: 'float', t: 0, spark: 0 }; return;
    }
    const f = this.f, o = f.obj, por = st.por; f.t += dt;
    if (f.phase === 'float') {
      _f.subVectors(st.tLook, st.tPos).normalize(); _r.crossVectors(_f, UP).normalize(); _u.crossVectors(_r, _f);
      o.position.copy(st.tPos).addScaledVector(_f, 3.6).addScaledVector(_r, por ? .28 : 1.3).addScaledVector(_u, (por ? -1.25 : -.85) + Math.sin(T * 3) * .08);
      o.rotation.y += dt * 1.4; o.scale.setScalar((por ? .8 : 1.1) * back(Math.min(1, f.t * 2.5)));
      if ((f.spark -= dt) < 0) { f.spark = 1.1; this.fx.burst(o.position, 'star', 3, .4); }
    } else {
      const u = Math.min(1, f.t / .65), to = mouthOf(f.i);
      o.position.lerpVectors(f.from, to, ease(u)); o.position.y += Math.sin(u * PI) * 1.1; o.scale.multiplyScalar(1 - dt * 1.2);
      if (u >= 1) { const i = f.i; this.drop(); this.timer = 2.6; eaten(i); }
    }
  }
}

/** 让动物做个动作（正在做别的动作时忽略，force=true 强制打断） */
export function act(an, type = 'jump', dur = 1, force) { if (an.act && !force) return false; an.act = { type, t: 0, dur }; return true; }
