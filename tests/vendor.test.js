const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), KIT = path.join(ROOT, 'js/vendor/papercraft');
/* bố cục giống kit gốc: lib/ (thư viện) và examples/ (hàm vẽ mẫu dùng cho làng Noel giấy) */
const LIBS = ['lib/paperkit-2d.js', 'lib/paperkit-3d.js', 'lib/paper-motion.js', 'lib/paper-life.js',
  'examples/countryside.js', 'examples/built-ground.js'];

test('kit giấy có đủ file và giấy phép MIT', () => {
  for (const f of LIBS) assert.ok(fs.existsSync(path.join(KIT, f)), f);
  assert.match(fs.readFileSync(path.join(KIT, 'LICENSE'), 'utf8'), /MIT/);
  assert.match(fs.readFileSync(path.join(KIT, 'SOURCE.md'), 'utf8'), /30e9aaff8aa244e2237f3ea8921952dcd2e8cda8/);
});

test('import map dùng three 0.187.0 và có papercraft/', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const map = /<script type="importmap">([^<]*)<\/script>/.exec(html);
  assert.ok(map, 'thiếu import map');
  const im = JSON.parse(map[1]).imports;
  assert.equal(im.three, 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js');
  assert.equal(im['three/addons/'], 'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/');
  assert.equal(im['papercraft/'], './js/vendor/papercraft/');
});

test('kit không import ngoài three và file trong kit', () => {
  for (const f of LIBS) {
    const src = fs.readFileSync(path.join(KIT, f), 'utf8');
    for (const [, spec] of src.matchAll(/from\s+'([^']+)'/g)) assert.ok(spec === 'three' || spec.startsWith('./') || spec.startsWith('../lib/'), `${f}: ${spec}`);
  }
});
