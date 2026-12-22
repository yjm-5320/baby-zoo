// 家人角色，+Z 朝前。只依赖游戏的 three 和 core，不读取照片。
import { THREE, V3, PI, TAU, M, grp, part, CYL, clamp01, noop } from './core.js';

const { sin, cos, abs, exp, sqrt, max, min } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => ((t = clamp01(t)), t * t * (3 - 2 * t));
const bell = t => exp(-t * t);
const sides = [-1, 1],
  skin = 0xffceae,
  momSkin = 0xffccb6;
const ink = new THREE.MeshBasicMaterial({ color: 0x38252c, side: THREE.BackSide });
const SPH = new THREE.SphereGeometry(1, 18, 12);
const ball = (p, c, x, y, z, w, h, d, t = 0.011, rz = 0) => part(p, SPH, c, [w, h, d], [x, y, z], [0, 0, rz], { out: !!t, t, shadow: !!t });

function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  x.lineCap = x.lineJoin = 'round';
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// 与动物共用明暗分级。给脸和织物补一点暖色环境光。
function toon(map, fill = 0.12) {
  return new THREE.MeshToonMaterial({
    map,
    gradientMap: M(0xffffff).gradientMap,
    color: new THREE.Color().setScalar(1 - fill),
    emissiveMap: map,
    emissive: new THREE.Color().setRGB(fill, fill * 0.92, fill * 0.9),
  });
}

// 横截面插值，坐标和半径共同变化，圆角处也保持切线连续。
function sample(rows, t) {
  const n = rows.length - 1,
    k = clamp01(t) * n,
    i = min(n - 1, Math.floor(k)),
    u = k - i;
  return rows[i].map((b, j) => {
    const a = rows[max(0, i - 1)][j],
      c = rows[i + 1][j],
      d = rows[min(n, i + 2)][j];
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  });
}

// u 为背面起算的环向坐标，v 从下到上。首尾保留不同 UV，共用法线。
function surface(parent, mat, n, m, point, line = 0.014) {
  const geo = new THREE.BufferGeometry(),
    pos = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / m,
        [x, y, z, s = u, t = v] = point(u, v);
      pos.push(x, y, z);
      uv.push(s, t);
      const k = j * (n + 1) + i;
      if (i < n && j < m) idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
    }
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const normal = geo.attributes.normal;
  for (let k = 0; k < pos.length / 3; k += n + 1) {
    const e = new V3()
      .fromBufferAttribute(normal, k)
      .add(new V3().fromBufferAttribute(normal, k + n))
      .normalize();
    for (const i of [k, k + n]) normal.setXYZ(i, e.x, e.y, e.z);
  }
  const mesh = new THREE.Mesh(geo, mat.isMaterial ? mat : M(mat));
  mesh.castShadow = true;
  parent.add(mesh);
  if (line) {
    const border = new THREE.BufferGeometry(),
      out = new Float32Array(pos.length);
    for (let i = 0; i < out.length; i++) {
      const v = Math.floor(i / 3 / (n + 1)) / m;
      const thickness = typeof line === 'function' ? line(v) : line;
      out[i] = pos[i] + normal.array[i] * thickness;
    }
    border.setAttribute('position', new THREE.BufferAttribute(out, 3));
    border.setIndex(geo.index);
    const b = new THREE.Mesh(border, ink);
    b.raycast = noop;
    mesh.add(b);
  }
  return mesh;
}

// [高度，半宽，半深，前移]。按真实高度铺印花，门襟和下摆没有球面拉伸。
function loft(p, mat, rows, line = 0.014, shape, n = 24) {
  return surface(
    p,
    mat,
    n,
    (rows.length - 1) * 2,
    (u, v) => {
      const [y, r, d = r, z = 0] = sample(rows, v),
        a = TAU * (u - 0.5);
      const pt = [r * sin(a), y, z + d * cos(a), u, (y - rows[0][0]) / (rows.at(-1)[0] - rows[0][0])];
      if (shape) shape(pt, a, v);
      return pt;
    },
    line
  );
}

function oval(x, c, a, b, w, h, r = 0) {
  x.fillStyle = c;
  x.beginPath();
  x.ellipse(a, b, w, h, r, 0, TAU);
  x.fill();
}
function path(x, c, d, w) {
  const p = new Path2D(d);
  if (w) {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.stroke(p);
  } else {
    x.fillStyle = c;
    x.fill(p);
  }
}
function wash(x, c, a, b, w, h) {
  x.save();
  x.translate(a, b);
  x.scale(w, h);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, c);
  g.addColorStop(1, c.slice(0, 7) + '00');
  oval(x, g, 0, 0, 1, 1);
  x.restore();
}

