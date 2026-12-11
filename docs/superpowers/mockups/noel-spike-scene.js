// BẢN THỬ (bỏ đi được; chạy cùng harness.js của kit papercraft, templates/popup-3d): làng Noel kiểu giấy pop-up, dựng bằng kit papercraft (MIT). Chỉ để xem ảnh, không phải code app.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import * as EX from 'papercraft/examples/countryside.js';
import { boxHouse } from 'papercraft/examples/built-ground.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';

// ---- bảng màu: tuyết xanh nhạt, đỏ Noel + xanh thông dẫn dắt, vàng kim và kem làm điểm nhấn -----------------------
const C = {
  snow: '#e4eaf1', snowB: '#d3dce8', snowC: '#eef2f6', drift: '#c6d2e2', cobble: '#d8cfc2', cobbleD: '#b9ab98',
  ice: '#b8d4e6', iceD: '#94b9d2', pine: '#3f6f52', pineB: '#2f5d48', trunk: '#6b4128',
  red: '#c8363a', redD: '#9c2630', green: '#2f7a4f', gold: '#e8b443', cream: '#f6ecd6', ink: '#2c1a14',
  wall: '#efdcbc', wood: '#9a5e36', woodD: '#6e3f24', window: '#ffc95a', blue: '#4a74a8', plum: '#7a4a7e',
  skin: '#f3d6b8', stone: '#a9adb8',
};
// Ảnh chụp: ?shot=plaza (quảng trường), north (phố Ông già Noel), east (phố Chợ), west (phố Rừng), south (cổng làng).
// Camera mỗi phố nhìn về cuối phố (yaw), đèn chính xoay theo camera để bóng luôn đổ sang bên và ra sau.
const SHOTS = {
  map: { yaw: 0, pitch: 70, target: [0, 1.5, -32], dist: 490, hero: [2.5, 7], lens: { focusBand: 1, maxBlur: 0 }, res: 0.5, step: 5 },
  plaza: { yaw: 0, target: [0, 1.5, -6], dist: 60, hero: [2.5, 7] },
  northmid: { yaw: 0, target: [0, 1.5, -100], dist: 56, hero: [1, -84] },
  eastmid: { yaw: -90, target: [96, 1.5, 0], dist: 56, hero: [80, 1] },
  north: { yaw: 0, target: [0, 1.5, -150], dist: 56, hero: [1, -138] },
  east: { yaw: -90, target: [142, 1.5, 0], dist: 56, hero: [128, 1] },
  west: { yaw: 90, target: [-30, 1.5, 0], dist: 52, hero: [-16, -1] },
  south: { yaw: 180, target: [0, 1.5, 22], dist: 50, hero: [-1, 14] },
};
const SHOT = SHOTS[new URLSearchParams(location.search).get('shot')] || SHOTS.plaza;
const CAMYAW = SHOT.yaw * Math.PI / 180;
const rotY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const HERO_AT = SHOT.hero;
const H = createHarness({
  ground: C.snow, stock: '#eef1f6',
  light: { key: '#fbf0e0', fill: '#a4bbe0', leak: '#6c84b0', keyDir: rotY([-0.8, 0.95, 0.55], CAMYAW) },
  view: { yaw: SHOT.yaw, pitch: SHOT.pitch || 47, dist: SHOT.dist, target: SHOT.target }, lens: SHOT.lens || { focusBand: 0.42, maxBlur: 9 },
  bounds: { x0: -176, x1: 176, z0: -186, z1: 114 }, play: true,
  walkArea: { x0: HERO_AT[0] - 4, x1: HERO_AT[0] + 4, z0: HERO_AT[1] - 4, z1: HERO_AT[1] + 4 }, subject: HERO_AT,
});
const { flags } = H;
let RES = SHOT.res || 1;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });
const D = P2.draw2;
let rnd = P2.rng(11);
const between = (a, b) => a + rnd() * (b - a);

// ---- bố cục: quảng trường giữa, 4 phố chính ra 4 hướng, 4 ngõ vòng cung nối các phố -----------------------------------
const PLAZA = { x: 0, z: 0, r: 9 };
const ROAD = 2.1, LANE = 1.0, RINGS = [28, 84];
const ROADS = [                                                         // [x0, z0, x1, z1]
  [0, -9, 0, -158], [9, 0, 140, 0], [-9, 0, -152, 0], [0, 9, 0, 100],
];
const QUADS = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
const ALLEYS = RINGS.flatMap((R) => QUADS.map(([sx, sz]) => { const n = Math.round(R / 4);
  return P2.pathLine(Array.from({ length: n + 1 }, (_, i) => { const t = 0.04 + i / n * (Math.PI / 2 - 0.08); return [sx * R * Math.sin(t) + Math.sin(i * 1.7) * 0.6, sz * R * Math.cos(t) + Math.cos(i * 1.3) * 0.6]; }), { step: 0.4 }); }));
const segDist = (x, z, [x0, z0, x1, z1]) => { const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - x0 - dx * t, z - z0 - dz * t); };
const roadDist = (x, z) => Math.min(...ROADS.map((r) => segDist(x, z, r)));
const alleyDist = (x, z) => Math.min(...ALLEYS.map((p) => p.dist(x, z)));
const POND = { x: 152, z: 0, rx: 8.5, rz: 6.5 };
const pondPts = (k = 1) => Array.from({ length: 44 }, (_, i) => { const a = i / 44 * Math.PI * 2, w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5); return [POND.x + Math.cos(a) * POND.rx * k * w, POND.z + Math.sin(a) * POND.rz * k * w]; });
const inPond = (x, z, k = 1) => ((x - POND.x) / (POND.rx * k)) ** 2 + ((z - POND.z) / (POND.rz * k)) ** 2 < 1;
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const free = (x, z, m = 0) => roadDist(x, z) > ROAD + 0.6 + m && alleyDist(x, z) > LANE + 0.4 + m && !inPond(x, z, 1.15)
  && Math.hypot(x - PLAZA.x, z - PLAZA.z) > PLAZA.r + 0.6 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);

// ---- nền in: tuyết loang, phố lát đá, ngõ tuyết giẫm, quảng trường tròn, hồ băng --------------------------------------
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, drifts, water }) => {
  washes([C.snowB, C.snowB, C.snowC, C.drift, '#dde3ee']);
  const stones = (pts, half, n) => { for (let i = 0; i < n; i++) { const p = pts[Math.floor(r() * pts.length)], ox = (r() - 0.5) * half * 1.7, oz = (r() - 0.5) * half * 1.7;
    g.fillStyle = P2.rgba(r() < 0.55 ? C.cobbleD : '#ebe4d8', 0.6); g.beginPath(); g.ellipse(X(p[0] + ox), Z(p[1] + oz), (0.35 + r() * 0.2) * ppu, (0.26 + r() * 0.1) * ppu, r() * 3, 0, 7); g.fill(); } };
  for (const p of ALLEYS) { torn(bandOf(p.pts, LANE + 0.15), '#dbe2ec', 'rgba(255,255,255,0.85)');
    g.fillStyle = P2.rgba('#9fb0c8', 0.45); for (let i = 0; i < p.pts.length; i++) { const [x, z] = p.pts[i]; g.beginPath(); g.ellipse(X(x + (r() - 0.5) * 0.8), Z(z + (r() - 0.5) * 0.8), 0.1 * ppu, 0.17 * ppu, r() * 3, 0, 7); g.fill(); } }
  for (const [x0, z0, x1, z1] of ROADS) {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.5), pts = Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n + Math.sin(i * 0.31) * 0.15, z0 + (z1 - z0) * i / n + Math.cos(i * 0.27) * 0.15]);
    torn(bandOf(pts, ROAD + 0.25), C.cobbleD, 'rgba(255,255,255,0.8)'); torn(bandOf(pts, ROAD), C.cobble);
    stones(pts, ROAD, n * 9);
    g.fillStyle = 'rgba(248,251,255,0.85)'; for (let i = 0; i < n; i += 2) for (const sd of [-1, 1]) { const [x, z] = pts[i], ux = (z1 - z0) / Math.hypot(x1 - x0, z1 - z0), uz = -(x1 - x0) / Math.hypot(x1 - x0, z1 - z0);
      g.beginPath(); g.ellipse(X(x + sd * ux * (ROAD - 0.1)), Z(z + sd * uz * (ROAD - 0.1)), (0.4 + r() * 0.5) * ppu, 0.25 * ppu, r() * 3, 0, 7); g.fill(); }   // tuyết đọng mép phố
  }
  const disc = (k) => Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2; return [PLAZA.x + Math.cos(a) * PLAZA.r * k, PLAZA.z + Math.sin(a) * PLAZA.r * k]; });
  torn(disc(1.04), C.cobbleD); torn(disc(1), C.cobble);
  for (let ring = 1; ring < 7; ring++) { const rr = ring / 7 * PLAZA.r, n = Math.round(ring * 9);
    for (let i = 0; i < n; i++) { const a = (i + (ring % 2) * 0.5) / n * Math.PI * 2; g.fillStyle = P2.rgba(r() < 0.5 ? C.cobbleD : '#e6ded2', 0.6); g.beginPath(); g.ellipse(X(PLAZA.x + Math.cos(a) * rr), Z(PLAZA.z + Math.sin(a) * rr), 0.5 * ppu, 0.36 * ppu, a, 0, 7); g.fill(); } }
  water(pondPts(1), { colors: [C.ice, C.iceD], rim: '#f4f7fa', marks: 'cracks', markColor: 'rgba(250,252,255,0.85)' });
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.08 * ppu;
  for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(X(POND.x + (r() - 0.5) * 5), Z(POND.z + (r() - 0.5) * 3), (1.5 + r() * 2.5) * ppu, (0.6 + r()) * ppu, r() * 3, 0, 4 + r() * 2); g.stroke(); }
  drifts((x, y) => { g.fillStyle = r() < 0.6 ? P2.rgba('#ffffff', 0.8) : P2.rgba(C.drift, 0.7); g.beginPath(); g.ellipse(x, y, 2 + r() * 3, 1 + r() * 1.5, r() * 3, 0, 7); g.fill(); });
});

