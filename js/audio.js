// 声音：合成音效、合成动物叫声、原创背景音乐（音序器）、中文语音
let ac = null, sfxBus = null, musicBus = null, voice = null;
export const audio = { muted: false, musicOn: true };

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    sfxBus = ac.createGain(); sfxBus.gain.value = 1; sfxBus.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = audio.musicOn ? .8 : 0; musicBus.connect(ac.destination);
    if (cur) { t0 = ac.currentTime + .15; idx = 0; loops = 0; }
    setInterval(tick, 80);
  } catch (e) { ac = null; }
}

/* ---------- 基础合成 ---------- */
function tone(f0, f1, dur, type = 'sine', vol = .25, delay = 0, bus = sfxBus) {
  if (!ac || (bus === sfxBus && audio.muted)) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .05);
}
function noise(dur = .18, vol = .5, freq = 1600, type = 'bandpass', delay = 0) {
  if (!ac || audio.muted) return;
  const b = ac.createBuffer(1, ac.sampleRate * dur | 0, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = type; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(sfxBus); s.start(ac.currentTime + delay);
}
/** 带颤音、经过滤波的“嗓音”，用来做动物叫声 */
function voiceTone({ f0, f1, dur, type = 'sawtooth', vol = .2, vib = 0, vibRate = 6, lp = 1200, q = 1, delay = 0 }) {
  if (!ac || audio.muted) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur);
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vibRate; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + .05); }
  f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = q;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .05); g.gain.setValueAtTime(vol, t + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(f).connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + .05);
}

