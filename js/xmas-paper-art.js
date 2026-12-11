/* Thư viện món giấy cho làng Noel giấy: nhân vật, đồ Noel, cây cảnh, nhà gấp hộp, cổng làng, đồ để tìm.
   Phần lớn chép từ bản thử docs/superpowers/mockups/noel-spike-scene.js, vẽ bằng kit papercraft
   (https://github.com/xikhar/papercraft, MIT, Copyright (c) 2026 Shikhar; js/vendor/papercraft/LICENSE).
   Hình mẫu thông, bụi, đá, gỗ, hàng rào, ghế, thùng, nhà hộp dùng các hàm trong examples/countryside.js và
   examples/built-ground.js của kit (cùng giấy phép MIT), nạp qua pcLoad() thành K.EX và K.BG.

   xmasArt(kit, paper) → A (kit = w.K từ pcLoad, paper = w.paper). Mỗi món trả [pts, paint] (hoặc [pts, paint, {holes}]) để đưa vào w.card(...),
   riêng A.house(opts) trả THREE.Object3D (nhà hộp gấp) để đưa thẳng vào w.put. Toạ độ: đơn vị thế giới, y hướng lên, gốc ở chân.
   Cần canvas (trình duyệt); trong node chỉ dùng được danh sách tên món. */

/* hệ số phóng của từng món so với hình vẽ gốc (như GROW của bản thử) */
const XMAS_ART_GROW = { santa: 1.5, elf: 1.55, kid: 1.55, penguin: 1.5, reindeer: 1.4, snowman: 1.4, gingerbread: 1.5, rabbit: 1.4, owl: 1.4,
  mailbox: 1.3, present: 1.3, 'candy cane': 1.3, sled: 1.3, stall: 1.25, letters: 1.3, nutcracker: 1.5, sock: 1.3, wreath: 1.3, cookie: 1.3, flake: 1.3, candy: 1.3 };
/* chiều cao (đơn vị thế giới) của nhân vật và đồ để tìm: chiều cao hình vẽ × hệ số */
const XMAS_ART_SIZE = {
  santa: 3.6 * 1.5, snowman: 3.4 * 1.4, reindeer: 3.0 * 1.4, nutcracker: 3.6 * 1.5,
  elf: 2.5 * 1.55, kid: 2.6 * 1.55, penguin: 1.8 * 1.5, gingerbread: 1.7 * 1.5,
  present: 1.2 * 1.3, sock: 1.3 * 1.3, candy: 1.6 * 1.3, cookie: 1.2 * 1.3, flake: 1.2 * 1.3, wreath: 1.3 * 1.3
};