// ---- mảnh ghép -------------------------------------------------------------------------------------------------
// thông phủ tuyết: tán thông in nhiều tầng + mũ tuyết vỏ sò ở mép từng tầng
const snowyPine = (leaf) => (P) => {
  EX.paintPine({ leaf, trunk: C.trunk, ink: C.ink })(P);
  const { box, pts } = P, cx = (box.x0 + box.x1) / 2;
  const tips = P2.tierTips(pts, box);
  tips.forEach(([hw, yb], k) => {
    const n = Math.max(3, Math.round(hw * 2 / (box.w * 0.16))), sw = hw * 2 / n, th = box.h * 0.045;
    P.layer((gg) => {
      gg.beginPath(); gg.moveTo(cx - hw, yb + th);
      for (let i = 0; i < n; i++) { const x0 = cx - hw + i * sw; gg.quadraticCurveTo(x0 + sw / 2, yb - th * 0.9, x0 + sw, yb + th); }
      gg.lineTo(cx + hw * 0.55, yb + th * 2.4); gg.quadraticCurveTo(cx, yb + th * 3.4, cx - hw * 0.55, yb + th * 2.4); gg.closePath(); gg.fill();
    }, '#f5f8fb', { lip: 1, shadow: 1, depth: 1 });
  });
  P.layer((gg) => { gg.beginPath(); gg.ellipse(cx, box.y1 - box.h * 0.06, box.w * 0.06, box.h * 0.06, 0, 0, 7); gg.fill(); }, '#f5f8fb', { lip: 1 });
};
const K = {
  pine: (h = between(7, 10)) => [P2.roughen(EX.shape.pine(rnd, { w: h * 0.58, h, tiers: 4 }), rnd), snowyPine(rnd() < 0.5 ? C.pine : C.pineB)],
  bush: () => { const w = between(3.6, 5); return [P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.55, lobes: 7, depth: 0.16 }), rnd), (P) => {
    EX.paintBush({ leaf: '#4f7a5a', accents: [C.red, '#f6ecd6'] }, { bands: 1, flowers: false, motifs: true, grass: false })(P);
    const { box } = P; P.layer((gg) => { gg.beginPath(); gg.moveTo(box.x0, box.y1 - box.h * 0.32);
      for (let i = 0; i <= 6; i++) gg.quadraticCurveTo(box.x0 + box.w * (i + 0.5) / 6, box.y1 - box.h * (0.18 + (i % 2) * 0.08), box.x0 + box.w * (i + 1) / 6, box.y1 - box.h * 0.32);
      gg.lineTo(box.x1, box.y1 + 2); gg.lineTo(box.x0, box.y1 + 2); gg.closePath(); gg.fill(); }, '#f5f8fb', { lip: 1, shadow: 1 }); }]; },
  rock: () => { const w = between(2.6, 4); return [P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.5, lobes: 4, depth: 0.1 }), rnd), (P) => {
    EX.paintRock({ stone: C.stone, ink: C.ink })(P);
    const { box } = P; P.layer((gg) => { gg.beginPath(); gg.ellipse((box.x0 + box.x1) / 2, box.y1, box.w * 0.42, box.h * 0.28, 0, 0, 7); gg.fill(); }, '#f5f8fb', { lip: 1 }); }]; },
  drift: (w = between(4, 7)) => [P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.3, lobes: 3, depth: 0.12 }), rnd), (P) => {
    P.gradient('#f8fafc', C.drift, 0.55); P.felt(0.6); P.marks('dot', { color: '#ffffff', alpha: 0.6, size: 0.03, density: 0.5 }); P.innerShade('#7d92b4', { alpha: 0.3, blurPx: 8 }); }],
  lamp: () => [P2.fromDrawing((g) => { D.rect(g, -0.07, 0, 0.14, 2.3); D.rect(g, -0.24, 2.2, 0.48, 0.55, 0.06); D.poly(g, [[-0.32, 2.72], [0, 3.0], [0.32, 2.72]]); D.rect(g, -0.25, 0, 0.5, 0.14); }, { w: 0.7, h: 3.05, name: 'lamp' }),
    (P) => { const { box, g } = P; P.fill('#2f3b36'); P.draw(() => { g.fillStyle = '#ffd27a'; g.fillRect(box.x0 + box.w * 0.25, box.y0 + box.h * 0.74, box.w * 0.5, box.h * 0.13); g.fillStyle = '#f5f8fb'; g.fillRect(box.x0, box.y0 + box.h * 0.93, box.w, box.h * 0.07); g.fillStyle = C.red; g.fillRect(box.x0 + box.w * 0.3, box.y0 + box.h * 0.6, box.w * 0.4, box.h * 0.05); }); P.innerShade('#10140f', { alpha: 0.4, blurPx: 4 }); }],
  fence: () => [EX.shape.fence({ w: 5.4, h: 1.8, pickets: 6 }), (P) => { EX.paintWood({ wood: '#a87048' }, { planks: 1 })(P); const { box, g } = P; P.draw(() => { g.fillStyle = '#f5f8fb'; g.fillRect(box.x0, box.y1 - box.h * 0.1, box.w, box.h * 0.1); }); }],
  hay: () => [P2.roughen(P2.shape.mound(rnd, { w: 3, h: 2, lobes: 3, depth: 0.08 }), rnd), (P) => { P.gradient('#e2bc62', '#b88a3a', 0.5); P.marks('hatch', { color: '#8a6428', alpha: 0.45, size: 0.05, angle: 0.5 }); P.layer((gg) => { const { box } = P; gg.beginPath(); gg.ellipse((box.x0 + box.x1) / 2, box.y1, box.w * 0.45, box.h * 0.25, 0, 0, 7); gg.fill(); }, '#f5f8fb', { lip: 1 }); P.innerShade('#5a3a14', { alpha: 0.35, blurPx: 8 }); }],
  bench: () => [EX.props.bench(2.0), EX.paintWood({ wood: C.wood })],
  barrel: () => [EX.props.barrel(2.0), EX.paintWood({ wood: '#8a4a2a' }, { planks: 4, vertical: true })],
};
// ---- đồ Noel và nhân vật: mỗi thứ là một hình vẽ, cắt + in thành nhiều lớp giấy (drawnPiece: y hướng lên, gốc ở chân)
const GROW = { santa: 1.5, elf: 1.55, kid: 1.55, penguin: 1.5, reindeer: 1.4, snowman: 1.4, gingerbread: 1.5, rabbit: 1.4, owl: 1.4, mailbox: 1.3, present: 1.3, 'candy cane': 1.3, sled: 1.3, stall: 1.25, letters: 1.3 };
const piece = (w, h, name, draw) => { const k = GROW[name] || 1; return P2.drawnPiece((g, ink) => { g.save(); g.scale(k, k); draw(g, ink); g.restore(); }, { w: w * k, h: h * k, name }); };
const present = (c1 = C.red, c2 = C.gold, s = 1) => piece(1.4 * s, 1.5 * s, 'present', (g, ink) => {
  g.fillStyle = ink(c1); D.rect(g, -0.6 * s, 0, 1.2 * s, 1.0 * s, 0.04 * s);
  g.fillStyle = ink(P2.shade(c1, 0.12)); D.rect(g, -0.66 * s, 0.9 * s, 1.32 * s, 0.24 * s, 0.04 * s);
  g.fillStyle = ink(c2); D.rect(g, -0.1 * s, 0, 0.2 * s, 1.14 * s); D.ell(g, -0.2 * s, 1.24 * s, 0.2 * s, 0.13 * s, 0.5); D.ell(g, 0.2 * s, 1.24 * s, 0.2 * s, 0.13 * s, -0.5);
  g.fillStyle = ink(P2.shade(c2, 0.4), 'print'); for (let i = 0; i < 6; i++) D.ell(g, (-0.45 + (i % 3) * 0.32) * s, (0.25 + Math.floor(i / 3) * 0.45) * s, 0.06 * s, 0.06 * s);
});
const candyCane = (s = 1) => piece(1.4 * s, 2.6 * s, 'candy cane', (g, ink) => {
  g.fillStyle = ink('#fbf3ea'); D.rect(g, -0.1 * s, 0, 0.2 * s, 2.0 * s, 0.08 * s);
  g.beginPath(); g.arc(0.25 * s, 2.0 * s, 0.35 * s, Math.PI, 0, true); g.arc(0.25 * s, 2.0 * s, 0.15 * s, 0, Math.PI, false); g.closePath(); g.fill();
  g.fillStyle = ink(C.red, 'print'); for (let i = 0; i < 6; i++) { g.save(); g.translate(0, (0.2 + i * 0.32) * s); g.rotate(0.6); g.fillRect(-0.15 * s, -0.05 * s, 0.3 * s, 0.1 * s); g.restore(); }
});
const santa = () => piece(2.4, 3.6, 'santa', (g, ink) => {
  g.fillStyle = ink('#2a1d1a'); D.rect(g, -0.55, 0, 0.45, 0.32, 0.1); D.rect(g, 0.1, 0, 0.45, 0.32, 0.1);
  g.fillStyle = ink(C.red); D.poly(g, [[-0.85, 0.3], [0.85, 0.3], [0.62, 2.1], [-0.62, 2.1]]);
  g.fillStyle = ink(C.red); D.ell(g, -0.85, 1.5, 0.22, 0.55, 0.4); D.ell(g, 0.85, 1.5, 0.22, 0.55, -0.4);
  g.fillStyle = ink('#f6f3ee'); D.rect(g, -0.88, 0.28, 1.76, 0.22, 0.1); D.rect(g, -0.1, 0.5, 0.2, 1.6);
  g.fillStyle = ink('#2a1d1a'); D.rect(g, -0.68, 1.0, 1.36, 0.2); g.fillStyle = ink(C.gold, 'print'); D.rect(g, -0.13, 0.98, 0.26, 0.24, 0.03);
  g.fillStyle = ink(C.skin); D.ell(g, 0, 2.5, 0.42, 0.42); D.ell(g, -0.98, 1.08, 0.13, 0.13); D.ell(g, 0.98, 1.08, 0.13, 0.13);
  g.fillStyle = ink('#f6f3ee'); D.ell(g, 0, 2.2, 0.5, 0.45); D.ell(g, 0, 2.5, 0.28, 0.12);
  g.fillStyle = ink(C.red); D.poly(g, [[-0.45, 2.75], [0.45, 2.75], [0.5, 3.3], [0.1, 3.4]]);
  g.fillStyle = ink('#f6f3ee'); D.rect(g, -0.5, 2.7, 1.0, 0.18, 0.08); D.ell(g, 0.55, 3.3, 0.14, 0.14);
  g.fillStyle = ink('#2a1d1a', 'print'); D.ell(g, -0.14, 2.6, 0.04, 0.05); D.ell(g, 0.14, 2.6, 0.04, 0.05);
  g.fillStyle = ink('#e88a7a', 'print'); D.ell(g, 0, 2.5, 0.07, 0.06);
});
const elf = (coat = C.green, s = 1) => piece(1.5 * s, 2.5 * s, 'elf', (g, ink) => {
  g.fillStyle = ink('#5a2e1e'); D.ell(g, -0.25 * s, 0.08 * s, 0.22 * s, 0.09 * s); D.ell(g, 0.25 * s, 0.08 * s, 0.22 * s, 0.09 * s);
  g.fillStyle = ink(C.red); D.rect(g, -0.28 * s, 0.1 * s, 0.18 * s, 0.5 * s); D.rect(g, 0.1 * s, 0.1 * s, 0.18 * s, 0.5 * s);
  g.fillStyle = ink(coat); D.poly(g, [[-0.55 * s, 0.55 * s], [0.55 * s, 0.55 * s], [0.35 * s, 1.45 * s], [-0.35 * s, 1.45 * s]]);
  g.fillStyle = ink(C.gold); D.rect(g, -0.4 * s, 0.9 * s, 0.8 * s, 0.12 * s);
  g.fillStyle = ink(C.skin); D.ell(g, 0, 1.75 * s, 0.34 * s, 0.33 * s); D.poly(g, [[-0.3 * s, 1.8 * s], [-0.55 * s, 1.95 * s], [-0.3 * s, 1.68 * s]]); D.poly(g, [[0.3 * s, 1.8 * s], [0.55 * s, 1.95 * s], [0.3 * s, 1.68 * s]]);
  g.fillStyle = ink(coat); D.poly(g, [[-0.36 * s, 1.95 * s], [0.36 * s, 1.95 * s], [0.55 * s, 2.4 * s], [0.05 * s, 2.25 * s]]);
  g.fillStyle = ink(C.gold); D.ell(g, 0.58 * s, 2.38 * s, 0.1 * s, 0.1 * s);
  g.fillStyle = ink('#2a1d1a', 'print'); D.ell(g, -0.12 * s, 1.78 * s, 0.035 * s, 0.045 * s); D.ell(g, 0.12 * s, 1.78 * s, 0.035 * s, 0.045 * s);
  g.fillStyle = ink('#e88a7a', 'print'); D.ell(g, -0.2 * s, 1.66 * s, 0.06 * s, 0.04 * s); D.ell(g, 0.2 * s, 1.66 * s, 0.06 * s, 0.04 * s);
});
const penguin = (s = 1) => piece(1.2 * s, 1.8 * s, 'penguin', (g, ink) => {
  g.fillStyle = ink('#f0a030'); D.ell(g, -0.2 * s, 0.06 * s, 0.18 * s, 0.07 * s); D.ell(g, 0.2 * s, 0.06 * s, 0.18 * s, 0.07 * s);
  g.fillStyle = ink('#26303e'); D.ell(g, 0, 0.75 * s, 0.48 * s, 0.7 * s); D.ell(g, 0, 1.45 * s, 0.34 * s, 0.32 * s);
  g.fillStyle = ink('#f6f3ee'); D.ell(g, 0, 0.7 * s, 0.32 * s, 0.55 * s); D.ell(g, 0, 1.42 * s, 0.22 * s, 0.2 * s);
  g.fillStyle = ink(C.red); D.rect(g, -0.36 * s, 1.15 * s, 0.72 * s, 0.13 * s, 0.05 * s); D.rect(g, 0.15 * s, 0.75 * s, 0.14 * s, 0.45 * s, 0.05 * s);
  g.fillStyle = ink('#f0a030', 'print'); D.poly(g, [[-0.07 * s, 1.4 * s], [0.07 * s, 1.4 * s], [0, 1.3 * s]]);
  g.fillStyle = ink('#26303e', 'print'); D.ell(g, -0.09 * s, 1.5 * s, 0.035 * s, 0.045 * s); D.ell(g, 0.09 * s, 1.5 * s, 0.035 * s, 0.045 * s);
});
const snowman = (s = 1) => piece(2.3 * s, 3.4 * s, 'snowman', (g, ink) => {
  g.fillStyle = ink('#f7f9fc'); D.ell(g, 0, 0.75 * s, 0.82 * s, 0.75 * s); D.ell(g, 0, 1.85 * s, 0.6 * s, 0.55 * s); D.ell(g, 0, 2.6 * s, 0.42 * s, 0.4 * s);
  g.fillStyle = ink('#6b4128'); D.poly(g, [[-0.55 * s, 1.95 * s], [-1.0 * s, 2.35 * s], [-0.95 * s, 2.4 * s], [-0.5 * s, 2.05 * s]]); D.poly(g, [[0.55 * s, 1.95 * s], [1.0 * s, 2.3 * s], [0.95 * s, 2.36 * s], [0.5 * s, 2.05 * s]]);
  g.fillStyle = ink(C.red); D.rect(g, -0.48 * s, 2.2 * s, 0.96 * s, 0.18 * s, 0.06 * s); D.rect(g, 0.15 * s, 1.75 * s, 0.2 * s, 0.5 * s, 0.05 * s);
  g.fillStyle = ink('#2a2a33'); D.rect(g, -0.42 * s, 2.92 * s, 0.84 * s, 0.1 * s); D.rect(g, -0.28 * s, 2.98 * s, 0.56 * s, 0.24 * s);
  g.fillStyle = ink('#f08a30', 'print'); D.poly(g, [[0, 2.6 * s], [0.3 * s, 2.55 * s], [0, 2.5 * s]]);
  g.fillStyle = ink('#2a2a33', 'print'); for (const [x, y] of [[-0.13, 2.72], [0.13, 2.72], [0, 1.9], [0, 1.65], [0, 1.4]]) D.ell(g, x * s, y * s, 0.05 * s, 0.05 * s);
});
const reindeer = (s = 1) => piece(3.3 * s, 3.0 * s, 'reindeer', (g, ink) => {
  const c = '#9a6a44', d = '#6e4a2e';
  g.fillStyle = ink(d); for (const x of [-0.8, -0.5, 0.45, 0.75]) D.rect(g, x * s, 0, 0.16 * s, 0.9 * s, 0.05 * s);
  g.fillStyle = ink(c); D.ell(g, 0, 1.05 * s, 1.0 * s, 0.45 * s); D.poly(g, [[0.6 * s, 1.1 * s], [0.95 * s, 1.85 * s], [1.15 * s, 1.75 * s], [0.95 * s, 1.0 * s]]);
  g.fillStyle = ink(c); D.ell(g, 1.12 * s, 1.95 * s, 0.32 * s, 0.24 * s, -0.3);
  g.fillStyle = ink('#c9a070'); for (const [x, a] of [[0.95, -0.5], [1.18, 0.3]]) { D.rect(g, x * s, 2.1 * s, 0.07 * s, 0.6 * s); D.poly(g, [[x * s, 2.45 * s], [(x + Math.sin(a) * 0.4) * s, 2.75 * s], [(x + Math.sin(a) * 0.4 + 0.06) * s, 2.7 * s], [(x + 0.07) * s, 2.4 * s]]); }
  g.fillStyle = ink('#f3e6cf'); D.ell(g, -0.1 * s, 0.9 * s, 0.7 * s, 0.22 * s);
  g.fillStyle = ink(C.red); D.ell(g, 1.42 * s, 1.88 * s, 0.1 * s, 0.1 * s); D.rect(g, 0.62 * s, 1.35 * s, 0.4 * s, 0.12 * s, 0.04 * s, 0.5);
  g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0.8 * s, 1.32 * s, 0.07 * s, 0.07 * s);
  g.fillStyle = ink('#2a1d1a', 'print'); D.ell(g, 1.18 * s, 2.0 * s, 0.04 * s, 0.05 * s);
});
const kid = (coat, hat, s = 1) => piece(1.4 * s, 2.6 * s, 'kid', (g, ink) => {
  g.fillStyle = ink('#3a2c2a'); D.rect(g, -0.3 * s, 0, 0.24 * s, 0.7 * s, 0.06 * s); D.rect(g, 0.06 * s, 0, 0.24 * s, 0.7 * s, 0.06 * s);
  g.fillStyle = ink(coat); D.rect(g, -0.45 * s, 0.6 * s, 0.9 * s, 0.95 * s, 0.25 * s); D.ell(g, -0.5 * s, 1.1 * s, 0.14 * s, 0.38 * s, 0.3); D.ell(g, 0.5 * s, 1.1 * s, 0.14 * s, 0.38 * s, -0.3);
  g.fillStyle = ink(C.cream); D.rect(g, -0.4 * s, 1.45 * s, 0.8 * s, 0.18 * s, 0.08 * s); D.rect(g, 0.12 * s, 1.0 * s, 0.18 * s, 0.5 * s, 0.05 * s);
  g.fillStyle = ink(C.skin); D.ell(g, 0, 1.92 * s, 0.36 * s, 0.35 * s);
  g.fillStyle = ink(hat); D.rect(g, -0.38 * s, 2.05 * s, 0.76 * s, 0.32 * s, 0.16 * s); g.fillStyle = ink(C.cream); D.ell(g, 0, 2.45 * s, 0.13 * s, 0.12 * s); D.rect(g, -0.4 * s, 2.02 * s, 0.8 * s, 0.1 * s, 0.04 * s);
  g.fillStyle = ink('#2a1d1a', 'print'); D.ell(g, -0.12 * s, 1.9 * s, 0.035 * s, 0.045 * s); D.ell(g, 0.12 * s, 1.9 * s, 0.035 * s, 0.045 * s);
  g.fillStyle = ink('#e88a7a', 'print'); D.ell(g, -0.2 * s, 1.8 * s, 0.06 * s, 0.04 * s); D.ell(g, 0.2 * s, 1.8 * s, 0.06 * s, 0.04 * s);
});
const gingerbread = (s = 1) => piece(1.5 * s, 1.7 * s, 'gingerbread', (g, ink) => {
  g.fillStyle = ink('#b86a34'); D.ell(g, 0, 1.25 * s, 0.32 * s, 0.3 * s); D.rect(g, -0.32 * s, 0.4 * s, 0.64 * s, 0.7 * s, 0.2 * s);
  D.ell(g, -0.48 * s, 0.9 * s, 0.24 * s, 0.11 * s, 0.4); D.ell(g, 0.48 * s, 0.9 * s, 0.24 * s, 0.11 * s, -0.4); D.ell(g, -0.2 * s, 0.22 * s, 0.13 * s, 0.25 * s, -0.2); D.ell(g, 0.2 * s, 0.22 * s, 0.13 * s, 0.25 * s, 0.2);
  g.fillStyle = ink('#fbf3ea', 'print'); for (const y of [0.85, 0.65]) D.ell(g, 0, y * s, 0.05 * s, 0.05 * s); D.ell(g, -0.1 * s, 1.3 * s, 0.04 * s, 0.04 * s); D.ell(g, 0.1 * s, 1.3 * s, 0.04 * s, 0.04 * s);
  g.fillStyle = ink(C.red, 'print'); D.rect(g, -0.18 * s, 1.03 * s, 0.36 * s, 0.07 * s);
});
const rabbit = (s = 1) => piece(1.1 * s, 1.3 * s, 'rabbit', (g, ink) => {
  g.fillStyle = ink('#f4f2ee'); D.ell(g, 0, 0.35 * s, 0.42 * s, 0.33 * s); D.ell(g, 0.28 * s, 0.72 * s, 0.22 * s, 0.2 * s); D.ell(g, 0.22 * s, 1.0 * s, 0.07 * s, 0.25 * s, -0.2); D.ell(g, 0.36 * s, 1.0 * s, 0.07 * s, 0.24 * s, 0.2);
  g.fillStyle = ink('#f2b8c0', 'print'); D.ell(g, 0.22 * s, 1.0 * s, 0.03 * s, 0.16 * s, -0.2); g.fillStyle = ink('#2a1d1a', 'print'); D.ell(g, 0.35 * s, 0.75 * s, 0.035 * s, 0.04 * s);
});
const owl = (s = 1) => piece(1.0 * s, 1.4 * s, 'owl', (g, ink) => {
  g.fillStyle = ink('#8a6a4e'); D.ell(g, 0, 0.6 * s, 0.45 * s, 0.6 * s); D.poly(g, [[-0.4 * s, 0.95 * s], [-0.32 * s, 1.35 * s], [-0.1 * s, 1.1 * s]]); D.poly(g, [[0.4 * s, 0.95 * s], [0.32 * s, 1.35 * s], [0.1 * s, 1.1 * s]]);
  g.fillStyle = ink('#e9d8bc'); D.ell(g, 0, 0.45 * s, 0.28 * s, 0.36 * s);
  g.fillStyle = ink('#f6ecd6'); D.ell(g, -0.16 * s, 0.95 * s, 0.15 * s, 0.15 * s); D.ell(g, 0.16 * s, 0.95 * s, 0.15 * s, 0.15 * s);
  g.fillStyle = ink('#2a1d1a', 'print'); D.ell(g, -0.16 * s, 0.95 * s, 0.06 * s, 0.07 * s); D.ell(g, 0.16 * s, 0.95 * s, 0.06 * s, 0.07 * s);
});
const mailbox = () => piece(1.4, 2.4, 'mailbox', (g, ink) => {
  g.fillStyle = ink('#3a3a42'); D.rect(g, -0.12, 0, 0.24, 1.2);
  g.fillStyle = ink(C.red); D.rect(g, -0.55, 1.1, 1.1, 0.95, 0.1); D.ell(g, 0, 2.05, 0.55, 0.3);
  g.fillStyle = ink(C.gold, 'print'); D.rect(g, -0.32, 1.75, 0.64, 0.08); g.fillStyle = ink('#fbf3ea', 'print'); D.rect(g, -0.25, 1.35, 0.5, 0.3, 0.03);
  g.fillStyle = ink('#f5f8fb'); D.ell(g, 0, 2.3, 0.5, 0.1);
});
const sled = (c = C.red) => piece(2.6, 1.3, 'sled', (g, ink) => {
  g.fillStyle = ink('#6e3f24'); D.rect(g, -1.2, 0, 2.2, 0.12, 0.05); g.beginPath(); g.arc(1.0, 0.35, 0.3, -Math.PI / 2, Math.PI / 2); g.arc(1.0, 0.35, 0.18, Math.PI / 2, -Math.PI / 2, true); g.closePath(); g.fill();
  D.rect(g, -0.9, 0.05, 0.1, 0.45); D.rect(g, 0.6, 0.05, 0.1, 0.45);
  g.fillStyle = ink(c); D.rect(g, -1.1, 0.45, 2.0, 0.28, 0.06); g.fillStyle = ink(C.gold, 'print'); D.rect(g, -1.0, 0.55, 1.8, 0.06);
});
const stall = (awn, goods, s = 1) => piece(4.6 * s, 4.4 * s, 'stall', (g, ink) => {
  g.fillStyle = ink('#7a4a2a'); D.rect(g, -2.0 * s, 0, 0.2 * s, 3.4 * s); D.rect(g, 1.8 * s, 0, 0.2 * s, 3.4 * s);
  g.fillStyle = ink('#b07a4a'); D.rect(g, -2.0 * s, 0, 4.0 * s, 1.35 * s, 0.05 * s);
  g.fillStyle = ink('#8a5634', 'print'); for (let i = 0; i < 5; i++) D.rect(g, (-1.9 + i * 0.8) * s, 0.05 * s, 0.05 * s, 1.25 * s);
  g.fillStyle = ink(awn); D.poly(g, [[-2.3 * s, 3.2 * s], [2.3 * s, 3.2 * s], [1.9 * s, 4.2 * s], [-1.9 * s, 4.2 * s]]);
  g.fillStyle = ink('#fbf3ea'); for (let i = 0; i < 4; i++) D.poly(g, [[(-1.7 + i * 1.08) * s, 3.22 * s], [(-1.16 + i * 1.08) * s, 3.22 * s], [(-1.0 + i * 1.0) * s, 4.18 * s], [(-1.45 + i * 1.0) * s, 4.18 * s]]);
  g.fillStyle = ink(awn); for (let i = 0; i < 8; i++) D.ell(g, (-2.0 + i * 0.57) * s, 3.15 * s, 0.3 * s, 0.22 * s);
  g.fillStyle = ink('#f5f8fb'); D.rect(g, -1.95 * s, 4.1 * s, 3.9 * s, 0.22 * s, 0.1 * s);
  goods(g, ink, s);
});
const goodsSweets = (g, ink, s) => { for (let i = 0; i < 5; i++) { g.fillStyle = ink([C.red, C.gold, '#e88aa8', C.green, '#f6ecd6'][i]); D.ell(g, (-1.5 + i * 0.75) * s, 1.6 * s, 0.3 * s, 0.28 * s); } g.fillStyle = ink('#fbf3ea', 'print'); for (let i = 0; i < 5; i++) D.ell(g, (-1.55 + i * 0.75) * s, 1.68 * s, 0.07 * s, 0.07 * s); };
const goodsCookies = (g, ink, s) => { g.fillStyle = ink('#b86a34'); for (let i = 0; i < 4; i++) { D.ell(g, (-1.4 + i * 0.95) * s, 1.75 * s, 0.26 * s, 0.24 * s); D.rect(g, (-1.6 + i * 0.95) * s, 1.35 * s, 0.4 * s, 0.5 * s, 0.12 * s); } g.fillStyle = ink('#fbf3ea', 'print'); for (let i = 0; i < 4; i++) D.ell(g, (-1.4 + i * 0.95) * s, 1.55 * s, 0.05 * s, 0.05 * s); };
const goodsToys = (g, ink, s) => { g.fillStyle = ink(C.blue); D.rect(g, -1.6 * s, 1.35 * s, 0.7 * s, 0.7 * s, 0.05 * s); g.fillStyle = ink(C.gold); D.ell(g, -0.2 * s, 1.75 * s, 0.38 * s, 0.38 * s); g.fillStyle = ink(C.red); D.rect(g, 0.5 * s, 1.35 * s, 0.5 * s, 1.0 * s, 0.05 * s); g.fillStyle = ink(C.green); D.poly(g, [[1.2 * s, 1.35 * s], [1.8 * s, 1.35 * s], [1.5 * s, 2.3 * s]]); };
// cây thông Noel lớn: tầng lá, dây kim tuyến, quả châu, ngôi sao, dựng bằng hai tấm cài chéo
const bigTree = () => piece(9.6, 16, 'big tree', (g, ink) => {
  g.fillStyle = ink(C.trunk); D.rect(g, -0.5, 0, 1.0, 1.6);
  const tiers = [[4.6, 1.2, 5.0], [3.8, 4.2, 4.2], [3.0, 7.0, 3.6], [2.1, 9.6, 3.2]];
  tiers.forEach(([hw, y, h], k) => { g.fillStyle = ink(k % 2 ? C.pine : C.pineB); g.beginPath(); g.moveTo(-hw, y); for (let i = 0; i < 6; i++) { const x0 = -hw + i * hw / 3; g.quadraticCurveTo(x0 + hw / 6, y - 0.45, x0 + hw / 3, y); } g.lineTo(0, y + h); g.closePath(); g.fill(); });
  tiers.forEach(([hw, y]) => { g.fillStyle = ink('#f5f8fb'); g.beginPath(); g.moveTo(-hw * 0.95, y + 0.1); for (let i = 0; i < 6; i++) { const x0 = -hw * 0.95 + i * hw * 0.95 / 3; g.quadraticCurveTo(x0 + hw * 0.95 / 6, y - 0.3, x0 + hw * 0.95 / 3, y + 0.1); } g.lineTo(hw * 0.6, y + 0.55); g.lineTo(-hw * 0.6, y + 0.55); g.closePath(); g.fill(); });
  g.fillStyle = ink(C.gold); for (const [y, w] of [[3.0, 3.6], [5.8, 2.9], [8.4, 2.1]]) { g.save(); g.translate(0, y); g.rotate(-0.18); D.rect(g, -w, -0.1, 2 * w, 0.2, 0.1); g.restore(); }
  g.fillStyle = ink(C.gold); D.poly(g, Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1.1; return [Math.cos(a) * r, 13.9 + Math.sin(a) * r]; }));
  const balls = [[-2.8, 2.2, C.red], [1.5, 2.0, '#4a74a8'], [3.2, 2.6, C.gold], [-1.0, 4.4, C.gold], [2.4, 4.8, C.red], [-2.4, 5.6, '#e88aa8'], [0.6, 6.7, C.red], [-1.5, 7.9, '#4a74a8'], [1.4, 8.6, C.gold], [-0.5, 10.6, C.red], [0.9, 11.3, '#e88aa8'], [-3.6, 3.4, '#e88aa8'], [3.5, 1.6, C.red]];
  for (const [x, y, c] of balls) { g.fillStyle = ink(c); D.ell(g, x, y, 0.36, 0.36); }
  g.fillStyle = ink('#fff6d8', 'print'); for (const [x, y] of balls) D.ell(g, x - 0.1, y + 0.1, 0.09, 0.09);
}, { res: 120 });
// nhà: hộp gấp (tường in cửa sổ sáng, mái in ngói) + lớp tuyết dày trên mái
const snowRoof = (roof) => (P) => {
  EX.paintRoof({ roof, ink: C.ink })(P);
  const { box } = P;
  P.layer((gg) => { gg.beginPath(); gg.moveTo(box.x0 - 2, box.y1 + 2); gg.lineTo(box.x0 - 2, box.y0 + box.h * 0.62);
    const n = 9; for (let i = 0; i < n; i++) { const xa = box.x0 + box.w * i / n, xb = box.x0 + box.w * (i + 1) / n; gg.quadraticCurveTo((xa + xb) / 2, box.y0 + box.h * (0.52 + (i % 2) * 0.05), xb, box.y0 + box.h * 0.62); }
    gg.lineTo(box.x1 + 2, box.y1 + 2); gg.closePath(); gg.fill(); }, '#f5f8fb', { lip: 1, shadow: 1, depth: 1 });
};
const LIFE = { chimneys: [], creatures: [], floaters: [] };
function house(x, z, { w, d, wallH, roofH, roof, wall = C.wall, windows = 2, yaw = 0, seed = 1, chimney = true }) {
  const node = boxHouse({ w, d, wallH, roofH, windows, chimney, colors: { wall, roof, window: C.window, door: C.redD, ink: C.ink }, paints: { roof: snowRoof(roof) }, paper: H.paper, seed, print: H.cardOpts(x, z) });
  const h = popup(null, null, { node, height: wallH + roofH, x, z, yaw, solid: Math.max(w, d) * 0.55 });
  if (node.userData.chimneyTop) LIFE.chimneys.push(node.userData.chimneyTop);
  H.glowing(h.group); H.lamp(x + Math.sin(yaw) * (d / 2 + 1.2), 2.2, z + Math.cos(yaw) * (d / 2 + 1.2), 1, 10);
  mark(x, z, Math.max(w, d) * 0.7 + 1);
  return h;
}
const put = ([pts, paint], x, z, o = {}) => { const h = popup(pts, paint, { x, z, yaw: o.yaw == null ? null : o.yaw + CAMYAW, scale: o.scale ?? 1, sway: o.sway ?? 0, cross: o.cross ?? false, solid: o.solid ?? 0 }); if (o.life) LIFE.creatures.push([h, o.life]); return h; };

