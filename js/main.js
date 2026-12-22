// 主控：渲染循环、点击拾取、镜头、星星栏、场景切换、昼夜/音乐/声音按钮
import { THREE, V3 } from './core.js';
import { audio, initAudio, sfx, speak, playMusic, setMusic, setMuted, suspendAudio } from './audio.js';
import createZoo from './zoo.js';

const $ = s => document.querySelector(s);
const cv = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const camera = new THREE.PerspectiveCamera(45, 1, .1, 300);

/* ---------- 加载场景（海洋馆/农场单独加载，某个出错也不影响其他） ---------- */
const scenes = [];
function add(create) {
  const ctx = {}; const S = create(ctx); ctx.earn = i => earn(S, i);
  S.fed = Array(S.actors.length).fill(false); S.theta = .4; scenes.push(S);
}
add(createZoo);
for (const r of await Promise.allSettled([import('./ocean.js'), import('./farm.js'), import('./dino.js'), import('./abc.js'), import('./home.js')])) {
  if (r.status === 'fulfilled') { try { add(r.value.default); } catch (e) { console.error(e); } } else console.error(r.reason);
}

let S = scenes[0], mode = 'overview', cur = 0, thetaS = S.theta, idle = 0, welcomed = false, night = false, busy = false;
const camPos = new V3(0, 42, 62), camLook = new V3(), tPos = new V3(), tLook = new V3();
const st = { mode, cur, por: false, tPos, tLook, night };

/* ---------- 头像贴纸：用 3D 场景实时拍 ---------- */
function portraits(Sc) {
  const P = 192, rt = new THREE.WebGLRenderTarget(P, P), pc = new THREE.PerspectiveCamera(34, 1, .1, 100), buf = new Uint8Array(P * P * 4);
  const lut = new Uint8Array(256).map((_, v) => { const c = v / 255; return Math.round(255 * (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055)); });
  Sc.scene.updateMatrixWorld(true);
  for (const an of Sc.actors) {
    const h = an.head.getWorldPosition(new V3());
    pc.position.copy(h).addScaledVector(an.dir, an.pd || 3.3).add(new V3(0, .3, 0)); pc.lookAt(h);
    renderer.setRenderTarget(rt); renderer.render(Sc.scene, pc); renderer.readRenderTargetPixels(rt, 0, 0, P, P, buf);
    const c = document.createElement('canvas'); c.width = c.height = P; const x = c.getContext('2d'), img = x.createImageData(P, P);
    for (let r = 0; r < P; r++) for (let q = 0; q < P * 4; q++) { const v = buf[(P - 1 - r) * P * 4 + q]; img.data[r * P * 4 + q] = q % 4 === 3 ? 255 : lut[v]; }
    x.putImageData(img, 0, 0); an.img = c.toDataURL('image/png');
  }
  renderer.setRenderTarget(null); rt.dispose();
}

/* ---------- 界面 ---------- */
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/></svg>';
const bar = $('#bar'), bubble = $('#bubble'), sceneBar = $('#scenes'), tools = $('#tools');
function renderBar() {
  bar.classList.toggle('many', S.actors.length > 10); // 字母乐园 26 个：星星栏改成可左右滑动的一排
  bar.scrollLeft = 0;
  bar.innerHTML = S.actors.map((an, k) => `<button class="slot${S.fed[k] ? ' on' : ''}" data-i="${k}" aria-label="${an.name}" style="--n:${S.actors.length};background-image:url(${an.img})">${STAR}</button>`).join('');
}
const updateBar = () => bar.querySelectorAll('.slot').forEach((b, k) => b.classList.toggle('on', S.fed[k]));
function renderScenes() {
  sceneBar.innerHTML = scenes.map((s, k) => `<button class="scn${s === S ? ' on' : ''}" data-k="${k}" aria-label="${s.name}" style="background-image:url(${s.actors[0].img})"></button>`).join('');
}
// 特写时的互动道具按钮（场景提供 tools 才显示，比如动物园的洗澡、抛球、帽子）
function renderTools() { tools.innerHTML = (S.tools || []).map(t => `<button class="btn tool" data-t="${t.id}" aria-label="${t.name}" style="--c:${t.c}">${t.svg}</button>`).join(''); }
tools.onclick = e => { const b = e.target.closest('.tool'); if (b && mode === 'focus') { idle = 0; S.tool?.(b.dataset.t, cur); } };
bar.onclick = e => { const b = e.target.closest('.slot'); if (b) focus(+b.dataset.i); };
sceneBar.onclick = e => { const b = e.target.closest('.scn'); if (b) switchScene(scenes[+b.dataset.k]); };

