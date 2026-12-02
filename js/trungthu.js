/* Làng Trung Thu 3D (cảnh đêm trăng rằm): dữ liệu Trung Thu, logic dùng chung nằm ở js/village.js */
/* me/you: cách xưng hô trong lời nhờ tìm đồ (chị Hằng gọi bé là em, chú Cuội và bác làm đèn gọi là con) */
const TT_NPCS=[
  {id:'hang',name:'Chị Hằng',me:'chị',you:'Em'},
  {id:'cuoi',name:'Chú Cuội',me:'chú',you:'Con'},
  {id:'rabbit',name:'Thỏ Ngọc'},
  {id:'maker',name:'Bác làm đèn',me:'bác',you:'Con'}
];
/* phần dựng model của từng món gắn ở js/trungthu-models.js */
const TT_ITEMS=[
  {id:'star',name:'chiếc đèn ông sao',icon:'⭐'},
  {id:'cake',name:'chiếc bánh trung thu',icon:'🥮'},
  {id:'mask',name:'chiếc mặt nạ',icon:'🎭'},
  {id:'pomelo',name:'quả bưởi',icon:'🍈'},
  {id:'drum',name:'chiếc trống con',icon:'🥁'}
];
/* 14 chỗ giấu ở chỗ trống, nhìn thấy từ camera (không nằm sau nhà, cây đa hay sạp), khớp bố cục TT_MAP ở js/trungthu-ui.js; luôn giữ đúng 14 điểm */
const TT_SPOTS=[{x:-6.8,z:4.2},{x:6.6,z:4.6},{x:-9.8,z:-4.6},{x:10.4,z:-5.2},{x:-15.6,z:6.6},{x:15.2,z:6.2},{x:-3.8,z:8.4},
  {x:11.4,z:10},{x:-11.4,z:10.4},{x:-2.8,z:-7.6},{x:3.6,z:-8.2},{x:-18.6,z:-2.2},{x:19.6,z:-1.6},{x:4.6,z:12.6}];

const TT_V=makeVillage({id:'trungthu',field:'trungthu',npcs:TT_NPCS,items:TT_ITEMS,spots:TT_SPOTS,quiz:()=>TT_QUIZ,seed:20270915});