// 在脸部曲面上绘制五官。眼尾方向为局部 +x，两个瞳孔的反光保持同向。
function portrait(kid, state) {
  const happy = state === 'joy',
    shut = state === 'blink' || (happy && kid);
  return paint(896, 640, x => {
    x.fillStyle = kid ? '#ffc5ac' : '#ffcab4';
    x.fillRect(0, 0, 896, 640);
    x.translate(448, 320);
    wash(x, '#ffe8d693', 0, -45, 365, 300);
    wash(x, '#ffd3bba0', 0, 190, 180, 100);
    wash(x, kid ? '#ce654468' : '#d97f6338', 0, kid ? -136 : -220, 375, 95);
    for (const s of sides) wash(x, kid ? '#dc765e70' : '#e08a7348', s * 338, -8, 123, 258);
    for (const s of sides) {
      x.save();
      x.scale(s, 1);
      const cx = kid ? 137 : 139,
        cy = kid ? 41 : 31;
      if (kid) {
        wash(x, '#ff728689', 211, 121, 110, 65);
        wash(x, '#ff799b39', 195, 110, 64, 32);
        oval(x, '#fff3e1b0', 187, 104, 7, 4);
        oval(x, '#fff3e199', 204, 99, 3, 3);
      } else wash(x, '#ff7f8a78', 205, 118, 98, 54);
      x.translate(cx, cy);
      path(
        x,
        kid ? '#755047' : '#6d4c47',
        kid
          ? 'M-48 -87 C-34 -102 9 -112 44 -96 Q49 -91 42 -91 Q8 -99 -38 -81 Q-51 -78 -48 -87'
          : 'M-50 -86 C-22 -96 24 -103 68 -78 Q72 -73 64 -75 C26 -91 -14 -86 -46 -75 Q-58 -79 -50 -86'
      );
      if (shut) {
        path(x, '#301e29', happy ? 'M-55 10 Q1 -48 60 5' : 'M-55 0 Q-4 25 58 -3', happy ? 15 : 10);
      } else {
        x.scale(1, kid ? 0.916 : happy ? 0.74 : 0.92);
        const upper = kid ? 'M-72 12 C-48 -53 40 -66 75 -3' : 'M-66 14 C-50 -36 16 -54 70 -2';
        const eye = new Path2D(upper + (kid ? ' C49 49 -41 54 -72 12' : ' C46 38 -34 42 -66 14'));
        x.fillStyle = '#fffaf3';
        x.fill(eye);
        x.save();
        x.clip(eye);
        x.translate(kid ? -6 : -2, kid ? -2 : -5);
        const r = kid ? 49 : 44;
        oval(x, '#241921', 0, 0, r, r * 1.15);
        const g = x.createLinearGradient(0, -10, 0, r);
        g.addColorStop(0, '#241921');
        g.addColorStop(0.72, '#60382b');
        g.addColorStop(1, '#a25f3d');
        oval(x, g, 0, 0, r - 6, r - 3);
        oval(x, '#170f1c', 0, -6, r * 0.72, r * 0.84);
        oval(x, '#fff', -s * r * 0.31, kid ? -19 : -14, kid ? 13 : 11, kid ? 13 : 11);
        oval(x, '#fff9ec', s * r * 0.43, kid ? 17 : 14, 5, 5);
        x.restore();
        path(x, '#281921', upper, kid ? 8 : 9);
        if (!kid) {
          path(x, '#281921', 'M40 -25 Q62 -13 83 -17 Q76 -3 66 3Z');
          path(x, '#8a4f4a88', 'M-46 -36 C-18 -62 32 -62 66 -32', 4);
          path(x, '#c665604a', 'M-26 47 Q10 56 40 42', 4);
        }
      }
      x.restore();
    }
    const ny = kid ? 111 : 104;
    wash(x, kid ? '#e47857a0' : '#e4826a78', 0, ny + 4, 36, 18);
    oval(x, '#fff2d9cc', -5, ny - 5, 10, 5);
    x.translate(0, kid ? 165 : 157);
    if (kid && happy) {
      const open = 'M-65 -26 C-59 -40 55 -40 65 -26 C76 -9 54 54 0 54 C-54 54 -76 -9 -65 -26Z';
      path(x, '#792e38', open);
      x.save();
      x.clip(new Path2D(open));
      oval(x, '#ff7982', 0, 54, 57, 32);
      oval(x, '#ffb19e', -15, 32, 15, 4);
      path(x, '#fff9ed', 'M-48 -40 L49 -40 Q48 -17 36 -17 H-38 Q-48 -18 -48 -40');
      x.restore();
      path(x, '#59232a', open, 6);
    } else if (kid) {
      path(x, '#f18a83', 'M-43 1 Q-18 -17 0 -11 Q15 -18 43 1 Q5 39 -43 1');
      path(x, '#823834', 'M-42 0 Q-24 6 0 3 Q23 6 42 -2', 6);
      oval(x, '#ffc4ad', -7, 12, 11, 3);
    } else {
      if (happy) x.scale(1.12, 1.18);
      path(x, '#ee8583', 'M-58 -9 C-36 -12 -13 -14 0 -8 C13 -14 36 -12 58 -9 C35 27 -35 27 -58 -9');
      path(x, '#a34b48', 'M-74 -19 C-46 9 46 9 74 -19', 6);
      oval(x, '#ffc9c0', 0, 13, 17, 3.500);
    }
  });
}

