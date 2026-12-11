const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const FILES = ['js/town.js'];

/* thị trấn nhỏ: quảng trường r 9, phố bắc và phố đông dài 60, một ngõ cung bán kính 28 nối hai phố, một lô nhà 6×4 tại (8, −20) */
const DEF = `(()=>{const pts=[];for(let i=0;i<=8;i++){const a=i/8*Math.PI/2;pts.push([+(28*Math.sin(a)).toFixed(3),+(-28*Math.cos(a)).toFixed(3)])}
  return {plaza:{x:0,z:0,r:9},
    roads:[{id:'n',yaw:0,x0:0,z0:-9,x1:0,z1:-60,half:5.5},{id:'e',yaw:-90,x0:9,z0:0,x1:60,z1:0,half:5.5}],
    lanes:[{id:'q',pts,half:1.6}],
    lots:[{x:8,z:-20,w:6,d:4,yaw:0}],
    enter:5}})()`;
function town() {
  const g = loadGame(FILES);
  g.run(`var T=townMake(${DEF})`);
  return g;
}
const J = (g, e) => JSON.parse(g.get(`JSON.stringify(${e})`));
const len = (a, pts) => { let s = 0, p = a; for (const q of pts) { s += Math.hypot(q.x - p.x, q.z - p.z); p = q } return s };
/* mọi đoạn của đường đi đều đi được (lấy mẫu mỗi 0,5) */
function allWalkable(g, a, pts) {
  let p = a;
  for (const q of pts) {
    const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / .5));
    for (let i = 0; i <= n; i++) {
      const x = p.x + (q.x - p.x) * i / n, z = p.z + (q.z - p.z) * i / n;
      if (!g.get(`T.walkable(${x},${z})`)) return `${x.toFixed(2)},${z.toFixed(2)}`;
    }
    p = q;
  }
  return true;
}

test('điểm trên phố, trong quảng trường, trên ngõ thì đi được; trong lô nhà và giữa rừng thì không', () => {
  const g = town();
  assert.equal(g.get('T.walkable(0,-30)'), true);
  assert.equal(g.get('T.walkable(0,0)'), true);
  const m = 28 * Math.SQRT1_2;
  assert.equal(g.get(`T.walkable(${m},${-m})`), true);
  assert.equal(g.get('T.walkable(8,-20)'), false);
  assert.equal(g.get('T.walkable(-40,-40)'), false);
});

test('chạm vào lô nhà thì nearest trả điểm đi được cách lô không quá 3', () => {
  const g = town();
  const p = J(g, 'T.nearest(8,-20)');
  assert.equal(g.get(`T.walkable(${p.x},${p.z})`), true);
  /* khoảng cách từ điểm tới mép lô (x 5..11, z −22..−18) */
  const dx = Math.max(5 - p.x, 0, p.x - 11), dz = Math.max(-22 - p.z, 0, p.z + 18);
  assert.ok(Math.hypot(dx, dz) <= 3, JSON.stringify(p));
  const f = J(g, 'T.nearest(-40,-40)');
  assert.equal(g.get(`T.walkable(${f.x},${f.z})`), true);
  assert.deepEqual(J(g, 'T.nearest(1,-30)'), { x: 1, z: -30 });
});

test('path từ quảng trường tới cuối phố đông: mọi đoạn đều đi được', () => {
  const g = town();
  for (const [bx, bz] of [[55, 0], [0, -55], [3, -40]]) {
    const pts = J(g, `T.path(0,0,${bx},${bz})`);
    assert.ok(pts.length >= 1);
    assert.deepEqual(pts[pts.length - 1], J(g, `T.nearest(${bx},${bz})`));
    assert.equal(allWalkable(g, { x: 0, z: 0 }, pts), true, `${bx},${bz}`);
  }
  /* từ giữa phố bắc sang giữa phố đông */
  const pts = J(g, 'T.path(2,-45,50,-2)');
  assert.equal(allWalkable(g, { x: 2, z: -45 }, pts), true);
});

test('path giữa hai phố qua ngõ ngắn hơn đường vòng qua quảng trường khi đứng gần ngõ', () => {
  const g = town();
  const pts = J(g, 'T.path(0,-28,28,0)');
  assert.equal(allWalkable(g, { x: 0, z: -28 }, pts), true);
  assert.ok(len({ x: 0, z: -28 }, pts) < 50, String(len({ x: 0, z: -28 }, pts)));
});