function focus(i) {
  const n = S.actors.length; i = (i + n) % n; const an = S.actors[i];
  mode = 'focus'; cur = i; document.body.classList.add('focus');
  bubble.style.setProperty('--c', an.c); bubble.querySelector('img').src = an.img || ''; bubble.querySelector('span').textContent = an.name;
  bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
  const b = bar.children[i];
  if (b && bar.scrollWidth > bar.clientWidth) {
    const left = Math.max(0, Math.min(bar.scrollWidth - bar.clientWidth, b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2));
    bar.scrollTo({ left, behavior: 'smooth' });
    setTimeout(() => { if (Math.abs(bar.scrollLeft - left) > 4) bar.scrollLeft = left; }, 700); // 平滑滚动被打断时兜底
  }
  sfx.pop(); S.onFocus?.(i);
}
function goHome() {
  if (mode !== 'focus') return; mode = 'overview'; S.theta = thetaS = S.homeTheta?.(cur) ?? S.theta;
  document.body.classList.remove('focus'); sfx.pop(); S.onHome?.();
}
function earn(Sc, i) {
  if (Sc.fed[i]) return; Sc.fed[i] = true; if (Sc === S) updateBar();
  setTimeout(sfx.chime, 650);
  if (Sc.fed.every(Boolean)) setTimeout(() => celebrate(Sc), 2300);
}
function celebrate(Sc) {
  if (Sc !== S) return;
  sfx.tada(); speak('太棒了！宝宝真棒！'); Sc.celebrate?.();
  for (let k = 0; k < 8; k++) setTimeout(() => Sc.fx.burst(camLook.clone().add(new V3((Math.random() - .5) * 6, 1.5 + Math.random() * 2.5, (Math.random() - .5) * 6)), k % 2 ? 'heart' : 'star', 16, 2), k * 280);
  setTimeout(() => { Sc.fed.fill(false); if (Sc === S) updateBar(); }, 8000);
}
function switchScene(N) {
  if (N === S || busy) return; busy = true; sfx.whoosh();
  if (mode === 'focus') goHome();
  const w = $('#wipe'); w.classList.add('on');
  setTimeout(() => {
    S.onHome?.(); S = N; thetaS = S.theta; S.setNight?.(night);
    S.cam('overview', thetaS, 0, st.por, tPos, tLook); camPos.copy(tPos).multiplyScalar(1.6); camLook.copy(tLook);
    renderBar(); renderScenes(); renderTools(); playMusic(night ? 'night' : S.music); speak(S.hello);
    w.classList.remove('on'); busy = false;
  }, 500);
}