function face(head, kid) {
  const maps = {},
    mat = toon(null, kid ? 0.44 : 0.66);
  let state;
  const show = next => {
    if (state === next) return;
    state = next;
    mat.map = mat.emissiveMap = maps[next] ||= portrait(kid, next);
  };
  show('open');
  const w = kid ? 0.61 : 0.6,
    h = kid ? 0.58 : 0.625,
    d = kid ? 0.55 : 0.54;
  surface(
    head,
    mat,
    72,
    40,
    (u, v) => {
      const a = TAU * (u - 0.5),
        b = PI * (v - 0.5),
        y = h * sin(b);
      const r = cos(b) ** 0.84,
        cheek = bell((y + 0.19) / 0.14);
      const jaw = kid ? 1 : 1 - 0.17 * smooth((-y - 0.08) / 0.5);
      const x = w * sin(a) * r * jaw * (1 + (kid ? 0.064 : 0.025) * cheek);
      let z = d * r * cos(a);
      if (cos(a) > 0) {
        z += 0.016 * cheek * bell((abs(x) - 0.32) / 0.14);
        z += (kid ? 0.024 : 0.039) * bell(x / 0.061) * bell((y + 0.132) / 0.051) + 0.012 * bell(x / 0.05) * bell((y + 0.068) / 0.11);
        z += 0.021 * bell((y + 0.205) / 0.058) * bell(x / 0.107);
      }
      return [x, y, z, 0.5 + a / 2.7, 0.5 + y / 1.25];
    },
    0.018
  );
  if (kid)
    for (const s of sides) {
      ball(head, skin, s * 0.604, -0.088, 0.018, 0.106, 0.125, 0.099, 0.008, s * -0.2);
      ball(head, 0xf59d87, s * 0.679, -0.081, 0.076, 0.026, 0.062, 0.046, 0);
    }
  // 与 stepActor 的 scale.y 约定同步，眨眼时也保留大笑的嘴型。
  const eyes = sides.map(() => new THREE.Object3D());
  return { eyes, update: joy => show(joy ? 'joy' : eyes[0].scale.y < 0.5 ? 'blink' : 'open') };
}

