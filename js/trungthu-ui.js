/* Làng Trung Thu: dữ liệu bản đồ (mâm cỗ trông trăng ở giữa, cảnh đêm) và cấu hình giao diện TT_UI
   (giao diện chung ở js/village-ui.js, model ở js/trungthu-models.js) */

/* ============ Bản đồ làng (dữ liệu cố định) ============
   Trục x sang phải, z về phía camera (xuống dưới màn hình). Nhà, cây đa và vật to đặt sát rìa bắc,
   vì phía sau vật cao (bắc) bị che khi nhìn từ camera nghiêng 40°. */
const TT_FEAST={x:0,z:-2};             // tâm mâm cỗ trông trăng giữa làng (cả vòng đèn lồng giấy quanh mâm)
const TT_MAP=(()=>{
  const bound={rx:24,rz:16},props=[];
  const P=(kind,x,z,o={})=>props.push(Object.assign({kind,x:+x.toFixed(2),z:+z.toFixed(2),rotY:0,scale:1,solid:0},o));
  /* giữa làng: mâm cỗ, vòng đèn lồng giấy quanh mâm, hai dây đèn lồng căng ngang sân */
  P('feast',TT_FEAST.x,TT_FEAST.z,{scale:1.3,solid:2.3});
  for(let i=0;i<7;i++){const a=(i+.5)/7*Math.PI*2;if(Math.sin(a)>.75)continue;   // chừa khoảng trống phía nam cho chị Hằng
    P('groundLanterns',TT_FEAST.x+Math.cos(a)*3.3,TT_FEAST.z+Math.sin(a)*2.9,{rotY:a,solid:.35})}
  P('lanternString',0,-5.6,{len:8});P('lanternString',0,2.2,{len:9.6});
  /* bắc giữa: sạp bánh trung thu sau mâm cỗ */
  P('stall',0,-8.6,{goods:'cake',scale:1.2,solid:1.3});
  /* tây bắc: cây đa to của chú Cuội; đông bắc: nhà mái ngói có đèn lồng */
  P('banyan',-8.5,-11.5,{solid:1.3});
  P('house',8.5,-13,{solid:2.2});
  /* đông: phố đèn, ba sạp bán đèn ông sao, đèn cá chép, mặt nạ và trống */
  P('stall',12.6,-5.8,{goods:'star',scale:1.2,solid:1.3});P('stall',16.4,-6,{goods:'fish',scale:1.2,solid:1.3});
  P('stall',20,-4.2,{goods:'mask',rotY:-.7,scale:1.2,solid:1.3});
  /* tây: ao trăng có bóng trăng rằm, vườn bưởi */
  P('pond',-15.6,-.6,{rotY:.15,solid:2.1});
  [[-19.4,-5.6],[-12,-6.4],[-20.6,4.8]].forEach(([x,z])=>P('pomeloTree',x,z,{rotY:x,solid:.5}));
  /* cổng chào ở nam: hai cột là hai vật cản nhỏ, lối giữa rộng */
  P('gate',0,12);
  /* rìa làng: hai vòng cây xanh xen tre, nằm ngoài biên */
  const rng=vilRng(815);
  for(const [gap,n,big] of [[1.8,60,1.1],[5,52,1.4]])for(let i=0;i<n;i++){
    const a=(i+(gap>2?.5:0))/n*Math.PI*2,south=Math.sin(a)>.3;
    const kind=i%3===1?'bamboo':'tree';
    P(kind,Math.cos(a)*(bound.rx+gap+rng()),Math.sin(a)*(bound.rz+gap+rng()),{rotY:rng()*6,scale:south?.75+rng()*.2:big+rng()*.3});
  }
  /* cột đèn ông sao và cụm đèn lồng giấy rải trong làng */
  [[-3,7.6],[3,7.6],[-9.4,-1.2],[9.4,-.6],[-13.4,8.2],[13.4,8],[-4,-11.6],[4,-11.6],[17.6,-1.4]].forEach(([x,z])=>P('post',x,z,{solid:.25}));
  [[-7.8,11.4],[7.8,11.4],[-11.2,-9.4],[11,-9.6],[-6.6,1.2],[6.8,1.4]].forEach(([x,z],i)=>P('groundLanterns',x,z,{rotY:i*1.3,solid:.35}));
  /* đường đá bước chân nối các khu. Gạch kit có gốc ở góc ô (x -1..0, z 0..1) nên dời gốc theo góc xoay để tâm viên đá nằm đúng điểm */
  const stone=(x,z)=>{const r=Math.floor(rng()*4)*Math.PI/2,k=.8;
    P('floor-stone',x+k*(.5*Math.cos(r)-.5*Math.sin(r)),z-k*(.5*Math.sin(r)+.5*Math.cos(r)),{rotY:r,scale:k})};
  const lane=(x1,z1,x2,z2)=>{const n=Math.round(Math.hypot(x2-x1,z2-z1)/1.4);for(let i=0;i<=n;i++)stone(x1+(x2-x1)*i/n,z1+(z2-z1)*i/n)};
  lane(0,4.6,0,13.5);lane(-6,.4,-12.6,1.4);lane(6,.4,13.4,-2.4);lane(-3.4,-6.4,-6.8,-9);lane(3.4,-6.4,7.4,-10.2);
  return {bound,start:{x:0,z:13.6},props,
    /* meet: chỗ búp bê xuất hiện khi vào làng, ngay dưới bên phải nhân vật để vừa vào đã thấy nhân vật và dấu ❗ */
    npcs:{hang:{x:0,z:2.9,r:.45,meet:{x:1.8,z:5.6}},cuoi:{x:-5.8,z:-8.6,r:.45,meet:{x:-4,z:-5.8}},
      rabbit:{x:-12,z:2.8,r:.4,meet:{x:-10.4,z:5.4}},maker:{x:15,z:-2.6,r:.45,meet:{x:16.8,z:.4}}}};
})();
/* đèn sưởi ấm cảnh đêm: vài đèn điểm màu vàng cam ở chỗ đông vui (giữ ít để máy yếu không giật) */
const TT_LIGHTS=[{x:0,y:2.6,z:-1.4,i:22,d:10},{x:16,y:2.6,z:-3.2,i:20,d:9},{x:-14,y:2.4,z:1.4,i:10,d:8,c:0xbfd4ff}];

