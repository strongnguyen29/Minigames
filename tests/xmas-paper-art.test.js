const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const FILES = ['js/xmas-quiz.js', 'js/village.js', 'js/xmas.js', 'js/xmas-paper-art.js'];
const PRE = 'var S={},save=()=>{},vilDay=()=>"2026-12-24";';

/* K giả: chỉ cần đủ tên hàm, xmasArt không gọi vẽ khi chỉ lấy danh sách */
const FAKE_K = `({THREE:{}, P2:{rng:()=>()=>.5, draw2:{}, shade:c=>c, rgba:c=>c}, P3:{}, EX:{shape:{},props:{}}, BG:{}})`;

test('xmasArt có đủ món cho 4 nhân vật chính và 6 đồ để tìm', () => {
  const g = loadGame(FILES, { pre: PRE });
  g.run(`var A=xmasArt(${FAKE_K})`);
  for (const id of ['santa', 'snowman', 'reindeer', 'nutcracker']) assert.equal(g.get(`typeof A.${id}`), 'function', id);
  const items = JSON.parse(g.get('JSON.stringify(XMAS_ITEMS.map(i=>i.id))'));
  assert.deepEqual(items, ['present', 'sock', 'candy', 'cookie', 'flake', 'wreath']);
  assert.equal(g.get('typeof A.item'), 'function');
  assert.deepEqual(JSON.parse(g.get('JSON.stringify(A.itemIds)')), items);
  for (const n of ['present', 'candyCane', 'mailbox', 'sled', 'stall', 'bigTree', 'elf', 'penguin', 'kid', 'gingerbread',
    'pine', 'bush', 'rock', 'drift', 'lamp', 'fence', 'hay', 'bench', 'barrel', 'house', 'gate']) assert.equal(g.get(`typeof A.${n}`), 'function', n);
});

test('XMAS_ART_SIZE có chiều cao cho mọi nhân vật chính, nhân vật chính cao hơn trẻ con', () => {
  const g = loadGame(FILES, { pre: PRE });
  const S = JSON.parse(g.get('JSON.stringify(XMAS_ART_SIZE)'));
  for (const id of ['santa', 'snowman', 'reindeer', 'nutcracker']) {
    assert.ok(S[id] > 0, id);
    assert.ok(S[id] > S.kid, `${id} cao hơn trẻ con`);
  }
  for (const id of ['present', 'sock', 'candy', 'cookie', 'flake', 'wreath']) assert.ok(S[id] > 0 && S[id] < S.kid, id);
});