// 妈妈的头发：及肩、偏分。仍是一整片曲面（没有拼接），发丝靠起伏和贴图表现，发尾内扣、长短略有参差。
const LOCK = [
  [-PI, -0.765], [-2.62, -0.765], [-2.1, -0.76], [-1.72, -0.75], [-1.46, -0.73], [-1.27, -0.69], [-1.13, -0.61], [-1.03, -0.48], [-0.975, -0.32],
  [-0.95, -0.14], [-0.925, 0.03], [-0.87, 0.16], [-0.755, 0.252], [-0.57, 0.312], [-0.34, 0.356], [-0.08, 0.396], [0.16, 0.436], [0.29, 0.44],
  [0.42, 0.402], [0.57, 0.33], [0.735, 0.236], [0.865, 0.125], [0.925, -0.01], [0.95, -0.17], [0.975, -0.34], [1.03, -0.49], [1.13, -0.615],
  [1.27, -0.69], [1.46, -0.73], [1.72, -0.75], [2.1, -0.76], [2.62, -0.765], [PI, -0.765],
];
function momHair(head) {
  const top = 0.795, low = -0.81;
  const map = paint(2048, 1024, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    for (const [k, c] of [[0, '#322a32'], [0.3, '#262028'], [0.7, '#1e191f'], [1, '#2e2428']]) g.addColorStop(k, c);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    // 一根根发丝：深浅交错，往发尾轻轻摆动
    for (let i = 0; i < 170; i++) {
      const p = ((i * 0.618034) % 1) * w, sway = 26 * sin(i * 2.4), y0 = 60 + 200 * abs(sin(i * 1.7)), y1 = h * (0.62 + 0.38 * abs(sin(i * 3.1)));
      path(x, i % 3 ? '#8a78841b' : '#0d090c3a', `M${p} ${y0} C${p + sway * 0.2} ${mix(y0, y1, 0.35)} ${p - sway * 0.5} ${mix(y0, y1, 0.7)} ${p + sway} ${y1}`, 2 + 6 * abs(sin(i * 5.3)));
    }
    // 头顶一圈断续的柔光
    for (let i = 0; i < 90; i++) {
      const p = ((i + 0.5) / 90) * w, k = 0.55 + 0.45 * sin(i * 0.52 + 1.1) * sin(i * 0.17);
      wash(x, '#c9aeb450', p, 292 + 16 * sin(i * 0.7) + 7 * sin(i * 2.9), 13, 20 + 46 * k * abs(sin(i * 1.9)));
    }
    path(x, '#0d090cb0', `M${w * 0.552} ${h * 0.21} Q${w * 0.549} ${h * 0.1} ${w * 0.535} 0`, 7); // 发缝
    path(x, '#a08a9440', `M${w * 0.558} ${h * 0.2} Q${w * 0.555} ${h * 0.1} ${w * 0.541} 0`, 5);
    for (let i = 0; i < 60; i++) wash(x, '#b08f8a26', ((i + 0.3) / 60) * w, 850 + 24 * sin(i * 1.3), 12, 60 * abs(sin(i * 2.3)));
  });
  const mat = toon(map, 0.16);
  surface(
    head,
    mat,
    200,
    34,
    (u, v) => {
      let [a, y0] = sample(LOCK, u);
      const row = v * 34, end = smooth((-y0 - 0.3) / 0.35); // end：1 是发尾，0 是额前发际线
      y0 += end * (0.012 * sin(a * 7 + 0.6) + 0.008 * sin(a * 17));
      const t = max(0, (row - 3) / 31), roll = max(0, 3 - row);
      let y = mix(y0, top, sin((t * PI) / 2)) + roll * roll * 0.003;
      const turn = smooth((y - 0.1) / 0.58);
      a = mix(a, TAU * (u - 0.5), t * 0.72) + 0.07 * turn * (1 + cos(a)) * 0.5;
      const r = sqrt(max(0, 1 - (max(0, y - 0.05) / (top - 0.05)) ** 2)), d = clamp01((0.05 - y) / 0.85);
      // 往下先贴着脸颊收，再在肩上方蓬一点、向里扣
      const fall = 1 - 0.2 * smooth(d * 1.25) + 0.06 * bell((d - 0.84) / 0.2);
      const rim = min(4, Math.round(row));
      const tuck = mix(roll ** 2 * 0.03, [0.3, 0.18, 0.1, 0.042, 0][rim], end);
      const strands = 1 + (0.004 + 0.007 * d) * (sin(a * 13 + y * 2.4) + 0.35 * sin(a * 29 - y * 3.1)) * (1 - turn * 0.8);
      const vol = r * fall * (1 - tuck) * strands;
      let x = 0.69 * sin(a) * vol, z = 0.65 * cos(a) * vol - 0.03 - 0.018 * turn;
      x -= 0.04 * turn;
      z -= 0.11 * d * d * max(0, cos(a));
      y -= 0.03 * bell((a - 0.34) / 0.09) * bell((y - 0.62) / 0.17) * r; // 发缝
      // 额前的头发贴着额头长出来，侧面看不会像帽檐
      const hug = (1 - end) * smooth((cos(a) - 0.3) / 0.35) * smooth((y - 0.02) / 0.16) * (1 - smooth(row / 13));
      if (hug > 0) {
        const f = cos(Math.asin(min(1, y / 0.625))) ** 0.84;
        x = mix(x, 0.612 * sin(a) * f * 1.02, hug * 0.8);
        z = mix(z, 0.54 * cos(a) * f + 0.022 - roll * 0.012, hug);
      }
      y += end * [0.012, 0, 0.008, 0.032, 0][rim];
      return [x, y, z, clamp01(0.5 + a / TAU - Math.sign(a) * [0.03, 0.017, 0.008, 0.003, 0][rim]), (y - low) / (top - low)];
    },
    v => 0.013 * smooth((v - 0.05) * 10)
  );
}

