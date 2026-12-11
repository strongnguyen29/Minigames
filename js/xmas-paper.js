/* Làng Noel giấy: cấu hình UI cho js/village-ui.js, dựng bằng lõi giấy pcCreate (js/paper3d.js) trên bản đồ phố
   js/xmas-town.js. Logic (việc, sao, đồ để tìm) dùng chung XMAS_V với làng cũ, nên tiến độ không đổi khi đổi làng.
   Mở bằng ?paper=1 (xmasPaperOn trong js/xmas-ui.js). Hình nhân vật, nhà, đồ Noel ở js/xmas-paper-art.js (xmasArt). */
const XMAS_PAPER_C = {
  snow: '#e4eaf1', snowB: '#d3dce8', snowC: '#eef2f6', drift: '#c6d2e2', cobble: '#d8cfc2', cobbleD: '#b9ab98',
  ice: '#b8d4e6', iceD: '#94b9d2', pine: '#3f6f52', pineB: '#2f5d48', red: '#c8363a', gold: '#e8b443'
};
/* màu tạm cho nhân vật khi chưa có hình giấy */
const XMAS_PAPER_TINT = { santa: '#c8363a', snowman: '#f4f7fb', reindeer: '#9a5e36', nutcracker: '#4a74a8' };

/* tấm giấy tạm: hình viên kẹo tròn đầu, in một màu (dùng khi chưa có xmasArt) */
function xmasPaperBlob(w, color, h) {
  const r = h * .32, outline = [];   // nửa tròn trên (phải sang trái) rồi xuống hai chân
  for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; outline.push([Math.cos(a) * r, h - r + Math.sin(a) * r]); }
  outline.push([-r, 0], [r, 0]);
  return w.card(outline, P => { P.fill(color); P.innerShade('#506080', { alpha: .25, blurPx: 6 }) });
}