// ---- nhân vật của bé: búp bê giấy mặc váy trắng (thân trước + thân nghiêng, chân và tay đung đưa khi đi) -----------
const heroDoll = () => {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const T = 0.05, PROFILE = -Math.PI / 2;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '' } = {}) => {
    const mesh = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [] });
    mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.name = name; parent.add(mesh); return mesh;
  };
  const dress = piece(1.5, 1.7, 'dress', (gg, ink) => {
    gg.fillStyle = ink('#fbf8f2'); D.poly(gg, [[-0.7, 0], [0.7, 0], [0.32, 1.25], [-0.32, 1.25]]); D.rect(gg, -0.34, 1.0, 0.68, 0.6, 0.18);
    gg.fillStyle = ink('#f19cb8'); D.rect(gg, -0.36, 0.95, 0.72, 0.16, 0.06); D.ell(gg, 0.2, 1.03, 0.16, 0.12);
    gg.fillStyle = ink('#f3c6d6', 'print'); for (let i = 0; i < 7; i++) D.ell(gg, -0.55 + i * 0.18, 0.12, 0.05, 0.05);
  });
  card(dress, 401, { y: 0.75, z: 0, name: 'dress' });
  const dressSide = piece(1.0, 1.7, 'dress side', (gg, ink) => { gg.fillStyle = ink('#efe9e0'); D.poly(gg, [[-0.45, 0], [0.45, 0], [0.2, 1.25], [-0.2, 1.25]]); D.rect(gg, -0.22, 1.0, 0.44, 0.6, 0.14); gg.fillStyle = ink('#f19cb8'); D.rect(gg, -0.23, 0.95, 0.46, 0.16, 0.05); });
  card(dressSide, 402, { y: 0.75, z: -0.55, ry: PROFILE, name: 'dress side' });
  const legs = [-0.22, 0.22].map((x, i) => { const hip = new H.THREE.Group(); hip.position.set(x, 0.9, -0.12); body.add(hip);
    card(piece(0.3, 0.95, 'leg', (gg, ink) => { gg.fillStyle = ink(C.skin); D.rect(gg, -0.08, 0.15, 0.16, 0.75, 0.05); gg.fillStyle = ink('#e3708f'); D.rect(gg, -0.12, 0, 0.26, 0.2, 0.08); }), 410 + i, { y: -0.92, parent: hip, name: 'leg' }); return hip; });
  const face = piece(1.0, 1.0, 'face', (gg, ink) => {
    gg.fillStyle = ink('#3b2418'); D.ell(gg, 0, 0.45, 0.46, 0.46); gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.38, 0.36, 0.36);
    gg.fillStyle = ink('#3b2418'); D.rect(gg, -0.36, 0.56, 0.72, 0.2, 0.1);
    gg.fillStyle = ink('#f19cb8'); D.ell(gg, 0.34, 0.74, 0.14, 0.1, 0.5);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.12, 0.38, 0.04, 0.05); D.ell(gg, 0.12, 0.38, 0.04, 0.05);
    gg.fillStyle = ink('#e88a7a', 'print'); D.ell(gg, -0.2, 0.28, 0.06, 0.04); D.ell(gg, 0.2, 0.28, 0.06, 0.04); gg.fillStyle = ink('#b8485a', 'print'); D.rect(gg, -0.06, 0.2, 0.12, 0.03, 0.015);
  });
  card(face, 404, { y: 2.3, z: 0.08, back: (P) => { P.fill('#3b2418'); P.felt(); }, name: 'face' });
  const arms = [-0.5, 0.5].map((x, i) => { const sh = new H.THREE.Group(); sh.position.set(x, 2.3, 0); body.add(sh);
    card(piece(0.3, 0.8, 'arm', (gg, ink) => { gg.fillStyle = ink('#fbf8f2'); D.rect(gg, -0.1, 0.4, 0.2, 0.36, 0.08); gg.fillStyle = ink(C.skin); D.rect(gg, -0.07, 0.05, 0.14, 0.4, 0.06); D.ell(gg, 0, 0.06, 0.08, 0.07); }), 430 + i, { y: -0.78, parent: sh, name: 'arm' }); return sh; });
  const legLen = 1.1, stepLen = 1.1, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => { const ph = walked / stepLen * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1; arms[0].rotation.x = l0 * 0.6; arms[1].rotation.x = l1 * 0.6; body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait; };
  return g;
};