/* ---------- 音效（全部可直接调用） ---------- */
export const sfx = {
  pop: () => tone(520, 1150, .13, 'sine', .3),
  boing: () => { tone(200, 560, .22, 'triangle', .3); tone(560, 300, .22, 'triangle', .2, .22); },
  chomp: () => { for (let k = 0; k < 4; k++) tone(320, 110, .08, 'square', .09, k * .2); },
  chime: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, f * 1.01, .4, 'sine', .22, k * .11)),
  bang: () => { noise(.2, .7, 1400); tone(900, 200, .12, 'sine', .2); },
  drip: () => tone(900, 1600, .1, 'sine', .22),
  thud: () => tone(180, 90, .18, 'sine', .35),
  tada: () => [523, 659, 784, 1047, 784, 1047].forEach((f, k) => tone(f, f, .45, 'triangle', .2, k * .13)),
  whoosh: () => noise(.5, .35, 700, 'bandpass'),
  splash: () => { noise(.35, .5, 900, 'lowpass'); tone(600, 1400, .08, 'sine', .15, .05); },
  bubble: () => { const f = 500 + Math.random() * 400; tone(f, f * 2.2, .09, 'sine', .22); },
  coin: () => { tone(988, 988, .08, 'square', .1); tone(1319, 1319, .3, 'square', .1, .08); },
  ding: () => tone(1568, 1560, .6, 'sine', .2),
  giggle: () => { for (let k = 0; k < 5; k++) tone(700 + k * 40, 900 + k * 40, .07, 'triangle', .18, k * .09); },
  yawn: () => voiceTone({ f0: 420, f1: 220, dur: .9, type: 'triangle', vol: .18, lp: 900 }),
  toot: () => { voiceTone({ f0: 440, f1: 440, dur: .35, type: 'square', vol: .12, lp: 1400 }); voiceTone({ f0: 554, f1: 554, dur: .5, type: 'square', vol: .12, lp: 1400, delay: .4 }); },
  honk: () => { voiceTone({ f0: 330, f1: 330, dur: .18, type: 'square', vol: .14, lp: 1600 }); voiceTone({ f0: 330, f1: 330, dur: .18, type: 'square', vol: .14, lp: 1600, delay: .25 }); },
  whistle: () => tone(1200, 2400, .25, 'sine', .15),
  // 动物叫声（合成，近似）
  roar: () => { voiceTone({ f0: 160, f1: 90, dur: .8, vol: .28, vib: 18, vibRate: 25, lp: 700, q: 4 }); noise(.7, .25, 400, 'lowpass'); },
  trumpet: () => voiceTone({ f0: 520, f1: 760, dur: .7, type: 'square', vol: .14, vib: 30, vibRate: 9, lp: 2400, q: 6 }),
  moo: () => voiceTone({ f0: 150, f1: 120, dur: 1.1, vol: .26, vib: 4, lp: 600, q: 6 }),
  baa: () => voiceTone({ f0: 330, f1: 300, dur: .7, type: 'square', vol: .14, vib: 26, vibRate: 11, lp: 1500, q: 3 }),
  oink: () => { for (let k = 0; k < 2; k++) { voiceTone({ f0: 240, f1: 180, dur: .16, vol: .22, lp: 700, q: 8, delay: k * .22 }); noise(.14, .2, 500, 'bandpass', k * .22); } },
  cluck: () => { for (let k = 0; k < 4; k++) voiceTone({ f0: 900, f1: 600, dur: .08, type: 'square', vol: .1, lp: 2500, delay: k * .14 + (k === 3 ? .1 : 0) }); },
  quack: () => { for (let k = 0; k < 2; k++) voiceTone({ f0: 560, f1: 420, dur: .2, type: 'sawtooth', vol: .16, lp: 1400, q: 10, delay: k * .26 }); },
  neigh: () => voiceTone({ f0: 900, f1: 380, dur: 1, type: 'sawtooth', vol: .14, vib: 60, vibRate: 14, lp: 2200, q: 5 }),
  meow: () => voiceTone({ f0: 500, f1: 760, dur: .5, type: 'triangle', vol: .2, lp: 1800, q: 4 }),
  woof: () => { voiceTone({ f0: 300, f1: 180, dur: .16, vol: .26, lp: 900, q: 3 }); voiceTone({ f0: 300, f1: 180, dur: .16, vol: .26, lp: 900, q: 3, delay: .22 }); },
  chirp: () => { for (let k = 0; k < 3; k++) tone(2400, 3400, .07, 'sine', .14, k * .1); },
  monkey: () => { for (let k = 0; k < 4; k++) voiceTone({ f0: 900, f1: 1300, dur: .09, type: 'triangle', vol: .18, lp: 3000, delay: k * .12 }); },
  whale: () => voiceTone({ f0: 300, f1: 600, dur: 1.6, type: 'sine', vol: .25, vib: 20, vibRate: 3, lp: 1200 }),
  dolphin: () => { for (let k = 0; k < 6; k++) tone(1800 + k * 120, 2600, .06, 'sine', .14, k * .07); },
  fart: () => { voiceTone({ f0: 120, f1: 70, dur: .65, type: 'sawtooth', vol: .32, vib: 28, vibRate: 34, lp: 520, q: 7 }); noise(.5, .18, 260, 'lowpass'); },
  sneeze: () => { voiceTone({ f0: 480, f1: 720, dur: .75, type: 'triangle', vol: .12, lp: 1600, q: 2 }); noise(.28, .9, 2600, 'highpass', .92); tone(760, 280, .16, 'square', .12, .92); },
  hiccup: () => voiceTone({ f0: 520, f1: 960, dur: .12, type: 'triangle', vol: .22, lp: 2200, q: 3 }),
  laugh: () => { for (let k = 0; k < 8; k++) voiceTone({ f0: 760 - k * 25, f1: 980 - k * 25, dur: .1, type: 'triangle', vol: .17, lp: 2600, q: 2, delay: k * .14 }); },
  shower: () => noise(2.2, .22, 3200, 'highpass'),
  key: k => { const f = [262, 294, 330, 349, 392, 440, 494, 523][k]; tone(f, f, .7, 'triangle', .28); tone(f * 2, f * 2, .4, 'sine', .08); },   // 小钢琴的一个音（0~7 对应 do 到高音 do）
  squeak: () => tone(1400, 2200, .12, 'triangle', .18),
  hoot: () => { voiceTone({ f0: 380, f1: 360, dur: .3, type: 'sine', vol: .25, lp: 800 }); voiceTone({ f0: 380, f1: 340, dur: .5, type: 'sine', vol: .25, lp: 800, delay: .4 }); },
  ribbit: () => { for (let k = 0; k < 2; k++) voiceTone({ f0: 220, f1: 260, dur: .12, type: 'square', vol: .15, vib: 80, vibRate: 40, lp: 900, delay: k * .2 }); },
};

/* ---------- 语音：中文 / 英文（播放时背景音乐自动变小） ---------- */
let voiceEn = null;
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices();
    voice = vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null;
    voiceEn = vs.find(v => /en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  } catch (e) {}
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
/**
 * 说一句话。opt.lang：'zh'（默认）或 'en'；opt.queue：true 时排在上一句后面，不打断。
 * 例：speak('A! A is for ant.', { lang: 'en' }); speak('小蚂蚁！', { queue: true });
 */