/* in nền cho một khu: tuyết loang, phố lát đá, ngõ tuyết giẫm, quảng trường tròn, hồ băng */
function xmasPaperGround(w, zone) {
  const C = XMAS_PAPER_C, T = XMAS_TOWN_DEF, ROAD = XMAS_ROAD, LANE = XMAS_LANE;
  const hit = (pts, pad) => pts.some(([x, z]) => x > zone.x0 - pad && x < zone.x1 + pad && z > zone.z0 - pad && z < zone.z1 + pad);
  w.ground(zone, ({ g, ppu, X, Z, rnd, washes, torn, bandOf, water, drifts, P2 }) => {
    washes([C.snowB, C.snowB, C.snowC, C.drift, '#dde3ee']);
    for (const l of T.lanes) if (hit(l.pts, 4)) {
      torn(bandOf(l.pts, LANE + .15), '#dbe2ec', 'rgba(255,255,255,0.85)');
      g.fillStyle = P2.rgba('#9fb0c8', .45);
      for (const [x, z] of l.pts) { g.beginPath(); g.ellipse(X(x + (rnd() - .5) * .8), Z(z + (rnd() - .5) * .8), .1 * ppu, .17 * ppu, rnd() * 3, 0, 7); g.fill(); }
    }
    for (const r of T.roads) {
      /* chỉ phần phố nằm trong khu (thêm lề) để canvas không vẽ thừa */
      const L = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), n = Math.ceil(L / .5);
      const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([r.x0 + (r.x1 - r.x0) * t + Math.sin(i * .31) * .15, r.z0 + (r.z1 - r.z0) * t + Math.cos(i * .27) * .15]); }
      const mine = pts.filter(([x, z]) => x > zone.x0 - 3 && x < zone.x1 + 3 && z > zone.z0 - 3 && z < zone.z1 + 3);
      if (mine.length < 2) continue;
      torn(bandOf(mine, ROAD + .25), C.cobbleD, 'rgba(255,255,255,0.8)'); torn(bandOf(mine, ROAD), C.cobble);
      for (let i = 0; i < mine.length * 9; i++) {
        const p = mine[Math.floor(rnd() * mine.length)], ox = (rnd() - .5) * ROAD * 1.7, oz = (rnd() - .5) * ROAD * 1.7;
        g.fillStyle = P2.rgba(rnd() < .55 ? C.cobbleD : '#ebe4d8', .6);
        g.beginPath(); g.ellipse(X(p[0] + ox), Z(p[1] + oz), (.35 + rnd() * .2) * ppu, (.26 + rnd() * .1) * ppu, rnd() * 3, 0, 7); g.fill();
      }
    }
    const P = T.plaza;
    if (P.x + P.r > zone.x0 && P.x - P.r < zone.x1 && P.z + P.r > zone.z0 && P.z - P.r < zone.z1) {
      const disc = k => Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2; return [P.x + Math.cos(a) * P.r * k, P.z + Math.sin(a) * P.r * k] });
      torn(disc(1.04), C.cobbleD); torn(disc(1), C.cobble);
      for (let ring = 1; ring < 7; ring++) {
        const rr = ring / 7 * P.r, m = Math.round(ring * 9);
        for (let i = 0; i < m; i++) { const a = (i + (ring % 2) * .5) / m * Math.PI * 2; g.fillStyle = P2.rgba(rnd() < .5 ? C.cobbleD : '#e6ded2', .6); g.beginPath(); g.ellipse(X(P.x + Math.cos(a) * rr), Z(P.z + Math.sin(a) * rr), .5 * ppu, .36 * ppu, a, 0, 7); g.fill(); }
      }
    }
    const O = XMAS_POND;
    if (O.x + O.rx > zone.x0 && O.x - O.rx < zone.x1 && O.z + O.rz > zone.z0 && O.z - O.rz < zone.z1) {
      const pond = Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, k = 1 + Math.sin(a * 3) * .06; return [O.x + Math.cos(a) * O.rx * k, O.z + Math.sin(a) * O.rz * k] });
      water(pond, { colors: [C.ice, C.iceD], rim: '#f4f7fa', markColor: 'rgba(250,252,255,0.85)' });
    }
    drifts((x, y) => { g.fillStyle = rnd() < .6 ? P2.rgba('#ffffff', .8) : P2.rgba(C.drift, .7); g.beginPath(); g.ellipse(x, y, 2 + rnd() * 3, 1 + rnd() * 1.5, rnd() * 3, 0, 7); g.fill(); });
  });
}

/* thư viện hình của thế giới này (tạo một lần cho mỗi lần dựng làng) */
function xmasPaperArt(w) {
  if (!w.art && typeof xmasArt === 'function') w.art = xmasArt(w.K, w.paper);
  return w.art || null;
}

/* thông tạm (khi thiếu xmasArt): viền nhiều tầng in một màu */
function xmasPaperPine(w, h, leaf) {
  const { P2 } = w.K, r = P2.rng(Math.round(h * 100));
  const pts = [];
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {   // viền thông nhiều tầng: từ đỉnh xuống, tầng dưới rộng hơn
    const y0 = h * (1 - i / tiers), y1 = h * (1 - (i + 1) / tiers) + h * .08, hw = h * .58 / 2 * (i + 1) / tiers;
    pts.push([hw * .35, y0 - h * .02], [hw, y1]);
  }
  pts.push([h * .06, h * .1], [h * .06, 0], [-h * .06, 0], [-h * .06, h * .1]);
  for (let i = tiers - 1; i >= 0; i--) {
    const y0 = h * (1 - i / tiers), y1 = h * (1 - (i + 1) / tiers) + h * .08, hw = h * .58 / 2 * (i + 1) / tiers;
    pts.push([-hw, y1], [-hw * .35, y0 - h * .02]);
  }
  pts.unshift([0, h]);
  return w.card(P2.roughen(pts, r), P => {
    P.gradient(leaf, P2.shade(leaf, -.2), .6);
    P.marks('hatch', { color: '#1f3b2e', alpha: .3, size: .04, angle: .6 });
    P.innerShade('#1b2f26', { alpha: .3, blurPx: 6 });
  });
}