// 头发是一个闭合轮廓，从发际线翻边连续过渡到头顶，发缝位置向右偏。
function hair(head, kid) {
  const top = kid ? 0.674 : 0.756;
  const map = paint(1024, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    for (const [k, c] of [
      [0, '#463843'],
      [0.28, '#302937'],
      [0.62, '#211c29'],
      [1, '#352530'],
    ])
      g.addColorStop(k, c);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (const s of sides) {
      x.save();
      x.translate(512 + s * 166, kid ? 122 : 147);
      x.rotate(s * 0.18);
      wash(x, '#c3b6ce46', 0, 0, 142, 37);
      oval(x, '#dfcdde40', 0, -6, 24, 6);
      oval(x, '#dfcdde33', s * 35, -3, 6, 5);
      if (!kid) wash(x, '#ae97b12b', s * 58, 216, 85, 44);
      wash(x, '#b69fbd26', s * 192, 24, 132, 42);
      x.restore();
    }
    if (kid) {
      // 刘海的绸面反光，顺着头型倾斜。
      for (let i = -6; i <= 6; i++) {
        x.save();
        x.translate(512 + i * 19 + 5 * sin(i * 27), 147 + 11 * sin(i));
        x.rotate(-i * 0.05 - 0.095);
        wash(x, '#a594b417', 0, 0, 3 + sin(i * 2), 45);
        x.restore();
      }
    }
    if (!kid) {
      path(x, '#18111d88', 'M572 115 Q574 63 602 2 Q588 65 572 115');
      wash(x, '#a48caa35', 500, 64, 72, 26);
    }
  });
  const mat = toon(map, 0.14);
  // 不均匀采样使鬓角处有足够的顶点。最下面几圈向里卷，隐藏发片切面。
  const profile = kid
    ? [
        [0, 0.15],
        [0.063, 0.183],
        [0.16, 0.171],
        [0.248, 0.191],
        [0.316, 0.168],
        [0.49, 0.186],
        [0.64, 0.174],
        [0.71, 0.209],
        [0.84, 0.174],
        [0.91, 0.178],
        [1, 0.119],
        [1.08, 0.044],
        [1.15, -0.064],
        [1.24, -0.113],
        [1.31, -0.028],
        [1.45, 0.017],
        [1.64, 0.014],
        [1.82, -0.106],
        [1.96, -0.257],
        [2.35, -0.33],
        [2.72, -0.36],
        [PI, -0.37],
      ]
    : [
        [-PI, -0.56],
        [-2.55, -0.59],
        [-1.95, -0.625],
        [-1.55, -0.636],
        [-1.2, -0.61],
        [-0.96, -0.54],
        [-0.92, -0.39],
        [-0.905, -0.19],
        [-0.9, 0.012],
        [-0.868, 0.14],
        [-0.79, 0.237],
        [-0.61, 0.286],
        [-0.34, 0.334],
        [-0.04, 0.39],
        [0.211, 0.457],
        [0.34, 0.466],
        [0.412, 0.439],
        [0.54, 0.405],
        [0.73, 0.329],
        [0.89, 0.188],
        [0.895, 0.024],
        [0.907, -0.154],
        [0.929, -0.35],
        [0.978, -0.504],
        [1.16, -0.575],
        [1.54, -0.613],
        [1.95, -0.617],
        [2.55, -0.59],
        [PI, -0.56],
      ];
  surface(
    head,
    mat,
    kid ? 152 : 104,
    28,
    (u, v) => {
      let [a, y0] = sample(profile, kid ? abs(u * 2 - 1) : u);
      if (kid) {
        a *= Math.sign(u - 0.5);
        if (abs(a) < 0.83) y0 += 0.007 * sin(a * 11) + 0.005 * sin(a * 26) + 0.011 * cos(a * 51) * bell((a - 0.11) / 0.55);
      }
      const t = max(0, (v * 28 - 3) / 25),
        b = (t * PI) / 2;
      let y = mix(y0, top, sin(b));
      const roll = max(0, 3 - v * 28);
      y += roll * roll * 0.0029;
      const turn = smooth((y - 0.12) / 0.57);
      if (!kid) {
        a = mix(a, TAU * (u - 0.5), t * 0.72) + 0.07 * turn * (1 + cos(a)) * 0.5;
        a -= Math.sign(a) * 0.054 * smooth((-y - 0.09) / 0.36) * bell((abs(a) - 0.96) / 0.42);
      }
      const side = clamp01((0.055 - y) / 0.7) ** 2;
      const r = sqrt(max(0, 1 - (max(0, y - 0.075) / (top - 0.075)) ** 2));
      const lower = kid ? sqrt(max(0, 1 - (min(0, y - 0.04) / 0.702) ** 2)) : 1 - 0.144 * side;
      // 用发尾最后三圈做圆角，避免背面出现生硬的直角。
      const curl = kid ? 0 : smooth((-y0 - 0.21) / 0.26);
      const rim = min(4, Math.round(v * 28));
      const tuck = mix(roll ** 2 * 0.034, [0.31, 0.18, 0.08, 0.025, 0][rim], curl);
      const volume = r * lower * (1 - tuck);
      let x = (kid ? 0.666 : 0.704) * sin(a) * volume,
        z = (kid ? 0.607 : 0.656) * cos(a) * volume;
      if (!kid) {
        x -= 0.043 * turn;
        y -= 0.035 * bell((a - 0.36) / 0.09) * bell((y - 0.605) / 0.177) * r;
        z -= 0.138 * side * max(0, cos(a));
        y += 0.041 * side * bell((abs(a) - 1.1) / 0.43);
      }
      z -= 0.024 + 0.021 * turn;
      y += curl * [0.022, -0.009, 0.001, 0.033, 0][rim];
      return [x, y, z, clamp01(0.5 + a / TAU), (y + 0.65) / (top + 0.65)];
    },
    v => 0.016 * smooth((v - 0.065) * 10)
  );
}