test('path cùng một phố chỉ có 1 điểm', () => {
  const g = town();
  assert.deepEqual(J(g, 'T.path(0,-20,0,-50)'), [{ x: 0, z: -50 }]);
});

test('camZone: đi từ quảng trường lên phố bắc chỉ đổi khi đã qua mép + enter', () => {
  const g = town();
  assert.equal(g.get('T.camZone(0,0,null)'), 'n');
  assert.equal(g.get("T.camZone(0,-12,'e')"), 'e');
  assert.equal(g.get("T.camZone(0,-15,'e')"), 'n');
  assert.equal(g.get("T.camZone(40,0,'n')"), 'e');
});

test('camZone: dao động ±2 quanh mép quảng trường không đổi phố', () => {
  const g = town();
  let z = 'e';
  for (const v of [-13, -11, -14, -12]) { z = g.get(`T.camZone(0,${v},'${z}')`); assert.equal(z, 'e') }
});

test('camZone: trên ngõ giữ phố vừa rời', () => {
  const g = town();
  const m = 28 * Math.SQRT1_2;
  assert.equal(g.get(`T.camZone(${m},${-m},'n')`), 'n');
  assert.equal(g.get(`T.camZone(${m},${-m},'e')`), 'e');
  /* sát chỗ ngõ cắt phố cũng giữ */
  assert.equal(g.get("T.camZone(1,-30,'e')"), 'e');
});

test('yawOf: n 0, e −90, w 90, s 180', () => {
  const g = loadGame(FILES);
  g.run(`var T=townMake({plaza:{x:0,z:0,r:9},enter:5,lanes:[],lots:[],roads:[
    {id:'n',yaw:0,x0:0,z0:-9,x1:0,z1:-60,half:5},{id:'e',yaw:-90,x0:9,z0:0,x1:60,z1:0,half:5},
    {id:'w',yaw:90,x0:-9,z0:0,x1:-60,z1:0,half:5},{id:'s',yaw:180,x0:0,z0:9,x1:0,z1:60,half:5}]})`);
  assert.deepEqual(['n', 'e', 'w', 's'].map(id => g.get(`T.yawOf('${id}')`)), [0, -90, 90, 180]);
});

/* quảng trường có vòng cản ở tâm (gốc cây thông lớn): plaza.hub là bán kính không đi được quanh tâm */
function hubTown() {
  const g = loadGame(FILES);
  g.run(`var D=${DEF};D.plaza.hub=2.6;var T=townMake(D)`);
  return g;
}

test('quảng trường có hub: tâm không đi được, vòng ngoài hub đi được', () => {
  const g = hubTown();
  assert.equal(g.get('T.walkable(0,0)'), false);
  assert.equal(g.get('T.walkable(1.5,-1.5)'), false);
  assert.equal(g.get('T.walkable(0,5)'), true);
  assert.equal(g.get('T.walkable(0,-30)'), true, 'phố vẫn đi được');
});

test('quảng trường có hub: đi xuyên quảng trường thì vòng qua gốc cây, mọi đoạn đều đi được', () => {
  const g = hubTown();
  for (const [a, b] of [[{ x: 0, z: 8 }, { x: 0, z: -30 }], [{ x: -6, z: 0 }, { x: 40, z: 0 }], [{ x: 0, z: 8 }, { x: 0, z: -8 }]]) {
    const pts = J(g, `T.path(${a.x},${a.z},${b.x},${b.z})`);
    assert.ok(pts.length >= 2, 'phải đi vòng, không đi thẳng');
    assert.ok(allWalkable(g, a, pts), JSON.stringify(pts));
    const end = pts[pts.length - 1];
    assert.ok(Math.hypot(end.x - b.x, end.z - b.z) < .01);
  }
});

test('quảng trường có hub: chạm vào gốc cây thì nearest đẩy ra ngoài hub', () => {
  const g = hubTown();
  const p = J(g, 'T.nearest(0.5,0.2)');
  assert.ok(Math.hypot(p.x, p.z) > 2.6, JSON.stringify(p));
  assert.equal(g.get(`T.walkable(${p.x},${p.z})`), true);
  assert.ok(Math.hypot(p.x - .5, p.z - .2) < 3.5);
});