const XMAS_PAPER_ROOFS = ['#c8363a', '#4a74a8', '#2f7a4f', '#8a5634', '#7a4a7e', '#c0703a'];
const XMAS_PAPER_GOODS = ['sweets', 'cookies', 'toys'];
/* mốc dựng riêng (nhà to, màu riêng) — các mốc còn lại của phố Đông, Tây, Nam làm ở đợt sau */
const XMAS_PAPER_MARKS = {
  workshop: { wallH: 4.6, roofH: 3.4, roof: '#2f7a4f', wall: '#f3e2c0' },
  post: { wallH: 4.4, roofH: 3.2, roof: '#4a74a8' },
  'santa-house': { wallH: 5.4, roofH: 4.2, roof: '#c8363a', chimney: true },
  stable: { wallH: 3.6, roofH: 2.6, roof: '#8a5634', wall: '#c99a6a', windows: 1, chimney: false },
  bakery: { wallH: 4.2, roofH: 3, roof: '#c0703a', wall: '#f6e2c4' }
};

/* nhà hộp gấp trên lô: mặt trước quay ra phố (lot.yaw), làm mờ khi che bé */
function xmasPaperHouse(w, A, lot, o = {}) {
  const Q = w.Q, print = { pxPerUnit: Q.print >= 1 ? 40 : 26, effects: Q.print >= 1 ? 1 : 0 };
  const node = A.house(Object.assign({ w: lot.w, d: lot.d, wallH: lot.wallH || 4, roofH: 3, roof: XMAS_PAPER_ROOFS[lot.roof || 0],
    windows: 2, chimney: !!lot.chimney, seed: lot.seed, print }, o));
  const h = w.put(node, { x: lot.x, z: lot.z, yaw: lot.yaw, occlude: true, height: (o.wallH || lot.wallH || 4) + (o.roofH || 3) });
  if (h && node.userData.chimneyTop) w.chimney(node.userData.chimneyTop);
  return h;
}
/* một tấm giấy đứng (quay về camera), dùng lại bản in nếu có key */
function xmasPaperPut(w, key, make, x, z, o = {}) {
  const obj = key ? w.stamp(key, make) : make();
  return w.put(obj, Object.assign({ x, z }, o));
}