function xmasArt(kit, paper) {
  const { P2, EX, BG } = kit, D = P2.draw2;
  const C = {
    snow: '#e4eaf1', snowB: '#d3dce8', snowC: '#eef2f6', drift: '#c6d2e2', cobble: '#d8cfc2', cobbleD: '#b9ab98',
    ice: '#b8d4e6', iceD: '#94b9d2', pine: '#3f6f52', pineB: '#2f5d48', trunk: '#6b4128',
    red: '#c8363a', redD: '#9c2630', green: '#2f7a4f', gold: '#e8b443', cream: '#f6ecd6', ink: '#2c1a14',
    wall: '#efdcbc', wood: '#9a5e36', woodD: '#6e3f24', window: '#ffc95a', blue: '#4a74a8', plum: '#7a4a7e',
    skin: '#f3d6b8', stone: '#a9adb8'
  };
  const rnd = P2.rng(11);
  const between = (a, b) => a + rnd() * (b - a);
  const GROW = XMAS_ART_GROW;

  /* ---- chép từ bản thử ---- */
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
  const snowRoof = (roof) => (P) => {
    EX.paintRoof({ roof, ink: C.ink })(P);
    const { box } = P;
    P.layer((gg) => { gg.beginPath(); gg.moveTo(box.x0 - 2, box.y1 + 2); gg.lineTo(box.x0 - 2, box.y0 + box.h * 0.62);
      const n = 9; for (let i = 0; i < n; i++) { const xa = box.x0 + box.w * i / n, xb = box.x0 + box.w * (i + 1) / n; gg.quadraticCurveTo((xa + xb) / 2, box.y0 + box.h * (0.52 + (i % 2) * 0.05), xb, box.y0 + box.h * 0.62); }
      gg.lineTo(box.x1 + 2, box.y1 + 2); gg.closePath(); gg.fill(); }, '#f5f8fb', { lip: 1, shadow: 1, depth: 1 });
  };

  /* ---- món mới ---- */
  // lính chì: ủng đen, quần trắng, áo đỏ cúc vàng, mặt có râu trắng, mũ cao đen viền vàng, chùm lông đỏ
  const nutcracker = (s = 1) => piece(2.0 * s, 3.6 * s, 'nutcracker', (g, ink) => {
    g.fillStyle = ink('#1f1a1c'); D.rect(g, -0.42 * s, 0, 0.36 * s, 0.5 * s, 0.06 * s); D.rect(g, 0.06 * s, 0, 0.36 * s, 0.5 * s, 0.06 * s);
    g.fillStyle = ink('#f6f3ee'); D.rect(g, -0.38 * s, 0.45 * s, 0.32 * s, 0.75 * s); D.rect(g, 0.06 * s, 0.45 * s, 0.32 * s, 0.75 * s);
    g.fillStyle = ink(C.red); D.rect(g, -0.5 * s, 1.1 * s, 1.0 * s, 1.0 * s, 0.08 * s); D.rect(g, -0.75 * s, 1.2 * s, 0.24 * s, 0.85 * s, 0.1 * s); D.rect(g, 0.51 * s, 1.2 * s, 0.24 * s, 0.85 * s, 0.1 * s);
    g.fillStyle = ink('#1f1a1c'); D.rect(g, -0.52 * s, 1.1 * s, 1.04 * s, 0.14 * s);
    g.fillStyle = ink(C.gold); D.rect(g, -0.55 * s, 2.0 * s, 0.3 * s, 0.12 * s, 0.04 * s); D.rect(g, 0.25 * s, 2.0 * s, 0.3 * s, 0.12 * s, 0.04 * s);
    g.fillStyle = ink(C.skin); D.ell(g, -0.64 * s, 1.18 * s, 0.13 * s, 0.13 * s); D.ell(g, 0.64 * s, 1.18 * s, 0.13 * s, 0.13 * s); D.rect(g, -0.34 * s, 2.08 * s, 0.68 * s, 0.6 * s, 0.14 * s);
    g.fillStyle = ink('#f6f3ee'); D.rect(g, -0.34 * s, 2.06 * s, 0.68 * s, 0.24 * s, 0.1 * s);
    g.fillStyle = ink('#1f1a1c'); D.rect(g, -0.4 * s, 2.62 * s, 0.8 * s, 0.85 * s, 0.12 * s);
    g.fillStyle = ink(C.gold); D.rect(g, -0.42 * s, 2.62 * s, 0.84 * s, 0.14 * s, 0.04 * s);
    g.fillStyle = ink(C.red); D.ell(g, 0.0, 3.5 * s, 0.14 * s, 0.14 * s);
    g.fillStyle = ink(C.gold, 'print'); for (const y of [1.35, 1.6, 1.85]) D.ell(g, 0, y * s, 0.05 * s, 0.05 * s); D.rect(g, -0.08 * s, 2.95 * s, 0.16 * s, 0.16 * s, 0.03 * s);
    g.fillStyle = ink('#2a1d1a', 'print'); D.ell(g, -0.12 * s, 2.45 * s, 0.04 * s, 0.05 * s); D.ell(g, 0.12 * s, 2.45 * s, 0.04 * s, 0.05 * s); D.rect(g, -0.16 * s, 2.3 * s, 0.32 * s, 0.04 * s);
    g.fillStyle = ink('#e88a7a', 'print'); D.ell(g, -0.22 * s, 2.36 * s, 0.06 * s, 0.04 * s); D.ell(g, 0.22 * s, 2.36 * s, 0.06 * s, 0.04 * s);
  });
  // cổng làng: hai cột kẹo gậy, xà cong phủ tuyết, vòng hoa giữa; lối đi khoét bằng holes để bé đi qua được
  const gate = () => {
    const W = 9.6, H = 6.4, post = 0.8, beam = 4.6;
    const draw = (g, ink) => {
      g.fillStyle = ink('#fbf3ea'); D.rect(g, -W / 2 + 0.2, 0, post, beam + 0.6, 0.1); D.rect(g, W / 2 - 0.2 - post, 0, post, beam + 0.6, 0.1);
      g.fillStyle = ink(C.red, 'print'); for (const x0 of [-W / 2 + 0.2, W / 2 - 0.2 - post]) for (let i = 0; i < 9; i++) { g.save(); g.translate(x0 + post / 2, 0.3 + i * 0.52); g.rotate(0.5); g.fillRect(-post / 2, -0.08, post, 0.16); g.restore(); }
      g.fillStyle = ink(C.woodD); g.beginPath(); g.moveTo(-W / 2, beam); g.quadraticCurveTo(0, beam + 1.4, W / 2, beam); g.lineTo(W / 2, beam + 0.8); g.quadraticCurveTo(0, beam + 2.2, -W / 2, beam + 0.8); g.closePath(); g.fill();
      g.fillStyle = ink('#f5f8fb'); g.beginPath(); g.moveTo(-W / 2 - 0.1, beam + 0.7); g.quadraticCurveTo(0, beam + 2.1, W / 2 + 0.1, beam + 0.7); g.lineTo(W / 2 + 0.1, beam + 1.0); g.quadraticCurveTo(0, beam + 2.5, -W / 2 - 0.1, beam + 1.0); g.closePath(); g.fill();
      g.fillStyle = ink(C.green); D.ell(g, 0, beam + 1.2, 0.95, 0.95);
      g.fillStyle = ink(C.gold, 'print'); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; D.ell(g, Math.cos(a) * 0.7, beam + 1.2 + Math.sin(a) * 0.7, 0.1, 0.1); }
      g.fillStyle = ink(C.red); D.poly(g, [[-0.3, beam + 0.35], [0.3, beam + 0.35], [0, beam + 0.6]]);
    };
    const [pts, paint] = P2.drawnPiece(draw, { w: W + 0.4, h: H, name: 'gate' });
    const x0 = -W / 2 + 0.2 + post + 0.02, x1 = W / 2 - 0.2 - post - 0.02;
    const opening = [[x0, 0.01], [x1, 0.01], [x1, beam - 0.05], [x0, beam - 0.05]];
    return [pts, paint, { holes: [opening] }];
  };

  /* ---- đồ để tìm (id theo XMAS_ITEMS) ---- */
  const sock = (s = 1) => piece(1.2 * s, 1.3 * s, 'sock', (g, ink) => {
    g.fillStyle = ink(C.red); D.rect(g, -0.25 * s, 0.35 * s, 0.5 * s, 0.75 * s, 0.08 * s); D.ell(g, 0.05 * s, 0.3 * s, 0.45 * s, 0.28 * s);
    g.fillStyle = ink('#f6f3ee'); D.rect(g, -0.32 * s, 0.95 * s, 0.64 * s, 0.3 * s, 0.1 * s); D.ell(g, 0.38 * s, 0.3 * s, 0.16 * s, 0.2 * s);
    g.fillStyle = ink(C.green, 'print'); for (let i = 0; i < 3; i++) D.rect(g, -0.25 * s, (0.5 + i * 0.15) * s, 0.5 * s, 0.05 * s);
  });
  const candyItem = (s = 1) => piece(1.0 * s, 1.6 * s, 'candy', (g, ink) => {
    g.fillStyle = ink('#fbf3ea'); D.rect(g, -0.1 * s, 0, 0.2 * s, 1.2 * s, 0.08 * s);
    g.beginPath(); g.arc(0.2 * s, 1.2 * s, 0.3 * s, Math.PI, 0, true); g.arc(0.2 * s, 1.2 * s, 0.12 * s, 0, Math.PI, false); g.closePath(); g.fill();
    g.fillStyle = ink(C.red, 'print'); for (let i = 0; i < 4; i++) { g.save(); g.translate(0, (0.15 + i * 0.28) * s); g.rotate(0.6); g.fillRect(-0.14 * s, -0.05 * s, 0.28 * s, 0.1 * s); g.restore(); }
  });
  const cookie = (s = 1) => piece(1.2 * s, 1.2 * s, 'cookie', (g, ink) => {
    g.fillStyle = ink('#b86a34'); D.ell(g, 0, 0.92 * s, 0.24 * s, 0.22 * s); D.rect(g, -0.24 * s, 0.3 * s, 0.48 * s, 0.52 * s, 0.15 * s);
    D.ell(g, -0.36 * s, 0.66 * s, 0.18 * s, 0.08 * s, 0.4); D.ell(g, 0.36 * s, 0.66 * s, 0.18 * s, 0.08 * s, -0.4); D.ell(g, -0.15 * s, 0.17 * s, 0.1 * s, 0.18 * s, -0.2); D.ell(g, 0.15 * s, 0.17 * s, 0.1 * s, 0.18 * s, 0.2);
    g.fillStyle = ink('#fbf3ea', 'print'); D.ell(g, -0.08 * s, 0.95 * s, 0.03 * s, 0.03 * s); D.ell(g, 0.08 * s, 0.95 * s, 0.03 * s, 0.03 * s); for (const y of [0.62, 0.47]) D.ell(g, 0, y * s, 0.04 * s, 0.04 * s);
  });
  const flake = (s = 1) => piece(1.2 * s, 1.2 * s, 'flake', (g, ink) => {
    g.fillStyle = ink('#eaf3fb');
    for (let i = 0; i < 6; i++) { g.save(); g.translate(0, 0.6 * s); g.rotate(i * Math.PI / 3); D.rect(g, -0.05 * s, 0, 0.1 * s, 0.55 * s, 0.04 * s);
      D.rect(g, -0.2 * s, 0.32 * s, 0.4 * s, 0.07 * s, 0.03 * s); g.restore(); }
    D.ell(g, 0, 0.6 * s, 0.16 * s, 0.16 * s);
    g.fillStyle = ink(C.iceD, 'print'); D.ell(g, 0, 0.6 * s, 0.06 * s, 0.06 * s);
  });
  const wreath = (s = 1) => piece(1.3 * s, 1.3 * s, 'wreath', (g, ink) => {
    g.fillStyle = ink(C.pine); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; D.ell(g, Math.cos(a) * 0.42 * s, 0.65 * s + Math.sin(a) * 0.42 * s, 0.2 * s, 0.17 * s, a); }
    g.fillStyle = ink(C.red); D.poly(g, [[-0.3 * s, 0.12 * s], [0, 0.28 * s], [0.3 * s, 0.12 * s], [0.3 * s, 0.38 * s], [0, 0.3 * s], [-0.3 * s, 0.38 * s]]);
    g.fillStyle = ink(C.red, 'print'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; D.ell(g, Math.cos(a) * 0.42 * s, 0.65 * s + Math.sin(a) * 0.42 * s, 0.06 * s, 0.06 * s); }
  });
  const ITEMS = { present: () => present(C.red, C.gold, 0.8), sock, candy: candyItem, cookie, flake, wreath };

  /* nhà hộp gấp đủ 4 mặt: mặt trước cửa + cửa sổ, đầu hồi cửa sổ nhỏ (boxHouse của kit), thêm tường sau có cửa sổ
     (boxFold không có tường sau; ở đây camera xoay theo phố nên nhìn thấy cả sau nhà). Gốc ở tâm nền nhà. */
  function house({ w = 6.4, d = 4.6, wallH = 4, roofH = 3, roof = C.red, wall = C.wall, windows = 2, chimney = true, seed = 1, print = {} } = {}) {
    const THREE = kit.THREE;
    const colors = { wall, roof, window: C.window, door: C.redD, ink: C.ink };
    const node = BG.boxHouse({ w, d, wallH, roofH, windows, chimney, colors, paints: { roof: snowRoof(roof) }, paper, seed, print });
    const back = kit.P3.makeCard(P2.shape.rect(w, wallH), { paper, seed: seed + 21, thickness: 0.08, edgeWidth: 0.06, back: 'kraft', folds: ['bottom'],
      pxPerUnit: print.pxPerUnit ?? 64, effects: print.effects ?? 1, paint: EX.paintWall(colors, { windows, wallH }) });
    back.rotation.y = Math.PI;                                  // mặt in quay ra sau
    const backPv = new THREE.Group(); backPv.position.set(0, 0, -d); backPv.add(back); node.add(backPv);
    const follow = node.userData.follow;
    node.userData.follow = (p) => {                             // tường sau dựng cùng nhịp với hai đầu hồi
      follow(p);
      const t = Math.min(1, Math.max(0, (p - 0.1) / 0.5)), k = t * t * (3 - 2 * t);
      backPv.rotation.x = (Math.PI / 2) * (1 - k);
    };
    node.userData.follow(1);
    const root = new THREE.Group(); node.position.z = d / 2; root.add(node);   // tâm nền nhà ở gốc
    root.userData.chimneyTop = node.userData.chimneyTop;
    root.userData.follow = (p) => node.userData.follow(p);
    return root;
  }

  const A = {
    C, GROW,
    santa, elf, penguin, snowman, reindeer, kid, gingerbread, rabbit, owl, nutcracker,
    present, candyCane, mailbox, sled, bigTree, gate,
    stall: (awn = C.red, goods = 'sweets', s = 1) => stall(awn, { sweets: goodsSweets, cookies: goodsCookies, toys: goodsToys }[goods] || goods, s),
    pine: K.pine, bush: K.bush, rock: K.rock, drift: K.drift, lamp: K.lamp, fence: K.fence, hay: K.hay, bench: K.bench, barrel: K.barrel,
    house,
    itemIds: Object.keys(ITEMS),
    item: (id) => (ITEMS[id] || ITEMS.present)(),
    /* nhân vật chính theo id của XMAS_NPCS */
    npc: (id) => ({ santa, snowman, reindeer, nutcracker }[id] || santa)()
  };
  return A;
}