// 外套和袖子各自展开，深浅熊头交替，避开中线按扣。
function fabric(kid, sleeve = false) {
  if (!kid)
    return toon(
      paint(512, 512, (x, w, h) => {
        x.fillStyle = '#b4b9c1';
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 5200; i++) path(x, i % 2 ? '#ffffff1e' : '#7f88961c', `M${(i * 97.3) % w} ${(i * 53.9) % h} l${1 + (i % 2)} ${(i % 3) - 1}`, 2);
        const cols = sleeve ? 32 : 72;
        for (let i = 0; i < cols; i++)
          for (let j = 0; j < 30; j++) {
            x.save();
            x.translate(((i + 0.5) * w) / cols, ((j + 0.5) * h) / 30);
            x.scale(34 / cols, 1);
            path(x, '#ffffff14', 'M-2 -3 L0 2 L2 -3', 1.6);
            x.restore();
          }
      }),
      0.6
    );
  const w = sleeve ? 512 : 1024,
    h = 384;
  return toon(
    paint(w, h, x => {
      x.fillStyle = '#fdf5ea';
      x.fillRect(0, 0, w, h);
      const cols = sleeve ? 5 : 12,
        rows = sleeve ? 3 : 4;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          x.save();
          x.translate(((i + 0.5 + (j % 2 ? 0.09 : -0.09)) * w) / cols, ((j + 0.56) * h) / rows);
          x.rotate(0.23 * sin(8 * i + j * 2));
          x.scale(1, sleeve ? 0.93 : 1.11);
          const light = (i + j) % 2,
            c = light ? '#c5ad8b' : '#513840';
          for (const s of sides) oval(x, c, s * 17, -15, 9, 10);
          x.fillStyle = c;
          x.beginPath();
          x.roundRect(-23, -18, 46, 38, 15);
          x.fill();
          for (const s of sides) oval(x, light ? '#503132' : '#fff8e9', s * 10, -4, 2.4, 2.9);
          if (!light) oval(x, '#f6ddc3', 0, 7, 10, 8);
          oval(x, '#382530', 0, 4, 4, 3);
          path(x, '#382530', 'M0 5 V10 M-5 8 Q0 14 5 8', 2);
          x.restore();
        }
      const shading = x.createLinearGradient(0, 0, 0, h);
      shading.addColorStop(0, '#9f735344');
      shading.addColorStop(0.24, '#aa865300');
      shading.addColorStop(0.87, '#b4865f00');
      shading.addColorStop(1, '#c17e4a36');
      x.fillStyle = shading;
      x.fillRect(0, 0, w, h);
      if (!sleeve) {
        x.fillStyle = '#f9f1e3';
        x.fillRect(w / 2 - 20, 0, 40, h);
        x.fillStyle = '#b79e84';
        x.fillRect(w / 2 + 19, 0, 3, h);
        x.setLineDash([4, 4]);
        path(x, '#dfcdb5', 'M523 0 V384', 1.7);
      }
    })
  );
}
function rib(color, n) {
  return toon(
    paint(n * 4, 8, (x, w, h) => {
      x.fillStyle = color;
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#3b293026';
      for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1, h);
    })
  );
}
function band(g, c, y, w, d, h) {
  loft(
    g,
    c,
    [
      [y, 0, 0],
      [y, w * 0.91, d * 0.91],
      [y + 0.015, w, d],
      [y + h - 0.015, w, d],
      [y + h, w * 0.92, d * 0.92],
      [y + h, 0, 0],
    ],
    0.007
  );
}