/* đồ trang trí của mốc ở quảng trường và phố Bắc (theo bản thử) */
function xmasPaperMarkExtras(w, A, zone) {
  const C = A.C, card = (fn, ...a) => () => w.card(...fn(...a));
  if (zone.id === 'plaza') {
    xmasPaperPut(w, null, card(A.bigTree), 0, -.4, { sway: .15 });
    [[-1.6, 1.2, C.red, C.gold, 1.1], [1.5, 1.3, C.blue, '#f6ecd6', 1], [-.4, 2.1, C.gold, C.red, .85], [2.1, -.3, '#e88aa8', '#fbf3ea', .8], [-2.1, -.2, C.plum, C.gold, .9]]
      .forEach(([x, z, a, b, k], i) => xmasPaperPut(w, 'gift' + i, card(A.present, a, b, k), x, z));
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) / 8 * Math.PI * 2, x = Math.cos(a) * 8.3, z = Math.sin(a) * 8.3;
      xmasPaperPut(w, 'lamp', card(A.lamp), x, z, { scale: 1.3 }); w.lamp(x, 3.8, z, .7);
    }
    xmasPaperPut(w, 'bench', card(A.bench), -7, 6.4); xmasPaperPut(w, 'bench', card(A.bench), 7, 6.4);
    xmasPaperPut(w, 'kidA', card(A.kid, C.blue, C.red, .9), -7.6, 6.9); xmasPaperPut(w, 'kidB', card(A.kid, C.gold, C.green, .85), 7.4, -6.9);
    /* đầu phố Bắc: hai cây kẹo gậy làm cổng */
    xmasPaperPut(w, 'cane', card(A.candyCane, 1.6), -3.4, -10.5); xmasPaperPut(w, 'cane', card(A.candyCane, 1.6), 3.4, -10.5);
    /* xưởng quà: chú lùn khiêng quà; bưu điện: hòm thư */
    xmasPaperPut(w, 'elfG', card(A.elf, C.green, 1), -4.2, -14); xmasPaperPut(w, 'elfR', card(A.elf, C.red, 1), -3.8, -20);
    xmasPaperPut(w, 'giftW0', card(A.present, C.red, C.gold, .9), -4.8, -21.8); xmasPaperPut(w, 'giftW1', card(A.present, C.blue, '#fbf3ea', .7), -3.9, -22.6);
    xmasPaperPut(w, 'mailbox', card(A.mailbox), 4.2, -13.8); xmasPaperPut(w, 'elfB', card(A.elf, C.blue, 1), 4.3, -19.6);
    xmasPaperPut(w, 'hay', card(A.hay), -22.5, -4); xmasPaperPut(w, 'penguin', card(A.penguin, 1), 18, 9.5);
  }
  if (zone.id === 'n4') {   // cuối phố Bắc: nhà ông già Noel, xe trượt chở quà
    xmasPaperPut(w, 'sled', card(A.sled, C.red), -4.6, -159.6, { scale: 1.3 });
    xmasPaperPut(w, 'giftS0', card(A.present, C.gold, C.red, .7), -6.4, -158.6); xmasPaperPut(w, 'giftS1', card(A.present, C.green, C.gold, .8), -2.8, -158.2);
    xmasPaperPut(w, 'elfS', card(A.elf, C.green, 1), 5.6, -160.4);
  }
  if (zone.id === 'n2') { xmasPaperPut(w, 'kidC', card(A.kid, C.red, C.blue, .85), 4.6, -86); xmasPaperPut(w, 'ginger', card(A.gingerbread, 1), -4.4, -99) }
  if (zone.id === 'n3') { xmasPaperPut(w, 'penguin', card(A.penguin, 1), -4.6, -126); xmasPaperPut(w, 'kidA', card(A.kid, C.blue, C.red, .9), 4.4, -134) }
}

/* đèn đường so le hai bên phố mỗi 7 đơn vị (phần phố trong khu) */
function xmasPaperLamps(w, A, zone) {
  for (const r of XMAS_TOWN_DEF.roads) {
    const L = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), ux = (r.x1 - r.x0) / L, uz = (r.z1 - r.z0) / L;
    for (let d = 7, k = 0; d < L - 4; d += 7, k++) {
      const side = k % 2 ? 1 : -1, x = r.x0 + ux * d - uz * side * 3.6, z = r.z0 + uz * d + ux * side * 3.6;
      if (xmasZoneOf(x, z) !== zone.id) continue;
      if (XMAS_LOTS.some(l => Math.hypot(l.x - x, l.z - z) < Math.max(l.w, l.d) / 2 + .8)) continue;
      xmasPaperPut(w, 'lamp', () => w.card(...A.lamp()), x, z, { scale: 1.3 }); w.lamp(x, 3.8, z, .7);
    }
  }
}