// ---- dựng làng ------------------------------------------------------------------------------------------------
// nhà dọc phố: mặt nhà quay ra phố. Phố Bắc/Nam: nhà hai bên quay ngang; phố Đông/Tây: nhà bên bắc quay xuống, bên nam quay lên
const faceRoad = (x, z) => { const ax = Math.abs(x), az = Math.abs(z); return ax < az ? (x < 0 ? Math.PI / 2 : -Math.PI / 2) : (z < 0 ? 0 : Math.PI); };
const ROOFS = [C.red, C.blue, C.green, '#8a5634', C.plum, '#c0703a'];
function townHouse(x, z, o = {}) { return house(x, z, { w: 6.4, d: 4.6, wallH: 4, roofH: 3, roof: ROOFS[Math.floor(rnd() * ROOFS.length)], windows: 2, seed: Math.round(x * 7 + z * 13), yaw: faceRoad(x, z), ...o }); }
function buildWorld() {
  // QUẢNG TRƯỜNG: cây thông lớn, quà, vòng đèn, ghế, trẻ con
  put(bigTree(), 0, -1, { cross: true, sway: 0.15, solid: 3.2 });
  [[-3.2, 1.6, C.red, C.gold, 1.2], [3.0, 1.4, C.blue, '#f6ecd6', 1.1], [-1.6, 3.0, C.gold, C.red, 0.9], [1.4, 3.2, C.green, C.gold, 1.0], [4.2, -0.6, '#e88aa8', '#fbf3ea', 0.8], [-4.4, -0.4, C.plum, C.gold, 0.9]]
    .forEach(([dx, dz, a, b, s]) => put(present(a, b, s), dx, dz - 1));
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, x = Math.cos(a) * (PLAZA.r - 0.7), z = Math.sin(a) * (PLAZA.r - 0.7); put(K.lamp(), x, z, { scale: 1.3, solid: 0.4 }); H.lamp(x, 3.8, z, 0.7, 9); }
  put(K.bench(), -5.6, 4.6); put(K.bench(), 5.6, 4.6); put(kid(C.blue, C.red, 0.9), -6.4, 3.2, { life: 'perch' }); put(kid(C.gold, C.green, 0.85), 6.0, -4.8, { life: 'perch' });

  // PHỐ BẮC "phố Ông già Noel": xưởng quà, bưu điện, nhà dân; cuối phố là nhà ông già Noel
  put(candyCane(1.6), -3.2, -10.5); put(candyCane(1.6), 3.2, -10.5);
  house(-8, -17, { w: 7.6, d: 5.2, wallH: 4.6, roofH: 3.4, roof: C.green, wall: '#f3e2c0', seed: 79, yaw: Math.PI / 2 });
  [[-4.0, -14.2, C.green], [-3.6, -19.6, C.red]].forEach(([x, z, c]) => put(elf(c, 1.0), x, z, { life: 'perch' }));
  put(present(C.red, C.gold, 0.9), -4.6, -21.6); put(present(C.blue, '#fbf3ea', 0.7), -3.8, -22.4);
  house(8, -17, { w: 7, d: 5, wallH: 4.4, roofH: 3.2, roof: C.blue, seed: 73, yaw: -Math.PI / 2 });
  put(mailbox(), 4.0, -14.0, { solid: 0.5 }); put(elf(C.blue, 1.0), 4.2, -19.4, { life: 'perch' });
  for (const z of [-36, -45]) for (const sd of [-1, 1]) townHouse(sd * 7.5, z);
  put(K.lamp(), -3.4, -30, { scale: 1.3 }); put(K.lamp(), 3.4, -40, { scale: 1.3 }); H.lamp(-3.4, 3.8, -30, 0.7, 9); H.lamp(3.4, 3.8, -40, 0.7, 9);
  house(0, -165, { w: 10, d: 6.4, wallH: 5.4, roofH: 4.2, roof: C.red, seed: 71, yaw: 0 });
  put(santa(), 3.2, -159.4, { solid: 0.6 }); put(sled(C.red), -4.6, -159.6, { scale: 1.3 }); put(present(C.gold, C.red, 0.7), -6.4, -158.6); mark(0, -162, 8);

  // PHỐ ĐÔNG "phố Chợ": sạp hai bên, tiệm bánh gừng, nhà; cuối phố là hồ trượt băng
  put(stall(C.red, goodsSweets), 14, -5.2, { solid: 2 }); put(stall(C.green, goodsCookies), 21, -5.2, { solid: 2 });
  put(stall(C.blue, goodsToys), 14, 5.4, { solid: 2 }); put(stall('#c0703a', goodsSweets), 21, 5.4, { solid: 2 });
  put(gingerbread(1.2), 17.5, -3.4, { life: 'perch' }); put(kid('#c8363a', '#2f7a4f', 1.0), 18.5, 3.6, { life: 'perch' }); put(kid(C.plum, C.gold, 0.9), 24, -3.2, { life: 'perch' });
  house(36, -7.5, { w: 7, d: 5, wallH: 4.2, roofH: 3.2, roof: '#c0703a', wall: '#f6d9c4', seed: 91, yaw: 0 });
  put(gingerbread(0.9), 33, -3.8); put(candyCane(1.2), 39.5, -3.6);
  townHouse(45, -7.5); townHouse(36, 7.5); townHouse(45, 7.5);
  [[POND.x - 3, POND.z - 0.5, 1.1], [POND.x + 1.5, POND.z + 1.5, 0.9], [POND.x + 3.5, POND.z - 2, 1.0], [POND.x - 0.5, POND.z - 3, 0.7]].forEach(([x, z, s]) => LIFE.floaters.push([put(penguin(s), x, z), 0.6]));
  put(snowman(1.2), POND.x - 9.5, POND.z - 5, { solid: 0.8, life: 'perch' }); put(K.bench(), POND.x - 9, POND.z + 5); mark(POND.x, POND.z, POND.rx + 1);

  // PHỐ TÂY "phố Rừng": chuồng tuần lộc, nhà gỗ; cuối phố là đồi trượt tuyết
  house(-17, -8, { w: 7.6, d: 5, wallH: 3.8, roofH: 3, roof: '#8a5634', wall: '#c08a5a', seed: 83, windows: 1, yaw: 0, chimney: false });
  put(reindeer(1.0), -13.6, -4.0, { life: 'graze' }); put(reindeer(0.8), -20.5, -4.2, { life: 'graze' });
  put(K.hay(), -23.5, -4.6); put(K.fence(), -17, -3.4);
  townHouse(-17, 7.5); townHouse(-36, -7.5); townHouse(-36, 7.5); townHouse(-45, -7.5);
  put(owl(1.1), -40.5, 4.6);
  { const x = -162, z = -2;
    const layers = Array.from({ length: 4 }, (_, k) => ({ pts: P2.roughen(P2.shape.hill(rnd, { w: 14 - k * 1.8, h: 6.4 - k * 1.3, bumps: 2 }), rnd),
      paint: (P) => { P.gradient(P2.shade('#f4f7fb', -k * 0.02), P2.shade(C.drift, 0.06 * k), 0.5); P.felt(0.5); P.marks('dot', { color: '#ffffff', alpha: 0.6, size: 0.02, density: 0.4 }); P.innerShade('#6d84ac', { alpha: 0.32, blurPx: 10 }); }, z: k * 0.7 }));
    popup(null, null, { node: layeredCard(layers, H.cardOpts(x, z, 1, null, RES)), height: 6.4, x, z, yaw: Math.PI / 2 + 0.2, solid: 5 }); mark(x, z, 8);
    put(sled(C.blue), x + 7, z + 4, { scale: 1.2 }); put(kid('#2f7a4f', C.red, 1.0), x + 7.6, z + 3.4, { life: 'perch' });
    put(sled(C.red), x + 6, z - 4.5, { scale: 1.2 }); put(kid(C.gold, C.blue, 0.95), x + 6.6, z - 5, { life: 'perch' }); }

  // PHỐ NAM "cổng làng": nhà hai bên, cổng chào, lính chì gác cổng
  townHouse(-7.5, 16); townHouse(7.5, 16); townHouse(-7.5, 25);
  put(piece(9.6, 7.2, 'gate', (g, ink) => {
    g.fillStyle = ink('#8a5634'); D.rect(g, -4.2, 0, 0.8, 6.0, 0.1); D.rect(g, 3.4, 0, 0.8, 6.0, 0.1);
    g.fillStyle = ink(C.red); D.rect(g, -4.5, 5.0, 9.0, 1.4, 0.3);
    g.fillStyle = ink('#f5f8fb'); D.rect(g, -4.6, 6.2, 9.2, 0.5, 0.25);
    g.fillStyle = ink(C.pine); for (let i = 0; i < 9; i++) D.ell(g, -4 + i, 4.9, 0.55, 0.35);
    g.fillStyle = ink(C.gold, 'print'); D.rect(g, -3.4, 5.5, 6.8, 0.12); for (let i = 0; i < 9; i++) D.ell(g, -4 + i, 4.75, 0.12, 0.12);
  }), 0, 97, { solid: 0 }); mark(0, 97, 5);
  put(piece(1.2, 3.2, 'soldier', (g, ink) => {
    g.fillStyle = ink('#26303e'); D.rect(g, -0.3, 0, 0.25, 1.1, 0.05); D.rect(g, 0.05, 0, 0.25, 1.1, 0.05);
    g.fillStyle = ink(C.red); D.rect(g, -0.42, 1.0, 0.84, 1.0, 0.1); g.fillStyle = ink(C.gold); D.rect(g, -0.42, 1.35, 0.84, 0.1); D.rect(g, -0.05, 1.0, 0.1, 1.0);
    g.fillStyle = ink(C.skin); D.ell(g, 0, 2.25, 0.3, 0.3); g.fillStyle = ink('#26303e'); D.rect(g, -0.32, 2.45, 0.64, 0.7, 0.1);
    g.fillStyle = ink(C.gold); D.ell(g, 0, 2.95, 0.08, 0.08); g.fillStyle = ink('#2a1d1a', 'print'); D.ell(g, -0.1, 2.25, 0.03, 0.04); D.ell(g, 0.1, 2.25, 0.03, 0.04);
  }), 3.4, 94.6, { life: 'perch' });

  // NGÕ NHỎ: chỗ bất ngờ dọc ngõ (mèo trên thùng gỗ, cú, đèn, đống tuyết, thỏ)
  for (const [k, [sx, sz, R]] of RINGS.flatMap((R) => QUADS.map(([a, b]) => [a, b, R])).entries()) {
    const at = (t) => [sx * (R + 2.6) * Math.sin(t), sz * (R + 2.6) * Math.cos(t)];
    { const [x, z] = at(0.55); put(K.barrel(), x, z); put(EX.critter.cat(1.7, { coat: k % 2 ? '#d98a3e' : '#8f8172' }), x + 0.9, z + 0.3, { life: 'perch' }); mark(x, z, 1.8); }
    { const [x, z] = at(1.0); put(K.lamp(), x, z, { scale: 1.2 }); H.lamp(x, 3.4, z, 0.6, 8); mark(x, z, 1); }
    { const [x, z] = at(1.3); put(k % 2 ? rabbit(1.1) : owl(1.0), x, z, { life: k % 2 ? 'shy' : 'perch' }); mark(x, z, 1.2); }
  }

  // nhà và cửa hàng nối nhau dọc phố dài, chừa chỗ ngõ cắt ngang; mỗi phố một kiểu
  rnd = P2.rng(55);
  const THEME = [ { stall: 0.1, wall: C.wall }, { stall: 0.45, wall: '#f6d9c4' }, { stall: 0.05, wall: '#c08a5a' }, { stall: 0.15, wall: C.wall } ];
  ROADS.forEach(([x0, z0, x1, z1], ri) => { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, th = THEME[ri];
    for (let d = 24; d < L - 10; d += 9) {
      const fromC = 9 + d; if (RINGS.some((R) => Math.abs(fromC - R) < 6.5)) continue;
      for (const sd of [-1, 1]) {
        const off = 7.8, x = x0 + ux * d - uz * sd * off, z = z0 + uz * d + ux * sd * off;
        if (!keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + 2)) continue;
        const u = rnd();
        if (u < th.stall) { const sx = x0 + ux * d - uz * sd * (ROAD + 3), sz = z0 + uz * d + ux * sd * (ROAD + 3); put(stall([C.red, C.green, C.blue, '#c0703a'][Math.floor(rnd() * 4)], [goodsSweets, goodsCookies, goodsToys][Math.floor(rnd() * 3)]), sx, sz, { solid: 2 }); mark(sx, sz, 3); }
        else if (u < 0.95) townHouse(x, z, { wall: th.wall, chimney: rnd() < 0.6, w: between(5.6, 7.4), wallH: between(3.6, 4.8) });
      }
    } });
  // nhà nhỏ dọc ngõ (phía ngoài vòng cung), quay mặt vào ngõ
  for (const R of RINGS) for (const [sx, sz] of QUADS) { const n = Math.floor(R * Math.PI / 2 / 11);
    for (let i = 1; i < n; i++) { const t = i / n * Math.PI / 2, x = sx * (R + 6.2) * Math.sin(t), z = sz * (R + 6.2) * Math.cos(t);
      if (rnd() < 0.25 || !keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + 2) || roadDist(x, z) < 9) continue;
      house(x, z, { w: between(4.6, 5.8), d: 4, wallH: between(3.2, 3.8), roofH: 2.6, roof: ROOFS[Math.floor(rnd() * ROOFS.length)], windows: 1, seed: Math.round(x * 3 + z * 5), yaw: Math.atan2(-sx * Math.sin(t), -sz * Math.cos(t)), chimney: rnd() < 0.5 }); } }
  // dọc mọi phố: đèn đường so le hai bên, thỉnh thoảng một người qua đường hay đống quà
  rnd = P2.rng(77);
  for (const [x0, z0, x1, z1] of ROADS) { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
    for (let d = 4, k = 0; d < L - 3; d += 7, k++) { const sd = k % 2 ? 1 : -1, x = x0 + ux * d - uz * sd * (ROAD + 1.2), z = z0 + uz * d + ux * sd * (ROAD + 1.2);
      if (!keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r * 0.6)) continue;
      put(K.lamp(), x, z, { scale: 1.3, solid: 0.4 }); H.lamp(x, 3.8, z, 0.7, 9); mark(x, z, 0.8);
      const x2 = x0 + ux * (d + 3.5) + uz * sd * (ROAD + 1.4), z2 = z0 + uz * (d + 3.5) - ux * sd * (ROAD + 1.4);
      if (k % 3 === 1 && free(x2, z2, -0.5)) { put(rnd() < 0.5 ? kid([C.red, C.blue, C.green, C.plum][k % 4], [C.gold, C.red, '#fbf3ea'][k % 3], 0.9) : present([C.red, C.gold, C.blue][k % 3], C.gold, 0.9), x2, z2, { life: 'perch' }); mark(x2, z2, 1); }
      if (k % 3 === 2 && free(x2, z2, -0.5)) { put(snowman(0.8), x2, z2); mark(x2, z2, 1.2); }
    } }
  // bé: búp bê giấy váy trắng
  const doll = heroDoll(), hero = popup(null, null, { node: doll, height: 3.2, x: HERO_AT[0], z: HERO_AT[1], yaw: CAMYAW, sway: 0.2, scale: 1.6 });
  H.setHero(hero, { stride: doll.userData.stride }); mark(HERO_AT[0], HERO_AT[1], 2.2);

  // lấp đầy: vườn trong các khối nhà (bụi, đá, đụn tuyết, thông lẻ), rừng thông dày ngoài thị trấn
  rnd = P2.rng(202);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const placed = [];
  const fill = (see) => { for (let gz = -186; gz <= 114; gz += (SHOT.step || 3)) for (let gx = -176; gx <= 176; gx += (SHOT.step || 3)) {
    rnd = P2.rng(cellSeed(gx, gz, 19));
    const x = gx + (rnd() - 0.5) * 2.4, z = gz + (rnd() - 0.5) * 2.4;
    if (!see(x, z, 0.12, 4) || !free(x, z, 1.0) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.8)) continue;
    const near = Math.min(roadDist(x, z), alleyDist(x, z) + 3);
    if (near > 13 || (near > 10 && rnd() < 0.5) || rnd() < 0.04) { placed.push([x, z]); put(K.pine(between(7, 11)), x, z, { cross: true, sway: 0.4, solid: 0.8 }); continue; }
    if (rnd() < 0.3) continue;
    placed.push([x, z]);
    const kinds = ['bush', 'rock', 'drift', 'bush', 'drift'];
    clusterLayout(x, z, { n: 2 + Math.floor(rnd() * 3), size: 3.5, seed: Math.round(x * 13 + z * 7) & 1023 }).forEach((c) => {
      if (!free(c.x, c.z, 0.2)) return; const kk = kinds[Math.floor(rnd() * kinds.length)]; put(K[kk](), c.x, c.z, { scale: c.scale, sway: kk === 'bush' ? 0.4 : 0 }); });
  } };
  fill(H.inFrame);
  if (!SHOT.step) { RES = 0.75; fill((x, z, m, y) => H.inReach(x, z, 0.02, y) && !H.inFrame(x, z, m, y)); RES = 1; }
}
buildWorld();

// ---- làng sống: tuyết rơi, khói ống khói, chim bay, thú nhỏ ---------------------------------------------------------
{
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 41, wind: [0.6, 0.2] });
  life.fallers({ count: 140, cut: 'flake', colors: ['#ffffff', '#f2f6fb', '#e6eef8'], size: [0.18, 0.3], fall: [0.5, 0.9], land: 12 });
  life.flock({ size: 4, height: 3.6, colors: [C.red, '#8a5a3a'] });
  life.puffs({ at: LIFE.chimneys, perEmitter: 3, life: 4.5, rise: 0.45, size: [0.22, 0.45], colors: ['#f3f5f8', '#e6ebf1'] });
  for (const [h, roam] of LIFE.floaters) life.critter(h.group, { behaviour: 'float', roam });
  for (const [h, behaviour] of LIFE.creatures) life.critter(h.group, { behaviour, hero: H.hero.group.position, walk: H.walk, roam: 1.0 });
  life.setNight({ night: 1, dusk: 0.5 }[flags.MOOD] ?? 0);
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}
H.start();