/* ---------- 点击 / 拖动 ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  for (const h of ray.intersectObjects(S.picks, true)) {
    let o = h.object; while (o && !o.userData.kind) o = o.parent;
    if (o && o.visible) return { o, p: h.point, kind: o.userData.kind };
  }
}
function tap(x, y) {
  const h = pick(x, y);
  if (!welcomed) { welcomed = true; playMusic(night ? 'night' : S.music); if (h?.kind !== 'actor') speak(S.hello); }
  if (!h) return;
  if (h.kind === 'actor') { const i = h.o.userData.i; mode === 'focus' && i === cur ? S.poke?.(i) : focus(i); }
  else S.onTap?.(h);
}
const downs = new Map();
addEventListener('pointerdown', initAudio, { capture: true });
cv.addEventListener('pointerdown', e => { downs.set(e.pointerId, { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, rub: 0, rev: 0 }); idle = 0; });
cv.addEventListener('pointermove', e => {
  const d = downs.get(e.pointerId); if (!d) return;
  const mx = e.clientX - d.lx, my = e.clientY - d.ly;
  if (mode === 'overview' && downs.keys().next().value === e.pointerId) S.theta -= mx * .007;
  else if (mode === 'focus' && S.rub) {   // 特写时手指在动物身上来回摸 = 挠痒痒
    for (const [v, k] of [[mx, 'sx'], [my, 'sy']]) if (Math.abs(v) > 2) { const sg = Math.sign(v); if (d[k] && d[k] !== sg) d.rev++; d[k] = sg; }
    const now = performance.now();
    if (now - (d.pt || 0) > 40) { d.pt = now; const h = pick(e.clientX, e.clientY); d.on = h?.kind === 'actor' && h.o.userData.i === cur ? h.p : null; }
    if (d.on) { const m = Math.hypot(mx, my); d.rub += m; S.rub(cur, m, d.on); }
  }
  d.lx = e.clientX; d.ly = e.clientY;
});
const up = e => {
  const d = downs.get(e.pointerId); if (!d) return; downs.delete(e.pointerId); if (e.type === 'pointercancel') return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (d.rub > 60 && d.rev >= 2) return;   // 刚才是在挠痒痒，不算点击也不算翻页
  if (Math.hypot(dx, dy) < 16) tap(e.clientX, e.clientY);
  else if (mode === 'focus' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) focus(cur + (dx < 0 ? 1 : -1));
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
$('#prev').onclick = () => focus(cur - 1); $('#next').onclick = () => focus(cur + 1); $('#home').onclick = goHome;
$('#snd').onclick = e => { setMuted(!audio.muted); e.currentTarget.classList.toggle('off', audio.muted); };
$('#mus').onclick = e => { setMusic(!audio.musicOn); e.currentTarget.classList.toggle('off', !audio.musicOn); if (audio.musicOn) playMusic(night ? 'night' : S.music); };
$('#night').onclick = () => {
  night = !night; document.body.classList.toggle('night', night); S.setNight?.(night);
  playMusic(night ? 'night' : S.music); sfx.chime(); speak(night ? S.sayNight || '天黑啦，小动物们睡觉啦，晚安！' : S.sayDay || '天亮啦！小动物们起床啦！');
};
document.addEventListener('visibilitychange', () => suspendAudio(document.hidden));

/* ---------- 每帧 ---------- */
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 58 : 42; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
for (const Sc of scenes) { try { portraits(Sc); } catch (e) { console.error(e); } }
renderBar(); renderScenes(); renderTools();
let last = performance.now(), T = 0;
function step(dt) {
  T += dt; idle += dt; const por = camera.aspect < 1, k = 1 - Math.exp(-dt * 3);
  if (mode === 'overview') {
    if (idle > 5 && !downs.size) S.theta += dt * .05;
    if (idle > 8) { idle = 4; S.attract?.(); }
    thetaS += (S.theta - thetaS) * Math.min(1, dt * 8);
  }
  S.cam(mode, thetaS, cur, por, tPos, tLook);
  camPos.lerp(tPos, k); camLook.lerp(tLook, k); camera.position.copy(camPos); camera.lookAt(camLook);
  Object.assign(st, { mode, cur, por, night });
  S.update(dt, T, st); S.fx.update(dt);
}
renderer.setAnimationLoop(now => { const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt); renderer.render(S.scene, camera); });
requestAnimationFrame(() => $('#loading').classList.add('off'));
// 调试用：window.__game.step(秒) 快进；focus(i)；go(场景序号)
window.__game = { step: s => { for (let k = 0; k < s * 60; k++) step(1 / 60); }, focus, goHome, go: k => switchScene(scenes[k]), camera, THREE, get S() { return S; }, scenes };
