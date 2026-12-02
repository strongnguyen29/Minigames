const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const FILES = ['js/core.js','js/merge.js','js/shop.js','js/xmas-quiz.js','js/tet-quiz.js','js/trungthu-quiz.js','js/village.js','js/xmas.js','js/tet.js','js/trungthu.js'];
const load = opts => loadGame(FILES, opts);
const plain = x => JSON.parse(JSON.stringify(x));
const NPCS = ['hang','cuoi','rabbit','maker'];
const TOPICS = ['date','food','lantern','legend','custom','moon','manners','math'];
/* chuỗi ngày dạng 'Y-M-D' cách '2027-9-15' n ngày (tính theo UTC như dayNum) */
const dayAfter = n => { const d = new Date(Date.UTC(2027, 8, 15 + n)); return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate(); };

test('kho câu Trung Thu hợp lệ', () => {
  const q = plain(load().get('TT_QUIZ'));
  assert.ok(q.length >= 80 && q.length <= 100, String(q.length));
  q.forEach((x, i) => assert.equal(x.id, 'ttq' + String(i + 1).padStart(3, '0')));
  for (const x of q) {
    assert.equal(x.c.length, 3, x.id);
    assert.equal(new Set(x.c).size, 3, x.id);
    assert.ok(Number.isInteger(x.a) && x.a >= 0 && x.a <= 2, x.id);
    assert.ok(x.q.length <= 80, x.id);
    assert.ok(x.q.split(/\s+/).length <= 15, x.id);
    assert.ok(TOPICS.includes(x.t), x.id);
    x.c.forEach(c => assert.ok(c.length <= 25, x.id + ' ' + c));
    for (const s of [x.q, ...x.c]) assert.ok(!s.toLowerCase().includes('năm nay'), x.id + ' ' + s);
  }
  for (const t of TOPICS) assert.ok(q.filter(x => x.t === t).length >= 5, t);
  /* đáp án đúng không dồn một vị trí */
  for (const a of [0, 1, 2]) assert.ok(q.filter(x => x.a === a).length >= q.length / 5, 'vị trí ' + a);
});
test('kế hoạch Trung Thu tất định và khác Tết, Noel cùng ngày', () => {
  const a = plain(load().get("TT_V.plan('2027-9-15')"));
  const b = plain(load().get("TT_V.plan('2027-9-15')"));
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.ok(NPCS.includes(a.quest));
  assert.ok(plain(load().get('TT_ITEMS')).some(i => i.id === a.item));
  const ids = Object.values(a.quiz).flat().map(x => x.id);
  assert.equal(ids.length, 9);
  ids.forEach(id => assert.ok(id.startsWith('ttq'), id));
  assert.equal(a.spots.length, 3);
});
test('không lặp câu trong các ngày đầu', () => {
  const g = load();
  const days = Math.floor(g.get('TT_QUIZ.length') / 9);
  const seen = [];
  for (let i = 0; i < days; i++) {
    const p = plain(g.get(`TT_V.plan('${dayAfter(i)}')`));
    Object.values(p.quiz).flat().forEach(q => seen.push(q.id));
  }
  assert.equal(new Set(seen).size, days * 9);
});
test('làng Trung Thu ghi vào S.trungthu, tối đa 15 sao/ngày, không đụng làng khác', () => {
  const g = load();
  g.run('var today=dayStr(new Date()); S.stars=0;');
  for (const n of NPCS) g.run(`TT_V.complete('${n}',3,today)`);
  g.run("TT_V.complete('hang',3,today)");
  assert.equal(g.get('S.stars'), 15);
  assert.equal(g.get('S.trungthu.bonus'), true);
  assert.equal(g.get('TET_V.progress().done'), 0);
  assert.equal(g.get('xmasProgress().done'), 0);
});
test('sang ngày mới thì làm lại từ đầu', () => {
  const g = load();
  g.run("S.trungthu={day:'2000-1-1',done:['hang'],found:[1],bonus:true}");
  assert.equal(g.get('TT_V.progress().done'), 0);
  assert.equal(g.get('S.trungthu.day'), g.get('dayStr(new Date())'));
});
test('dữ liệu nhân vật, đồ và chỗ giấu Trung Thu', () => {
  const g = load();
  assert.deepEqual(plain(g.get('TT_NPCS')).map(n => n.id), NPCS);
  assert.deepEqual(plain(g.get('TT_ITEMS')).map(n => n.id), ['star','cake','mask','pomelo','drum']);
  assert.equal(g.get('TT_SPOTS.length'), 14);
});
test('đủ nhóm lời làng Trung Thu', () => {
  const g = loadGame(['js/lines.js']);
  const groups = ['trungthu_outfit','trungthu_enter','trungthu_quiz','trungthu_quest','trungthu_found','trungthu_all_done'];
  for (const n of NPCS) groups.push(`trungthu_${n}_hi`, `trungthu_${n}_thanks`);
  for (const k of groups) assert.ok(g.get(`LINES['${k}']`) && g.get(`LINES['${k}'].length`) >= 1, k);
  assert.equal(g.get('LINE_VOICES.trungthu_maker_hi'), '1wg2wOjdEWKA7yQD8Kca');
  for (const k of g.get('Object.keys(LINE_VOICES)')) assert.ok(g.get(`LINES['${k}']`), k);
});
