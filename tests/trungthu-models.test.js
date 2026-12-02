const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const FILES = ['js/world3d.js', 'js/tet-models.js', 'js/trungthu-models.js'];

/* THREE giả tối thiểu (giống tests/tet-models.test.js): đủ để dựng cây đối tượng, không vẽ gì */
const PRE = `
var __ctx2d = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => ({ addColorStop() {} }), set: (o, k, v) => (o[k] = v, true) });
var __mkEl = document.createElement;
document.createElement = t => { const el = __mkEl(t); if (t === 'canvas') el.getContext = () => __ctx2d; return el; };
function __v3() { return { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; },
  setScalar(s) { this.x = this.y = this.z = s; return this; }, multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; } }; }
class __Obj { constructor() { this.position = __v3(); this.rotation = __v3(); this.scale = __v3().setScalar(1); this.children = []; this.userData = {}; }
  add(...c) { this.children.push(...c); return this; } }
var THREE = {
  Group: class extends __Obj {}, Mesh: class extends __Obj { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } },
  CanvasTexture: class { constructor(img) { this.image = img; } }, SRGBColorSpace: 'srgb', DoubleSide: 2
};
for (const n of ['BoxGeometry', 'CylinderGeometry', 'ConeGeometry', 'SphereGeometry', 'TorusGeometry', 'PlaneGeometry', 'CircleGeometry', 'IcosahedronGeometry', 'DodecahedronGeometry', 'OctahedronGeometry', 'CapsuleGeometry'])
  THREE[n] = class { constructor(...a) { this.args = a; } };
for (const n of ['MeshStandardMaterial', 'MeshLambertMaterial', 'MeshBasicMaterial'])
  THREE[n] = class { constructor(o) { Object.assign(this, o); } };
`;

const SCENE = ['feast', 'banyan', 'pond', 'post', 'groundLanterns', 'pomeloTree', 'house', 'tree', 'bamboo'];
const CHARS = ['hang', 'cuoi', 'rabbit', 'maker'];
const GOODS = ['star', 'fish', 'mask', 'cake'];
const ITEMS = ['star', 'cake', 'mask', 'pomelo', 'drum'];

test('ttKit có đủ hàm, mỗi hàm trả nhóm có con', () => {
  const g = loadGame(FILES, { pre: PRE });
  g.run('var K = ttKit(THREE)');
  const call = expr => { const o = g.get(expr); assert.ok(o && o.children.length > 0, expr); return o; };
  for (const n of SCENE.concat(CHARS)) call(`K.${n}()`);
  call("K.gate('Làng Trung Thu')"); call('K.lanternString(8)');
  for (const s of GOODS) call(`K.stall('${s}')`);
  for (const id of ITEMS) call(`K.item('${id}')`);
});
test('đèn trong làng Trung Thu tự phát sáng, đèn làng Tết thì không', () => {
  const g = loadGame(FILES, { pre: PRE });
  const glows = expr => { g.run(`var __n = 0; (function walk(o){ if (o.material && o.material.emissiveIntensity > 0) __n++; o.children.forEach(walk); })(${expr})`); return g.get('__n'); };
  assert.ok(glows('ttKit(THREE).lanternString(8)') > 0);
  assert.equal(glows('tetKit(THREE).lanternString(8)'), 0);
  assert.ok(glows('ttKit(THREE).post()') > 0);
});
test('phần cử động chạy theo tick không lỗi', () => {
  const g = loadGame(FILES, { pre: PRE });
  g.run('var K = ttKit(THREE)');
  for (const e of ['K.pond()', 'K.maker()', "K.stall('star')"]) {
    assert.equal(g.get(`typeof (${e}).userData.tick`), 'function', e);
    g.run(`(${e}).userData.tick(1.7)`);
  }
});
