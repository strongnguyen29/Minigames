const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const FILES = ['js/town.js', 'js/paper3d.js'];
const J = (g, e) => JSON.parse(g.get(`JSON.stringify(${e})`));

test('pcQuality: máy cảm ứng có WebGL2 ra low, máy tính ra high, thiếu WebGL2 hay RAM ≤ 2 ra off, ?pq ép được', () => {
  const g = loadGame(FILES);
  const q = o => g.get(`pcQuality(${JSON.stringify(o)})`);
  assert.equal(q({ webgl2: true, deviceMemory: 4, touch: true }), 'low');
  assert.equal(q({ webgl2: true, deviceMemory: 8, touch: false }), 'high');
  assert.equal(q({ webgl2: true, touch: false }), 'high');   // trình duyệt không báo RAM
  assert.equal(q({ webgl2: false, deviceMemory: 8, touch: false }), 'off');
  assert.equal(q({ webgl2: true, deviceMemory: 2, touch: true }), 'off');
  assert.equal(q({ webgl2: true, deviceMemory: 2, touch: true, forced: 'low' }), 'low');
  assert.equal(q({ webgl2: true, deviceMemory: 4, touch: true, forced: 'high' }), 'high');
  assert.equal(q({ webgl2: true, deviceMemory: 4, touch: true, forced: 'xyz' }), 'low');
});

test('pcYawStep: từ 170 tới −170 đi qua 180 (cung ngắn), sau 1,2 giây đã tới đích', () => {
  const g = loadGame(FILES);
  let y = 170, max = -Infinity;
  for (let i = 0; i < 72; i++) {   // 1,2 giây ở 60 khung/giây
    y = g.get(`pcYawStep(${y},-170,1/60)`);
    const n = ((y % 360) + 360) % 360;   // quy về [0,360): cung ngắn thì luôn trong [170,190]
    assert.ok(n >= 169.99 && n <= 190.01, String(y));
    max = Math.max(max, n);
  }
  assert.equal(y, -170);
  assert.ok(max > 185);
});

test('pcYawStep: đổi đích giữa chừng không giật (bước mỗi khung ≤ 180*dt*3)', () => {
  const g = loadGame(FILES);
  const dt = 1 / 60, lim = 180 * dt * 3 + 1e-9;
  const d = (a, b) => Math.abs(((b - a + 540) % 360) - 180);
  let y = 0;
  for (let i = 0; i < 120; i++) {
    const goal = i < 20 ? 180 : -90;
    const ny = g.get(`pcYawStep(${y},${goal},${dt})`);
    assert.ok(d(y, ny) <= lim, `khung ${i}: ${y} → ${ny}`);
    y = ny;
  }
  assert.equal(y, -90);
});

test('pcZonePlan: chỉ dựng khu gần, gần trước; khu đã dựng mà xa thì bỏ; khu vừa dựng không bị bỏ ngay', () => {
  const g = loadGame(FILES);
  g.run(`var Z=[{id:'a',x0:-10,x1:10,z0:-10,z1:10},{id:'b',x0:30,x1:50,z0:-10,z1:10},{id:'c',x0:60,x1:80,z0:-10,z1:10},{id:'d',x0:200,x1:220,z0:-10,z1:10}]`);
  assert.deepEqual(J(g, "pcZonePlan(Z,0,0,new Set(),45,100)"), { build: ['a', 'b'], drop: [] });
  /* đứng ở b: a và c cùng cách 20 nên đều dựng, d quá xa */
  const p = J(g, "pcZonePlan(Z,40,0,new Set(['b']),45,100)");
  assert.deepEqual(p.build.sort(), ['a', 'c']);
  /* đi tới c: a cách 50 (> near, < far) vẫn giữ; d đã dựng mà cách 120 > far thì bỏ */
  assert.deepEqual(J(g, "pcZonePlan(Z,70,0,new Set(['a','b','c','d']),45,100)"), { build: [], drop: ['d'] });
  /* gần trước */
  assert.deepEqual(J(g, "pcZonePlan(Z,25,0,new Set(),45,100)").build, ['b', 'a', 'c']);   // cách 5, 15, 35
});

test('pcZonePlan trên XMAS_ZONES: ở chỗ xuất hiện chỉ cần dựng plaza và đoạn đầu 4 phố', () => {
  const g = loadGame(['js/town.js', 'js/xmas-town.js', 'js/paper3d.js']);
  const b = J(g, 'pcZonePlan(XMAS_ZONES,XMAS_PAPER_MAP.start.x,XMAS_PAPER_MAP.start.z,new Set()).build');
  assert.equal(b[0], 'plaza');
  for (const id of ['n1', 'e1', 'w1', 's1']) assert.ok(b.includes(id), id);
  for (const id of ['n2', 'e2', 'w2', 'n3', 'e3', 'w3', 's4']) assert.ok(!b.includes(id), id);
  assert.ok(b.length <= 10, String(b));
});