function outfit(g, kid) {
  for (const s of sides) {
    const leg = grp(g, s * (kid ? 0.174 : 0.186));
    leg.rotation.y = s * 0.115;
    // 圆头鞋，贴地的薄鞋底
    const shoe = grp(leg);
    if (kid) shoe.scale.set(0.92, 0.89, 0.92);
    loft(
      shoe,
      0xe7ccb1,
      [
        [0.01, 0, 0, 0.066],
        [0.01, 0.162, 0.235, 0.066],
        [0.03, 0.173, 0.245, 0.066],
        [0.061, 0.17, 0.24, 0.066],
      ],
        0.01,
        p => { p[1] = max(0.01, p[1]); } // 抑制样条下冲，鞋底描边落在 y=0
    );
    loft(
      shoe,
      0xfffaf0,
      [
        [0.055, 0.17, 0.24, 0.066],
        [0.102, 0.164, 0.227, 0.063],
        [0.155, 0.146, 0.18, 0.038],
        [0.205, 0.115, 0.12, 0],
        [0.22, 0, 0, 0],
      ],
      0.01
    );
    ball(shoe, kid ? 0xe7a15c : 0xd7ba9a, 0, 0.126, 0.258, 0.073, 0.025, 0.027, 0.005);
    const pants = kid ? 0xead9b8 : 0xcfb38a;
    loft(
      leg,
      pants,
      kid
        ? [
            [0.145, 0.13, 0.13],
            [0.17, 0.16, 0.155],
            [0.23, 0.164, 0.162],
            [0.257, 0.154, 0.16],
            [0.34, 0.17, 0.18],
            [0.55, 0.18, 0.19],
            [0.65, 0.145, 0.15],
          ]
        : [
            [0.16, 0.15, 0.165],
            [0.174, 0.189, 0.196],
            [0.218, 0.188, 0.193],
            [0.48, 0.168, 0.169],
            [0.64, 0.166, 0.181],
            [0.86, 0.182, 0.191],
            [0.955, 0.175, 0.179],
            [1.024, 0.13, 0.138],
            [1.05, 0, 0],
          ],
      0.013,
      (p, a, v) => {
        p[0] += s * (kid ? 0.012 : 0.02) * (1 - v);
        p[1] += 0.008 * sin(a * 3 + v * 4);
      }
    );
  }
  const cloth = fabric(kid);
  if (kid) {
    loft(
      g,
      cloth,
      [
        [0.486, 0, 0],
        [0.49, 0.343, 0.264],
        [0.52, 0.398, 0.319],
        [0.631, 0.419, 0.343],
        [0.707, 0.411, 0.341],
        [0.785, 0.426, 0.353],
        [0.912, 0.404, 0.335],
        [1.046, 0.39, 0.296],
        [1.144, 0.333, 0.238],
        [1.21, 0.165, 0.16],
      ],
      0.016,
      (p, a) => {
        p[1] += 0.053 * bell(a / 0.11) * smooth((0.61 - p[1]) / 0.11);
      },
      48
    );
    for (const [y, z] of [
      [0.579, 0.34],
      [0.746, 0.35],
      [0.908, 0.34],
      [1.067, 0.291],
    ]) {
      ball(g, 0xc2a98b, 0, y, z, 0.034, 0.034, 0.015, 0);
      ball(g, 0xfff9ea, 0, y + 0.004, z + 0.008, 0.026, 0.026, 0.013, 0);
    }
    band(g, rib('#b6a690', 52), 1.105, 0.29, 0.268, 0.11);
  } else {
    loft(
      g,
      0xfffcf3,
      [
        [0.911, 0, 0],
        [0.927, 0.391, 0.301],
        [0.954, 0.431, 0.331],
        [1.05, 0.396, 0.293],
      ],
      0.011,
      (p, a) => {
        p[1] += 0.024 * sin(2 * a + 0.4);
      }
    );
    const hem = rib('#a9b0ba', 108);
    loft(
      g,
      hem,
      [
        [0.986, 0.39, 0.306],
        [1.008, 0.427, 0.327],
        [1.089, 0.418, 0.318],
        [1.11, 0.382, 0.295],
      ],
      0.009,
      (p, a) => {
        p[1] += 0.019 * sin(2 * a + 0.5);
      }
    );
    loft(
      g,
      cloth,
      [
        [1.048, 0.375, 0.285],
        [1.104, 0.412, 0.315],
        [1.184, 0.402, 0.308],
        [1.34, 0.365, 0.285],
        [1.52, 0.368, 0.295],
        [1.66, 0.388, 0.292],
        [1.775, 0.392, 0.258],
        [1.858, 0.31, 0.205],
        [1.905, 0.165, 0.145],
      ],
      0.014,
      (p, a, v) => {
        p[1] += 0.021 * sin(a * 2 + 0.4) * (1 - v) - 0.04 * max(0, cos(a)) ** 4 * v;
      }
    );
    band(g, hem, 1.841, 0.239, 0.205, 0.056);
  }
  ball(g, kid ? skin : momSkin, 0, kid ? 1.243 : 1.934, 0, 0.137, kid ? 0.171 : 0.2, 0.129, 0);
}

