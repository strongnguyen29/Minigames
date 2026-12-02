const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const FILES = ['js/core.js','js/merge.js','js/questions.js','js/rewards.js','js/lines.js','audio/voice/manifest.js','js/voice.js',
  'js/music.js','js/scene.js','js/mascot.js','js/shop.js','js/radio.js','js/chat.js','js/chat-ui.js','js/chores.js','js/chores-ui.js',
  'js/sync.js','js/ui.js','js/xmas-quiz.js','js/tet-quiz.js','js/trungthu-quiz.js','js/village.js','js/xmas.js','js/tet.js','js/trungthu.js',
  'js/world3d.js','js/tet-models.js','js/trungthu-models.js','js/village-ui.js','js/xmas-ui.js','js/tet-ui.js','js/trungthu-ui.js'];
const PRE = 'var setInterval=()=>1,clearInterval=()=>{};var FIREBASE_CONFIG=null;';
const STORE = { be_vui_device_v1: 'A', be_vui_hoc_toan_v1: JSON.stringify({ name: 'Mai', voice: false, sfx: false, music: false }) };
const tick = (ms = 5) => new Promise(r => setTimeout(r, ms));

function setup() {
  const g = loadGame(FILES, { pre: PRE, storage: STORE });
  g.run(`vilWorld={dispose(){},walkTo(){},onTap(){},onPickup(){},onFrame(){}};VIL_NEXT_MS=0;`);
  return g;
}

test('trang chủ có thẻ Làng Trung Thu với tiến độ', () => {
  const g = loadGame(FILES, { pre: PRE, storage: STORE });
  g.run('home()');
  const h = g.get('app.innerHTML');
  assert.ok(h.includes('Làng Trung Thu'));
  assert.ok(h.includes('0/4'));
  assert.ok(h.includes('ttHome'));
});
test('không có WebGL thì báo Làng Trung Thu đang ngủ', () => {
  const g = loadGame(FILES, { pre: PRE, storage: STORE });
  g.run('w3Supported=()=>false;ttVillage()');
  assert.match(g.get('app.innerHTML'), /xfail/);
  assert.match(g.get('app.innerHTML'), /Làng Trung Thu/);
});
test('màn chọn đồ làng Trung Thu', () => {
  const g = loadGame(FILES, { pre: PRE, storage: STORE });
  g.run('ttHome()');
  const h = g.get('app.innerHTML');
  assert.match(h, /id="xgo"/);
  assert.match(h, /vil-trungthu/);
});
test('màn làng có mặt trăng phủ lên canvas', () => {
  const g = loadGame(FILES, { pre: PRE, storage: STORE });
  g.run('w3Supported=()=>true;w3Create=()=>new Promise(()=>{});ttVillage()');
  const h = g.get('app.innerHTML');
  assert.match(h, /id="xcv"/);
  assert.match(h, /class="xmoon"/);
});
test('đố trong làng Trung Thu cộng sao vào S.trungthu', async () => {
  const g = setup();
  g.run('vilCfg=TT_UI;vilReady=true');
  const id = g.get('Object.keys(TT_V.plan(TT_V.state().day).quiz)[0]');
  g.run(`ttTalk('${id}')`);
  assert.ok(g.get('vilSess'), 'phải mở phiên đố');
  assert.match(g.get('vilSess.qs[0].id'), /^ttq/);
  for (let k = 0; k < 3; k++) { g.run('vilChoose(vilSess.qs[vilSess.i].correct)'); await tick(); }
  assert.ok(g.get('S.trungthu.done').includes(id));
  assert.equal(g.get('S.tet.done.length'), 0);
  assert.equal(g.get('S.xmas.done.length'), 0);
});
test('lời nhờ tìm đồ xưng hô theo nhân vật Trung Thu', () => {
  const g = setup();
  g.run("vilCfg=TT_UI;vilReady=true;TT_V.status=()=>'quest'");
  const ask = id => { g.run('vilClose()'); g.run(`ttTalk('${id}')`); return g.get("document.querySelector('#xdlg').innerHTML"); };
  assert.match(ask('hang'), /Tìm giúp chị 3/);
  assert.match(ask('cuoi'), /Tìm giúp chú 3/);
  assert.match(ask('maker'), /Tìm giúp bác 3/);
  assert.match(ask('rabbit'), /Tìm giúp tớ 3/);
  g.run("vilQuestDay.trungthu=vilCurPlan().day");
  assert.match(ask('hang'), /Em tìm được 0\/3/);
  assert.match(ask('rabbit'), /Bạn tìm được 0\/3/);
});
