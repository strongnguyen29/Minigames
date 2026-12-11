const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const FILES = ['js/town.js', 'js/xmas-town.js'];
const J = (g, e) => JSON.parse(g.get(`JSON.stringify(${e})`));
const g = loadGame(FILES);
const MAP = J(g, 'XMAS_PAPER_MAP'), LOTS = J(g, 'XMAS_LOTS'), DEF = J(g, 'XMAS_TOWN_DEF'), ZONES = J(g, 'XMAS_ZONES');
const walk = (x, z) => g.get(`XMAS_TOWN.walkable(${x},${z})`);
/* hình chữ nhật trục thẳng của một lô (mọi lô đều quay theo bội số 90°) */
const box = o => { const turned = Math.abs(Math.sin(o.yaw || 0)) > .5, hw = (turned ? o.d : o.w) / 2, hd = (turned ? o.w : o.d) / 2;
  return { x0: o.x - hw, x1: o.x + hw, z0: o.z - hd, z1: o.z + hd } };
const inBox = (b, x, z, m = 0) => x >= b.x0 - m && x <= b.x1 + m && z >= b.z0 - m && z <= b.z1 + m;
const segDist = (x, z, r) => { const dx = r.x1 - r.x0, dz = r.z1 - r.z0, t = Math.max(0, Math.min(1, ((x - r.x0) * dx + (z - r.z0) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - r.x0 - dx * t, z - r.z0 - dz * t) };

test('mọi chỗ giấu, chỗ xuất hiện và chỗ đứng gặp nhân vật đều đi được', () => {
  assert.equal(walk(MAP.start.x, MAP.start.z), true, 'start');
  MAP.spots.forEach((s, i) => assert.equal(walk(s.x, s.z), true, `spot ${i}`));
  for (const [id, n] of Object.entries(MAP.npcs)) assert.equal(walk(n.meet.x, n.meet.z), true, `meet ${id}`);
});

test('có đúng 14 chỗ giấu, mỗi phố ít nhất 2', () => {
  assert.equal(MAP.spots.length, 14);
  for (const r of DEF.roads) {
    const n = MAP.spots.filter(s => segDist(s.x, s.z, r) <= r.half && Math.hypot(s.x, s.z) > DEF.plaza.r + 2).length;
    assert.ok(n >= 2, `phố ${r.id}: ${n}`);
  }
});

test('từ chỗ xuất hiện có đường tới mọi chỗ gặp nhân vật và mọi chỗ giấu; điểm cuối cách chỗ giấu < 2', () => {
  const S = MAP.start;
  const goals = MAP.spots.concat(Object.values(MAP.npcs).map(n => n.meet));
  for (const q of goals) {
    const pts = J(g, `XMAS_TOWN.path(${S.x},${S.z},${q.x},${q.z})`);
    const end = pts[pts.length - 1];
    assert.ok(Math.hypot(end.x - q.x, end.z - q.z) < 2, JSON.stringify(q));
    let p = S;
    for (const r of pts) { assert.equal(g.get(`XMAS_TOWN.lineOK(${JSON.stringify(p)},${JSON.stringify(r)})`), true, `${JSON.stringify(p)}→${JSON.stringify(r)}`); p = r }
  }
});

test('không lô nào chồng lên lòng phố (cách trục phố > ROAD), lên ngõ, hay chồng lên nhau', () => {
  const ROAD = g.get('XMAS_ROAD');
  const solid = LOTS.filter(o => !o.walk);
  for (const o of solid) {
    const b = box(o);
    for (const r of DEF.roads) {
      /* lấy mẫu trục phố: không điểm nào nằm trong lô nới thêm ROAD */
      const L = Math.hypot(r.x1 - r.x0, r.z1 - r.z0);
      for (let d = 0; d <= L; d += .5) assert.ok(!inBox(b, r.x0 + (r.x1 - r.x0) * d / L, r.z0 + (r.z1 - r.z0) * d / L, ROAD), `${o.id} chồng phố ${r.id}`);
    }
    for (const l of DEF.lanes) for (const [x, z] of l.pts) assert.ok(!inBox(b, x, z, .5), `${o.id} chồng ngõ ${l.id}`);
  }
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const a = box(solid[i]), b = box(solid[j]);
    assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.z1 <= b.z0 || b.z1 <= a.z0, `${solid[i].id} chồng ${solid[j].id}`);
  }
});

test('chỗ giấu không nằm trong khoảng 3 đơn vị phía sau một lô nhà', () => {
  /* camera nhìn theo hướng phố; "phía sau lô" là lô nằm giữa camera và chỗ giấu.
     Chỗ giấu ở quảng trường hay trong ngõ thì kiểm cả 4 hướng */
  const DIRS = { n: [0, -1], e: [1, 0], w: [-1, 0], s: [0, 1] };
  for (const s of MAP.spots) {
    const road = DEF.roads.find(r => segDist(s.x, s.z, r) <= r.half && Math.hypot(s.x, s.z) > DEF.plaza.r + 2);
    for (const id of road ? [road.id] : Object.keys(DIRS)) {
      const [dx, dz] = DIRS[id];
      for (let k = .5; k <= 3; k += .5)
        for (const o of LOTS.filter(o => !o.walk)) assert.ok(!inBox(box(o), s.x - dx * k, s.z - dz * k), `chỗ giấu ${JSON.stringify(s)} sau ${o.id} (${id})`);
    }
  }
});

test('bố cục tất định: hai lần nạp cho cùng XMAS_LOTS', () => {
  const g2 = loadGame(FILES);
  assert.deepEqual(J(g2, 'XMAS_LOTS'), LOTS);
  assert.ok(LOTS.filter(o => o.kind === 'house').length > 40, 'phố dài phải có nhiều nhà');
  for (const id of ['workshop', 'post', 'santa-house', 'bakery', 'stable', 'gate', 'pond', 'hill']) assert.ok(LOTS.some(o => o.id === id), id);
});

test('mỗi lô và mỗi chỗ giấu thuộc đúng một khu', () => {
  const ids = new Set(ZONES.map(z => z.id));
  assert.equal(ids.size, ZONES.length, 'id khu trùng');
  for (const id of ['plaza', 'n1', 'n4', 'e1', 'e4', 'w1', 'w4', 's1', 's4']) assert.ok(ids.has(id), id);
  for (const o of LOTS) {
    assert.ok(ids.has(o.zone), `${o.id}: ${o.zone}`);
    assert.equal(o.zone, g.get(`xmasZoneOf(${o.x},${o.z})`), o.id);
  }
  for (const s of MAP.spots) assert.ok(ids.has(g.get(`xmasZoneOf(${s.x},${s.z})`)));
  /* mọi khu là hình chữ nhật hợp lệ */
  for (const z of ZONES) assert.ok(z.x0 < z.x1 && z.z0 < z.z1, z.id);
});