/* hang.glb cao 1.3; phóng lên (~1.8) cho cao hơn bé chơi (~1.33) và chú Cuội, Thỏ */
const TT_HANG_SCALE=1.4;
/* Đèn lồng thỏ (models/trungthu/rabbit-lantern.glb, cao 0.5, gốc ở đáy) cầm ở tay phải chị Hằng (tay ở x=-0.31, y=0.585, z=0.09 trong hang.glb).
   Treo từ tay xuống, đung đưa nhẹ; lỗi tải thì chị Hằng đứng tay không. */
const TT_LANTERN={x:-.31,y:.585,z:.09,scale:1.1,h:.5,glow:.9};
async function ttHangLantern(w,hang){
  try{const l=await w.glb('models/trungthu/rabbit-lantern.glb',TT_LANTERN.glow);if(!l)return;
    const pivot=new w.THREE.Group();pivot.position.set(TT_LANTERN.x,TT_LANTERN.y,TT_LANTERN.z);
    l.scale.setScalar(TT_LANTERN.scale);l.position.y=-TT_LANTERN.h*TT_LANTERN.scale+.03;pivot.add(l);hang.add(pivot);
    w.onFrame((dt,t)=>{pivot.rotation.z=Math.sin(t*1.6)*.07;pivot.rotation.x=Math.sin(t*1.1+1)*.04})}
  catch(e){}}
/* kit dựng một lần cho mỗi thế giới (material dùng chung trong kit) */
const ttKitOf=w=>w._ttKit||(w._ttKit=ttKit(w.THREE));