const MOM_HEAD = 0.93;
// 局部 +Y 从手腕指向肩。肘、腕分别走弧线，抬手时先绕到脸前。
const up = new V3(0, 1, 0);
function arms(g, kid, head) {
  const tone = kid ? skin : momSkin;
  const cloth = fabric(kid, true),
    cuff = rib(kid ? '#b4a38a' : '#a3aab5', 36);
  return sides.map(s => {
    const holding = kid && s < 0;
    const shoulder = new V3(s * (kid ? 0.315 : 0.339), kid ? 1.036 : 1.732, 0);
    const upper = grp(g),
      lower = grp(g),
      hand = grp(g);
    const w = kid ? 0.133 : 0.14;
    loft(
      upper,
      cloth,
      [
        [-0.093, 0],
        [-0.06, w * 0.77],
        [0.007, w * 0.96],
        [0.15, w],
        [0.29, w],
        [0.355, w * 0.77],
        [0.394, 0.05],
        [0.402, 0],
      ],
      0.011
    );
    loft(
      lower,
      cloth,
      [
        [0.061, 0],
        [0.074, 0.085],
        [0.095, w * 0.89],
        [0.143, w],
        [0.185, w * 0.94],
        [0.26, w],
        [0.342, w * 0.91],
        [0.402, 0.082],
        [0.43, 0],
      ],
      0.011
    );
    band(lower, cuff, kid ? 0 : 0.039, 0.109, 0.109, kid ? 0.095 : 0.081);
    if (!kid) band(lower, 0xfff9f1, -0.005, 0.095, 0.095, 0.058);
    // 手心朝前，四指共用连续掌面，拇指在内侧
    const size = kid ? 0.83 : 1;
    hand.scale.setScalar(size);
    if (holding) {
      ball(hand, skin, 0, 0.095, 0, 0.123, 0.118, 0.105, 0.012);
      ball(hand, skin, 0.067, 0.116, 0.063, 0.06, 0.067, 0.049, 0.006, -0.59);
      const stick = grp(hand, 0, 0.09, 0);
      stick.rotation.z = 0.24;
      part(stick, CYL, 0xfffcf3, [0.018, 0.48, 0.018], [0, 0.083, 0], null, { t: 0.006 });
      ball(stick, 0xff8916, 0, 0.391, 0, 0.136, 0.14, 0.131, 0.012);
      ball(stick, 0xffdf9b, -0.043, 0.446, 0.108, 0.034, 0.045, 0.012, 0, -0.6);
      ball(stick, 0xfff8db, 0.016, 0.479, 0.098, 0.014, 0.014, 0.01, 0);
    } else {
      loft(
        hand,
        tone,
        [
          [-0.035, 0.061, 0.045],
          [0.034, 0.084, 0.06],
          [0.113, 0.099, 0.062],
          [0.192, 0.089, 0.048],
          [0.241, 0.065, 0.034],
          [0.259, 0.022, 0.016],
          [0.26, 0, 0],
        ],
        0.01,
        (p, a, v) => {
          // 以掌面横坐标做指尖凹口，收口处同一位置不会分裂。
          const x = p[0] * s;
          p[1] -= smooth((v - 0.52) / 0.27) * (0.008 * bell((x + 0.026) / 0.014) + 0.009 * bell((x - 0.026) / 0.014) + 0.03 * max(0, x / 0.09));
        }
      );
      ball(hand, tone, -s * 0.084, 0.103, 0.02, 0.045, 0.067, 0.039, 0.003, s * 0.61);
    }
    const elbow = new V3(),
      wrist = new V3(),
      dir = new V3();
    const cheek = new V3(s * 0.152, -0.61, 0.425),
      target = new V3();
    const rotation = new THREE.Quaternion();
    function segment(m, from, to, len) {
      m.position.copy(from);
      dir.subVectors(to, from);
      m.scale.y = dir.length() / len;
      m.quaternion.setFromUnitVectors(up, dir.normalize());
    }
    return (T, pose, k, hug) => {
      const swing = sin(T * 2 + s) * 0.013 * (1 - k);
      if (holding) {
        elbow.set(-0.492, 0.846, 0.095);
        wrist.set(-0.446, 0.721 + 0.074 * k + swing, 0.353);
        hand.rotation.z = 0.06 * sin(T * 2);
      } else if (kid) {
        const wave = sin(pose * PI * 8);
        elbow.set(0.47 + 0.236 * k, 0.805 + 0.276 * k, 0.035 + 0.141 * k);
        wrist.set(0.524 + k * (0.368 + 0.052 * wave) + 0.142 * sin(k * PI), 0.567 + k * 0.785 + swing, 0.114 + 0.15 * k);
        hand.rotation.z = mix(-2.94, -0.27 - wave * 0.29, k);
      } else if (hug) {
        elbow.set(s * mix(0.504, 0.702, k), 1.348 + 0.335 * k, 0.069 + 0.125 * k);
        wrist.set(s * mix(0.519, 0.884, k), 0.979 + 0.734 * k + swing, 0.149 + 0.438 * k);
        hand.rotation.set(0, 0, -s * mix(3.08, 1.22, k));
        hand.scale.y = size;
      } else {
        const arc = sin(k * PI);
        elbow.set(s * (0.504 - 0.232 * k + 0.119 * arc), 1.348 + 0.169 * k, 0.069 + 0.34 * k + 0.106 * arc);
        // 托腮点跟随 stepActor 的点头、歪头，避免手贴在固定的世界坐标上。
        target.copy(cheek).multiplyScalar(MOM_HEAD).applyQuaternion(head.quaternion).add(head.position);
        wrist.set(s * 0.519, 0.979 + swing, 0.149).lerp(target, k);
        wrist.x += s * 0.128 * arc;
        wrist.z += 0.36 * arc;
        hand.rotation.set(0, s * k * 0.14, -s * mix(3.08, 0.837, k));
        hand.quaternion.premultiply(rotation.identity().slerp(head.quaternion, k));
        hand.scale.y = 1 + 0.59 * k;
      }
      hand.position.copy(wrist);
      segment(upper, elbow, shoulder, 0.304);
      segment(lower, wrist, elbow, 0.348);
    };
  });
}

function family(g, kid) {
  const head = grp(g, 0, kid ? 1.725 : 2.535, 0.025);
  if (!kid) head.scale.setScalar(MOM_HEAD);
  const f = face(head, kid);
  if (kid) hair(head, kid);
  else momHair(head);
  outfit(g, kid);
  const move = arms(g, kid, head);
  function extra(T, a, u = 0) {
    const k = a ? smooth(min(u, 1 - u) * 4) : 0;
    f.update(k > 0.56);
    for (const animate of move) animate(T, u, k, a?.type === 'spin');
  }
  extra(0, null);
  return { head, eyes: f.eyes, h: kid ? 2.399 : 3.271, mouth: [0, kid ? -0.201 : -0.192, 0.54], extra };
}
export function baby(g) {
  return family(g, true);
}
export function mom(g) {
  return family(g, false);
}
