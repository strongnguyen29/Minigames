const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const FILES = ['js/core.js','js/merge.js','js/questions.js','js/rewards.js','js/lines.js','audio/voice/manifest.js','js/voice.js',
  'js/music.js','js/scene.js','js/mascot.js','js/shop.js','js/radio.js','js/chat.js','js/chat-ui.js','js/chores.js','js/chores-ui.js',
  'js/sync.js','js/ui.js','js/xmas-quiz.js','js/village.js','js/xmas.js','js/world3d.js','js/town.js','js/paper3d.js',
  'js/village-ui.js','js/xmas-ui.js','js/xmas-town.js','js/xmas-paper-art.js','js/xmas-paper.js'];
const PRE = 'var setInterval=()=>1,clearInterval=()=>{};var FIREBASE_CONFIG=null;';
const tick = (ms = 5) => new Promise(r => setTimeout(r, ms));
const J = (g, e) => JSON.parse(g.get(`JSON.stringify(${e})`));

function load(search = '') {
  const g = loadGame(FILES, { pre: PRE + `var location={search:'${search}'};`,
    storage: { be_vui_device_v1: 'A', be_vui_hoc_toan_v1: JSON.stringify({ name: 'Mai', voice: false, sfx: false, music: false }) } });
  /* world giả cho cả hai lõi: ghi lại chỗ xuất hiện, các lần dispose */
  g.run(`var __made={w3:0,pc:0},__start=null,__disposed=0,__ready=null;
    pcProbe=()=>({webgl2:true,touch:true});w3Supported=()=>true;
    var __fake=()=>({camera:{aspect:1.5,position:{y:10,z:0}},player(src,p){__start=p;return {x:p.x,z:p.z}},npc(){return {setMark(){}}},
      onTap(){},onPickup(){},onFrame(){},walkTo(){},dispose(){__disposed++},pickup(){return {remove(){}}}});
    w3Create=()=>{__made.w3++;return new Promise(()=>{})};
    pcCreate=()=>{__made.pc++;const w=__fake();w.ready=new Promise(r=>{__ready=r});return Promise.resolve(w)};`);
  return g;
}
/* màn làng giấy đã mở sẵn, world giả ghi lại walkTo và pickup */
function opened(g) {
  g.run(`vilCfg=XMAS_PAPER_UI;var __walks=[],__picks=[];
    vilWorld={dispose(){},onTap(){},onPickup(){},onFrame(){},walkTo(x,z,stop,cb){__walks.push({x,z,stop,cb})},
      pickup(s,o,p){__picks.push({s,p});return {remove(){}}}};VIL_NEXT_MS=0;vilReady=true;`);
}

test('không có cờ paper thì vào làng cũ (XMAS_UI), có ?paper=1 thì vào làng giấy', () => {
  const g = load('');
  g.run('xmasVillage()');
  assert.equal(g.get('vilCfg===XMAS_UI'), true);
  assert.deepEqual(J(g, '__made'), { w3: 1, pc: 0 });
  const p = load('?paper=1');
  p.run('xmasVillage()');
  assert.equal(p.get('vilCfg===XMAS_PAPER_UI'), true);
  assert.deepEqual(J(p, '__made'), { w3: 0, pc: 1 });
});

test('làng giấy: búp bê xuất hiện ở XMAS_PAPER_MAP.start dù còn việc', async () => {
  const g = load('?paper=1');
  g.run('xmasVillage()');
  await tick();
  assert.equal(g.get('__start'), null, 'chưa ready thì chưa đặt búp bê');
  g.run('__ready()');
  await tick(20);
  assert.deepEqual(J(g, '__start'), J(g, 'XMAS_PAPER_MAP.start'));
  assert.equal(g.get('vilReady'), true);
});

test('làng giấy: đồ để tìm sinh ở toạ độ XMAS_PAPER_MAP.spots, không phải XMAS_SPOTS', async () => {
  const g = load('?paper=1');
  opened(g);
  g.run(`vilQuestDay.xmas=vilCurPlan().day;XMAS_PAPER_UI.itemObj=async()=>({});vilSpawn()`);
  await tick();
  const plan = J(g, 'vilCurPlan()'), picks = J(g, '__picks'), spots = J(g, 'XMAS_PAPER_MAP.spots');
  if (plan.quest) {
    assert.equal(picks.length, 3);
    for (const k of picks) assert.deepEqual(k.p, spots[k.s]);
  }
});

test('làng giấy: bấm nút nhân vật thì đi tới meet rồi nói chuyện', () => {
  const g = load('?paper=1');
  opened(g);
  g.run('vilPlayer={x:0,z:11};vilGoNpc("santa")');
  const meet = J(g, 'XMAS_PAPER_MAP.npcs.santa.meet');
  assert.equal(g.get('__walks.length'), 1);
  assert.deepEqual({ x: g.get('__walks[0].x'), z: g.get('__walks[0].z') }, meet);
  /* tới nơi chưa đúng chỗ nhưng trong talkNear thì vẫn nói chuyện */
  g.run(`vilPlayer.x=${meet.x + 3};vilPlayer.z=${meet.z};__walks[0].cb(false)`);
  assert.equal(g.get('vilDlgOn'), true);
});

test('rời làng khi world giấy chưa ready thì world về muộn bị dispose, không dựng tiếp', async () => {
  const g = load('?paper=1');
  g.run('xmasVillage()');
  await tick();
  g.run('vilLeave()');
  assert.equal(g.get('__disposed'), 1);
  g.run('__ready()');
  await tick(20);
  assert.equal(g.get('__start'), null, 'không đặt búp bê sau khi đã rời');
  assert.equal(g.get('__disposed'), 1);
  assert.equal(g.get('vilWorld'), null);
});

test('hạn màn chờ làng giấy không ngắn hơn làng cũ: lần đầu còn phải tải bộ kit qua mạng chậm', () => {
  const g = load('?paper=1');
  assert.ok(g.get('XMAS_PAPER_UI.buildMs>=VIL_BUILD_MS'), `buildMs=${g.get('XMAS_PAPER_UI.buildMs')} < ${g.get('VIL_BUILD_MS')}`);
});