/* 妈妈的声音：voice/mom/<id>.mp3，id = FNV-1a(lang + ':' + 台词)；没有录音的台词用系统语音兜底 */
const MOM = 'voice/mom/';
let momIds = null;
const momBuf = new Map();
fetch(MOM + 'ids.json').then(r => r.ok ? r.json() : []).then(a => { momIds = new Set(a); }).catch(() => { momIds = new Set(); });
function lineId(lang, t) {
  let h = 0x811c9dc5;
  for (const c of lang + ':' + t) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
function momBuffer(id) {
  if (!momBuf.has(id)) momBuf.set(id, fetch(MOM + id + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
    .then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).catch(e => { momBuf.delete(id); throw e; }));
  return momBuf.get(id);
}
audio.voiceMiss = [];   // 调试用：没有妈妈录音、走了系统语音的台词

// 一条一条按顺序说；非 queue 的新台词会清空队列、打断正在说的
let vq = [], vCur = null, vGen = 0;
export function speak(t, opt = {}) {
  if (audio.muted) return;
  const lang = opt.lang === 'en' ? 'en' : 'zh';
  if (!opt.queue) stopSpeech();
  const id = lineId(lang, t), mom = !!(ac && momIds && momIds.has(id));
  if (!mom) audio.voiceMiss.push(lang + ':' + t);
  const item = { t, lang, id, mom, buf: mom ? momBuffer(id).catch(() => null) : null };
  vq.push(item); duck(true);
  if (!vCur) vNext();
}
function vNext() {
  vCur = vq.shift() || null;
  if (!vCur) { duck(false); return; }
  const it = vCur, g = vGen, done = () => { if (g === vGen && vCur === it) vNext(); };
  if (it.mom) it.buf.then(b => { if (g !== vGen || vCur !== it) return; b ? playBuf(it, b, done) : tts(it, done); });
  else tts(it, done);
}
function playBuf(it, b, done) {
  try {
    const s = ac.createBufferSource(), v = ac.createGain(); v.gain.value = 1;
    s.buffer = b; s.connect(v).connect(ac.destination); s.onended = done; it.src = s; s.start();
  } catch (e) { tts(it, done); }
}
function tts(it, done) {
  if (!window.speechSynthesis) { done(); return; }
  try {
    const en = it.lang === 'en', u = new SpeechSynthesisUtterance(it.t); u.lang = en ? 'en-US' : 'zh-CN';
    const v = en ? voiceEn : voice; if (v) u.voice = v;
    u.rate = en ? .8 : .92; u.pitch = 1.35;
    u.onend = u.onerror = done; speechSynthesis.speak(u);
  } catch (e) { done(); }
}
function duck(on) { if (!ac || !musicBus || !audio.musicOn) return; musicBus.gain.setTargetAtTime(on ? .3 : .8, ac.currentTime, .15); }
export function stopSpeech() {
  vGen++; vq = [];
  if (vCur && vCur.src) try { vCur.src.onended = null; vCur.src.stop(); } catch (e) {}
  vCur = null;
  try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
  duck(false);
}

/* ---------- 背景音乐：原创小曲，按主题循环 ---------- */
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => { const m = /([A-G])(#|b)?(\d)/.exec(s); return 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const seq = s => s.trim().split(/\s+/).map(t => { const [n, l] = t.split(':'); return [n === '-' ? null : n, +(l || 1)]; });
const THEMES = {
  // 动物园：蹦蹦跳跳的 C 大调
  zoo: { bpm: 112, inst: 'box',
    mel: seq('C5 E5 G5 E5 F5 A5 G5:2 E5 G5 C6 G5 A5 G5 E5:2 F5 F5 E5 E5 D5 E5 F5 D5 E5 G5 E5 D5 C5:4'),
    bass: seq('C3:2 G2:2 F2:2 C3:2 C3:2 G2:2 F2:2 C3:2 F2:2 C3:2 G2:2 G2:2 C3:2 G2:2 C3:4') },
  // 海洋馆：慢慢摇的三拍子
  ocean: { bpm: 84, inst: 'bell',
    mel: seq('E5:2 G5 A5:3 G5 E5 D5 E5:3 C5:2 D5 E5 G5 A5 G5:2 E5 D5:3 E5:2 G5 A5:2 B5 C6:3 B5 A5 G5 E5:3 D5:2 E5 C5:3'),
    bass: seq('A2:3 F2:3 C3:3 G2:3 A2:3 F2:3 G2:3 C3:3 A2:3 F2:3 C3:3 G2:3 F2:3 G2:3 C3:3') },
  // 农场：轻快的乡村小调
  farm: { bpm: 128, inst: 'pluck',
    mel: seq('G4 B4 D5 B4 C5 E5 D5 B4 A4 C5 B4 G4 A4:2 D4:2 G4 B4 D5 G5 E5 C5 D5 B4 A4 B4 C5 A4 G4:4'),
    bass: seq('G2 D3 G2 D3 C3 G2 C3 G2 D3 A2 D3 A2 D3 A2 D3 A2 G2 D3 G2 D3 C3 G2 C3 G2 D3 A2 D3 A2 G2 D3 G2:2') },
  // 恐龙乐园：咚咚踏步的探险小调
  dino: { bpm: 100, inst: 'pluck',
    mel: seq('D5 D5 A4 D5 F#5 E5 D5:2 G5 F#5 E5 D5 E5:2 A4:2 D5 F#5 A5 F#5 G5 E5 C#5 A4 B4 C#5 E5 C#5 D5:4'),
    bass: seq('D3:2 A2:2 D3:2 A2:2 G2:2 D3:2 A2:2 A2:2 D3:2 A2:2 G2:2 A2:2 G2:2 A2:2 D3:4') },
  // 主题乐园：转圈圈的嘉年华圆舞曲
  park: { bpm: 132, inst: 'box',
    mel: seq('C5:2 E5 G5:3 A5 G5 E5 G5:3 F5:2 A5 G5 F5 D5 E5 D5 B4 C5:3'),
    bass: seq('C3 G3 G3 C3 G3 G3 F2 C3 C3 C3 G3 G3 F2 C3 C3 G2 D3 D3 G2 D3 D3 C3 G3 G3') },
  // 字母乐园：一级一级往上爬的音阶小曲（原创）
  abc: { bpm: 120, inst: 'bell',
    mel: seq('C5 D5 E5 G5 E5:2 C5:2 D5 E5 F5 A5 G5:4 A5 G5 F5 E5 D5:2 G4:2 C5 E5 D5 B4 C5:4'),
    bass: seq('C3:2 G2:2 C3:2 E3:2 F2:2 A2:2 G2:2 G2:2 F2:2 A2:2 G2:2 B2:2 C3:2 G2:2 C3:4') },
  // 夜晚：摇篮曲
  night: { bpm: 70, inst: 'box',
    mel: seq('C5:2 E5 G5:3 F5 E5 D5 E5:3 D5:2 F5 E5:2 C5 D5:2 B4 C5:3'),
    bass: seq('C3:3 C3:3 F2:3 C3:3 G2:3 C3:3 G2:3 C3:3') },
};
for (const th of Object.values(THEMES)) {
  const ev = []; th.L = 0;
  for (const [v, list] of [['m', th.mel], ['b', th.bass]]) { let t = 0; for (const [n, l] of list) { if (n) ev.push({ t, m: midi(n), l, v }); t += l; } th.L = Math.max(th.L, t); }
  th.ev = ev.sort((a, b) => a.t - b.t);
}
let cur = null, t0 = 0, idx = 0, loops = 0;
function note(e, when, spb, inst) {
  const f = 440 * 2 ** ((e.m - 69) / 12), dur = Math.min(e.l * spb, 1.4);
  if (e.v === 'b') return tone(f, f, dur * .95, 'triangle', .085, when - ac.currentTime, musicBus);
  if (inst === 'pluck') { tone(f, f, .28, 'triangle', .09, when - ac.currentTime, musicBus); return; }
  tone(f, f, Math.max(.5, dur * 1.3), 'sine', .085, when - ac.currentTime, musicBus);
  tone(f * 2, f * 2, .35, inst === 'bell' ? 'sine' : 'triangle', .025, when - ac.currentTime, musicBus);
}
function tick() {
  if (!ac || !cur) return;
  const spb = 60 / cur.bpm, horizon = ac.currentTime + .3;
  for (let guard = 0; guard < 64; guard++) {
    const e = cur.ev[idx], when = t0 + (loops * cur.L + e.t) * spb;
    if (when > horizon) break;
    if (when > ac.currentTime - .05) note(e, when, spb, cur.inst);
    if (++idx >= cur.ev.length) { idx = 0; loops++; }
  }
}
/** 切换背景音乐主题：zoo / ocean / farm / night */
export function playMusic(name) {
  const th = THEMES[name]; if (!th || th === cur) return;
  cur = th; idx = 0; loops = 0; t0 = ac ? ac.currentTime + .15 : 0;
}
export function setMusic(on) {
  audio.musicOn = on;
  if (ac && musicBus) musicBus.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .1);
}
export function setMuted(m) { audio.muted = m; if (m) stopSpeech(); }
/** 切到后台时暂停全部声音 */
export function suspendAudio(on) { if (!ac) return; try { on ? ac.suspend() : ac.resume(); if (on) stopSpeech(); } catch (e) {} }
