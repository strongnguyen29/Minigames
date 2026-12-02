const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const FILES = ['js/core.js','js/merge.js','js/shop.js','js/trungthu-quiz.js','js/village.js','js/trungthu.js','js/trungthu-ui.js'];
const plain = x => JSON.parse(JSON.stringify(x));

function setup() {
  const g = loadGame(FILES);
  const map = plain(g.get('TT_MAP')), spots = plain(g.get('TT_SPOTS')), around = plain(g.get('TT_UI.around'));
  const solids = map.props.filter(p => p.solid > 0);
  const inBound = p => (p.x / (map.bound.rx - .5)) ** 2 + (p.z / (map.bound.rz - .5)) ** 2 <= 1;
  const clear = (p, pad) => solids.every(s => Math.hypot(p.x - s.x, p.z - s.z) >= s.solid + pad);
  return { map, spots, around, solids, inBound, clear };
}

test('chỗ giấu đồ nằm trong làng, không đè vật cản, không trong vòng mâm cỗ', () => {
  const { spots, around, inBound, clear } = setup();
  spots.forEach((s, i) => {
    assert.ok(inBound(s), 'ngoài biên ' + i);
    assert.ok(clear(s, .6), 'đè vật cản ' + i);
    assert.ok(Math.hypot(s.x - around.x, s.z - around.z) > around.r + .5, 'trong vòng mâm cỗ ' + i);
  });
});
test('nhân vật và chỗ xuất hiện không đè vật cản', () => {
  const { map, inBound, clear, around } = setup();
  for (const [id, n] of Object.entries(map.npcs)) {
    assert.ok(inBound(n) && inBound(n.meet), id);
    assert.ok(clear(n, .4), 'nhân vật đè vật cản ' + id);
    assert.ok(clear(n.meet, .5), 'chỗ xuất hiện đè vật cản ' + id);
    assert.ok(Math.hypot(n.x - around.x, n.z - around.z) > around.r, 'trong vòng mâm cỗ ' + id);
  }
  assert.ok(inBound(map.start) && clear(map.start, .5));
});
test('làng Trung Thu là cảnh đêm có đom đóm', () => {
  const g = loadGame(FILES);
  assert.equal(g.get('TT_UI.world.night'), true);
  assert.equal(g.get('TT_UI.world.particles'), 'fireflies');
  assert.match(g.get('TT_UI.deco'), /xmoon/);
});