/* ============ Cấu hình giao diện làng Trung Thu (dùng js/village-ui.js) ============ */
const TT_UI={logic:TT_V,
  title:'Làng Trung Thu',icon:'🥮',btnCls:'p-purple',waitIcon:'🌕',lines:'trungthu',
  npcIcons:{hang:'👸',cuoi:'👨',rabbit:'🐰',maker:'👴'},
  partyIcons:['🌕','⭐','🥮','✨'],
  world:{bound:TT_MAP.bound,base:'models/holiday/',sky:0x1b2350,ground:0x4f7a4c,particles:'fireflies',night:true,fog:[17,36]},
  map:TT_MAP,
  around:{x:TT_FEAST.x,z:TT_FEAST.z,r:3.6},   // vòng bao mâm cỗ và vòng đèn quanh mâm, đường đi vòng qua
  /* mặt trăng rằm treo góc trên màn hình (camera nhìn chéo xuống nên bầu trời trong cảnh 3D không lọt vào khung) */
  deco:'<div class="xmoon" aria-hidden="true"></div>',
  /* cảnh tĩnh: vật lặp từ 3 lần trở lên vẽ bằng InstancedMesh; vật có userData.tick thì cho chạy theo khung hình.
     Mỗi vật dựng xong được gộp mesh tĩnh theo material (w.mergeStatic) cho ít draw call; phần cử động (userData.live) giữ riêng */
  async build(w){
    const T=w.THREE,kit=ttKitOf(w),by={},jobs=[];
    TT_MAP.props.forEach(p=>(by[p.kind]=by[p.kind]||[]).push(p));
    const merge=o=>typeof w.mergeStatic==='function'?w.mergeStatic(o):o;
    const make=p=>merge(p.kind==='stall'?kit.stall(p.goods):p.kind==='lanternString'?kit.lanternString(p.len):p.kind==='gate'?kit.gate('Làng Trung Thu'):kit[p.kind]());
    /* sân giữa làng lát màu be dưới mâm cỗ */
    const plaza=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshLambertMaterial({color:kit.TC.plaza}));
    plaza.rotation.x=-Math.PI/2;plaza.position.set(TT_FEAST.x,.012,TT_FEAST.z+.8);plaza.scale.set(5.6,5,1);w.scene.add(plaza);
    for(const l of TT_LIGHTS){const p=new T.PointLight(l.c||0xffb35c,l.i,l.d,2);p.position.set(l.x,l.y,l.z);w.scene.add(p)}
    for(const [kind,list] of Object.entries(by)){
      if(kind==='floor-stone'){jobs.push(w.instances(kind,list));continue}
      if(list.length>=3&&!['stall','lanternString'].includes(kind)){jobs.push(w.instances(make(list[0]),list));continue}
      for(const p of list){
        const o=make(p);o.scale.setScalar(p.scale||1);
        w.group(o,{x:p.x,z:p.z,rotY:p.rotY,solid:p.solid});
        if(o.userData.tick)w.onFrame((dt,t)=>o.userData.tick(t));
      }
    }
    /* cổng chào: hai cột là hai vật cản riêng, chừa lối đi ở giữa */
    for(const p of by.gate||[])for(const s of [-1,1])w.obstacles.push({x:p.x+s*2.1,z:p.z,r:.35});
    await Promise.all(jobs);
  },
  /* nhân vật đã dựng đúng cỡ, không phóng thêm */
  /* Chị Hằng: mô hình Meshy (models/trungthu/hang.glb, cao 1.3, chân ở y=0); lỗi tải thì dùng bản dựng bằng khối của kit */
  async npcObj(w,p){const k=ttKitOf(w);
    if(p.id==='hang'&&typeof w.glb==='function'){try{const g=await w.glb('models/trungthu/hang.glb',.6);if(g){await ttHangLantern(w,g);g.scale.setScalar(TT_HANG_SCALE);return g}}catch(e){}}
    const o=typeof k[p.id]==='function'?k[p.id]():null;
    if(o&&o.userData.tick)w.onFrame((dt,t)=>o.userData.tick(t));
    return o&&typeof w.mergeStatic==='function'?w.mergeStatic(o):o},
  /* đồ để tìm: phóng to cho dễ thấy, cỡ tương đương đồ làng Tết */
  itemObj:async (w,item)=>{let o=ttKitOf(w).item(item.id);if(typeof w.mergeStatic==='function')o=w.mergeStatic(o);o.scale.setScalar(1.5);return o}};
const ttHome=()=>vilHome(TT_UI);
const ttVillage=()=>vilVillage(TT_UI);
const ttTalk=id=>vilTalk(id);