/* cây, bụi, đá, đụn tuyết ở chỗ không đi được: thông xa phố (rừng dày hơn), bụi và đá sát mép phố */
async function xmasPaperNature(w, A, zone) {
  const T = XMAS_TOWN, C = XMAS_PAPER_C, r = w.K.P2.rng(zone.x0 * 31 + zone.z0 * 17 + 7);
  const clearOfLots = (x, z, m) => !XMAS_LOTS.some(l => Math.hypot(l.x - x, l.z - z) < Math.max(l.w, l.d) / 2 + m);
  const near = (x, z, k) => [[k, 0], [-k, 0], [0, k], [0, -k]].some(([dx, dz]) => T.walkable(x + dx, z + dz));
  const step = zone.forest ? 5.5 : 7.5, n = Math.round((zone.x1 - zone.x0) * (zone.z1 - zone.z0) / (step * step));
  for (let i = 0; i < n; i++) {
    const x = zone.x0 + r() * (zone.x1 - zone.x0), z = zone.z0 + r() * (zone.z1 - zone.z0);
    if (xmasZoneOf(x, z) !== zone.id || T.walkable(x, z) || !clearOfLots(x, z, 2)) continue;
    const v = Math.floor(r() * 6);
    if (near(x, z, 3)) {   // sát phố: bụi, đá, đụn tuyết thấp, không che bé
      if (!A || r() < .45) continue;
      const kind = ['bush', 'rock', 'drift'][v % 3];
      xmasPaperPut(w, kind + (v >> 1), () => w.card(...A[kind]()), x, z, { scale: .9 + r() * .3 });
    } else {
      const h = 7.5 + (v % 3) * 1.1;
      const tree = w.stamp('pine' + v, () => (A ? w.card(...A.pine(h)) : xmasPaperPine(w, h, v % 2 ? C.pine : C.pineB)));
      w.put(tree, { x, z, scale: .85 + r() * .3 });
    }
    if (i % 6 === 5) await w.yield();
  }
}

/* dựng một khu: nền, nhà và sạp trên lô, mốc, đèn đường, cây cảnh */
async function xmasPaperZone(w, zone) {
  xmasPaperGround(w, zone);
  await w.yield();
  const A = xmasPaperArt(w);
  if (A) {
    for (const lot of XMAS_LOTS) {
      if (lot.zone !== zone.id) continue;
      const mark = XMAS_PAPER_MARKS[lot.id];
      if (lot.kind === 'house' || mark) xmasPaperHouse(w, A, lot, mark || {});
      else if (lot.kind === 'stall') {
        const awn = [A.C.red, A.C.green, A.C.blue][lot.seed % 3], goods = XMAS_PAPER_GOODS[lot.goods != null ? lot.goods : lot.seed % 3];
        xmasPaperPut(w, 'stall-' + awn + goods, () => w.card(...A.stall(awn, goods)), lot.x, lot.z);
      }
      await w.yield();
    }
    xmasPaperMarkExtras(w, A, zone);
    xmasPaperLamps(w, A, zone);
  }
  await xmasPaperNature(w, A, zone);
}

const XMAS_PAPER_UI = Object.assign({}, XMAS_UI, {
  create: (cv, world) => pcCreate(cv, Object.assign({}, world, {
    town: XMAS_TOWN, zones: XMAS_ZONES, quality: pcQuality(pcProbe()), start: XMAS_PAPER_MAP.start, buildZone: xmasPaperZone
  })),
  world: { sky: '#e6ebf2', stock: '#eef1f6', ground: XMAS_PAPER_C.snow, bound: XMAS_PAPER_BOUND,
    light: { key: '#fbf0e0', fill: '#a4bbe0', leak: '#6c84b0' } },
  map: XMAS_PAPER_MAP,
  spots: XMAS_PAPER_MAP.spots,
  spawnAt: 'start', talkAt: 'meet', talkNear: 6,
  around: null,
  buildMs: PC_BUILD_MS,
  async build() {},   // cảnh dựng theo khu trong xmasPaperZone
  async npcObj(w, p) {
    if (!w.card) return null;
    const A = xmasPaperArt(w);
    if (A) return w.card(...A.npc(p.id));
    return xmasPaperBlob(w, XMAS_PAPER_TINT[p.id] || '#c8363a', 5);
  },
  async itemObj(w, item) {
    if (!w.card) return null;
    const A = xmasPaperArt(w);
    if (A) return w.card(...A.item(item.id));
    return xmasPaperBlob(w, XMAS_PAPER_C.gold, 1.6);
  },
  fallback: XMAS_UI
});
