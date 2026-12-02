/* Bộ model làng Trung Thu dựng bằng khối cơ bản của Three.js (chibi, flatShading), cảnh đêm có đèn tự phát sáng.
   ttKit(THREE) lấy lại các món chung của làng Tết (cây xanh, tre, nhà mái ngói, cổng chào, dây đèn lồng) với đèn phát sáng,
   rồi thêm phần riêng của Trung Thu. Mỗi hàm trả THREE.Group: gốc ở mặt đất (y=0), mặt trước nhìn về +z.
   Phần cử động theo userData.tick gắn userData.live = true để bước gộp mesh tĩnh (world.mergeStatic) chừa ra.
   Thước đo: người cao TK_MAN (≈1.33, khai báo ở js/tet-models.js), dựng sẵn đúng cỡ. */

const TT_C = {
  moon: 0xfff1b8, cake: 0xc98a3c, cakeTop: 0xe3a857, deo: 0xf4efe2, pomelo: 0x9ccc65, pomeloIn: 0xf7ecd2,
  persimmon: 0xff8a3d, water: 0x1f3d78, lily: 0x3f8f3a, lotus: 0xff9fbf, bark: 0x6b4a32, canopy: 0x2f7a3a,
  canopyDk: 0x1f5e2c, dress: 0xfff0f5, sash: 0xf8a5c8, hair: 0x231a26, shirtBrown: 0x8d6e4f, pants: 0x3b3b46,
  turban: 0x9c3b2a, rabbit: 0xffffff, rabbitIn: 0xffc1d9, shirtBlue: 0x3f6fb5, apron: 0x8a5a3b, grey: 0xc9c9c9,
  mat: 0xd8be7c, plaza: 0xcbb98f, cloth: 0xffd54f, star: 0xffd23f, fish: 0xff6a2a, maskA: 0xffe0ec, maskB: 0xfff4c2
};

function ttKit(THREE) {
  const base = tetKit(THREE, { glow: true }), C = base.C, M = base.M, geos = {};
  const G = (type, ...a) => { const k = type + a.join(','); return geos[k] || (geos[k] = new THREE[type](...a)); };
  /* material phát sáng (đèn lồng, trăng): màu c, sáng theo e (mặc định chính màu c) */
  const GLOW = (c, i = .9, e = c) => M(c, { emissive: e, emissiveIntensity: i });

  function mesh(p, geo, mat, x, y, z, s, r) {
    const o = new THREE.Mesh(geo, typeof mat === 'number' ? M(mat) : mat);
    o.position.set(x, y, z);
    if (s != null) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(s[0], s[1], s[2]);
    if (r) o.rotation.set(r[0], r[1], r[2]);
    p.add(o); return o;
  }
  const box = (p, w, h, d, c, x, y, z, r) => mesh(p, G('BoxGeometry', 1, 1, 1), c, x, y, z, [w, h, d], r);
  const ball = (p, rad, c, x, y, z, s, r) => mesh(p, G('SphereGeometry', 1, 8, 6), c, x, y, z, s ? [rad * s[0], rad * s[1], rad * s[2]] : rad, r);
  const blob = (p, rad, c, x, y, z, s) => mesh(p, G('IcosahedronGeometry', 1, 0), c, x, y, z, s ? [rad * s[0], rad * s[1], rad * s[2]] : rad);
  const cyl = (p, rt, rb, h, c, x, y, z, seg = 8, r) => mesh(p, G('CylinderGeometry', rt, rb, h, seg), c, x, y, z, null, r);
  const cone = (p, rad, h, c, x, y, z, seg = 8, r) => mesh(p, G('ConeGeometry', 1, 1, seg), c, x, y, z, [rad, h, rad], r);
  /* cho cả nhóm sáng nhẹ (đồ để tìm, nhân vật thần tiên): mỗi mesh chưa phát sáng đổi sang material cùng màu có emissive yếu,
     để ban đêm vẫn nổi rõ trên nền cỏ tối */
  function lit(o, i) {
    const e = o.material && o.material.emissive, on = e != null && (typeof e === 'number' ? e : e.getHex()) !== 0;   // three mặc định emissive đen
    if (o.material && !Array.isArray(o.material) && !on) {
      const c = o.material.color, hex = typeof c === 'number' ? c : c.getHex();
      o.material = GLOW(hex, i);
    }
    o.children.forEach(k => lit(k, i));
    return o;
  }
  /* đĩa tròn quay mặt về +z (mặt nạ, mặt trống) */
  const disc = (p, rad, d, c, x, y, z) => cyl(p, rad, rad, d, c, x, y, z, 12, [Math.PI / 2, 0, 0]);

  /* đèn ông sao 5 cánh (bán kính r), tâm ở (x,y,z), mặt nhìn về +z, có tua đỏ */
  function starLantern(p, r, x, y, z, c = TT_C.star) {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    const lit = GLOW(c, .85);
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 2 / 5;
      cone(g, r * .42, r, lit, -Math.sin(a) * r * .55, Math.cos(a) * r * .55, 0, 4, [0, 0, a]).scale.z = r * .22;
    }
    ball(g, r * .45, lit, 0, 0, 0, [1, 1, .55]);
    ball(g, r * .16, C.red, 0, 0, r * .22);
    cyl(g, r * .05, r * .05, r * .6, C.red, 0, -r * 1.05, 0, 5);
    return g;
  }
  /* đèn cá chép: thân dài cam phát sáng, đuôi hai thuỳ, mắt; dài ≈ 3.2*r, hướng đầu về +x */
  function fishLantern(p, r, x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    ball(g, r, GLOW(TT_C.fish, .8), 0, 0, 0, [1.5, .85, .7]);
    for (const s of [-1, 1]) cone(g, r * .45, r * .9, GLOW(C.gold, .7), -r * 1.75, s * r * .35, 0, 4, [0, 0, Math.PI / 2 + s * .5]);
    cone(g, r * .25, r * .6, GLOW(C.gold, .7), 0, r * .9, 0, 4);
    for (const s of [-1, 1]) ball(g, r * .16, C.black, r * 1.05, r * .2, s * r * .45);
    return g;
  }
  /* mặt nạ tròn chibi (mắt cười, má hồng), tâm ở (x,y,z), mặt nhìn về +z */
  function mask(p, r, x, y, z, c = TT_C.maskA) {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    disc(g, r, r * .2, c, 0, 0, 0);
    for (const s of [-1, 1]) {
      box(g, r * .32, r * .08, r * .05, C.black, s * r * .36, r * .18, r * .12, [0, 0, s * .35]);   // mắt cười híp
      ball(g, r * .16, C.pink, s * r * .5, -r * .18, r * .1, [1, .7, .3]);
      ball(g, r * .2, c, s * r * .82, r * .72, 0, [1, 1, .4]);                                     // tai tròn
    }
    box(g, r * .5, r * .08, r * .05, C.red, 0, -r * .45, r * .12);
    return g;
  }
  /* trống con: thân đỏ, hai mặt da, viền vàng; nằm ngang theo trục z, tâm ở (x,y,z) */
  function drum(p, r, x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    cyl(g, r, r, r * 1.1, C.red, 0, 0, 0, 10, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      cyl(g, r * .96, r * .96, r * .04, C.straw, 0, 0, s * r * .56, 10, [Math.PI / 2, 0, 0]);
      cyl(g, r * 1.04, r * 1.04, r * .12, C.gold, 0, 0, s * r * .5, 10, [Math.PI / 2, 0, 0]);
    }
    return g;
  }
  /* bánh nướng tròn có viền và hoa văn trên mặt, bán kính r, dày h, đáy ở y */
  function cake(p, r, h, x, y, z, c = TT_C.cake) {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    cyl(g, r, r * .95, h, c, 0, h / 2, 0, 10);
    cyl(g, r * .8, r * .8, h * .12, c === TT_C.deo ? 0xffffff : TT_C.cakeTop, 0, h, 0, 10);
    box(g, r * 1.1, h * .1, r * .14, c, 0, h * 1.06, 0);
    box(g, r * .14, h * .1, r * 1.1, c, 0, h * 1.06, 0);
    return g;
  }
  /* quả bưởi xanh có cuống và hai lá */
  function pomelo(p, r, x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    ball(g, r, TT_C.pomelo, 0, r, 0, [1, .95, 1]);
    cyl(g, r * .08, r * .1, r * .3, C.woodDk, 0, r * 2, 0, 5);
    for (const s of [-1, 1]) ball(g, r * .3, C.greenDk, s * r * .28, r * 2.05, 0, [1.4, .35, .7], [0, 0, s * .5]);
    return g;
  }

  const kit = Object.assign({}, base, {
    TC: TT_C,

    /* mâm cỗ trông trăng ở giữa làng: chiếu tròn r≈1.7, mâm đỏ thấp, bánh nướng, bánh dẻo, bưởi, hồng, con chó làm từ múi bưởi */
    feast() {
      const g = new THREE.Group();
      cyl(g, 1.7, 1.7, .04, TT_C.mat, 0, .02, 0, 16);
      cyl(g, 1.55, 1.55, .045, C.red, 0, .025, 0, 16);
      cyl(g, 1.05, .9, .34, C.red, 0, .2, 0, 14);                          // mâm gỗ sơn đỏ
      cyl(g, 1.1, 1.1, .06, C.gold, 0, .38, 0, 14);
      const top = .41;
      cyl(g, .36, .3, .05, C.gold, -.45, top + .025, -.25, 10);               // đĩa bánh
      cake(g, .17, .09, -.55, top + .05, -.3); cake(g, .17, .09, -.3, top + .05, -.15, TT_C.deo); cake(g, .15, .08, -.45, top + .14, -.25);
      pomelo(g, .2, .1, top, -.45);
      for (const [x, z] of [[.45, -.25], [.6, .0], [.35, .05]]) ball(g, .1, TT_C.persimmon, x, top + .08, z, [1, .75, 1]);
      /* con chó bưởi: thân múi bưởi trắng ngà, mắt hạt bưởi, tai lá */
      const dog = new THREE.Group(); dog.position.set(-.05, top, .4); dog.rotation.y = .4; g.add(dog);
      ball(dog, .18, TT_C.pomeloIn, 0, .14, 0, [1.4, .8, .9]);
      ball(dog, .12, TT_C.pomeloIn, .22, .28, 0);
      for (const s of [-1, 1]) {
        ball(dog, .025, C.black, .32, .31, s * .05);
        ball(dog, .06, C.greenDk, .2, .4, s * .08, [.5, 1, .4]);
        for (const lx of [-.12, .12]) cyl(dog, .03, .03, .1, TT_C.pomeloIn, lx, .03, s * .08, 5);
      }
      ball(dog, .03, C.red, .34, .25, 0);
      /* ấm chén trà */
      cyl(g, .1, .12, .14, 0xf5f5f5, .55, top + .07, .45, 8);
      for (const [x, z] of [[.3, .62], [.75, .3]]) cyl(g, .04, .035, .05, 0xf5f5f5, x, top + .025, z, 6);
      return g;
    },

    /* cây đa to (nơi chú Cuội ngồi): thân to, rễ phụ thả xuống, tán rộng ≈ 4, cao ≈ 5 */
    banyan() {
      const g = new THREE.Group();
      cyl(g, .38, .62, 2.6, TT_C.bark, 0, 1.3, 0, 8);
      for (let i = 0; i < 5; i++) {                                           // rễ nổi quanh gốc
        const a = i * 1.26 + .3;
        cyl(g, .07, .16, .9, TT_C.bark, Math.cos(a) * .55, .25, Math.sin(a) * .55, 5, [Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1]);
      }
      for (let i = 0; i < 4; i++) {                                           // cành ngang
        const a = i * 1.57 + .7;
        cyl(g, .1, .18, 1.6, TT_C.bark, Math.cos(a) * .7, 2.7, Math.sin(a) * .7, 6, [Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0]);
      }
      for (let i = 0; i < 8; i++) {                                           // rễ phụ thả từ cành
        const a = i * .79 + .2, rr = 1.2 + (i % 2) * .4;
        cyl(g, .025, .035, 2.2, TT_C.bark, Math.cos(a) * rr, 1.5, Math.sin(a) * rr, 4);
      }
      [[0, 3.6, 0, 1.7], [1.2, 3.3, .3, 1.2], [-1.3, 3.25, .1, 1.25], [.3, 3.4, -1.1, 1.2], [-.4, 3.3, 1.0, 1.1], [.2, 4.4, .1, 1.1]]
        .forEach(([x, y, z, r], i) => blob(g, r, i % 2 ? TT_C.canopyDk : TT_C.canopy, x, y, z, [1, .72, 1]));
      return g;
    },

    /* ao trăng: mặt nước bầu dục ≈ 4×2.8, viền đá, lá sen, hoa sen, bóng trăng rằm lung linh dưới nước */
    pond() {
      const g = new THREE.Group();
      mesh(g, G('CircleGeometry', 1, 24), M(TT_C.water, { roughness: .25 }), 0, .03, 0, [2, 1.4, 1], [-Math.PI / 2, 0, 0]);
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        blob(g, .22 + (i % 3) * .05, C.stone, Math.cos(a) * 2.05, .08, Math.sin(a) * 1.45, [1, .6, 1]);
      }
      const moon = new THREE.Group(); moon.position.set(.45, .045, .15); moon.userData.live = true; g.add(moon);
      mesh(moon, G('CircleGeometry', 1, 20), GLOW(0xffe29a, .45), 0, 0, 0, [.42, .42, 1], [-Math.PI / 2, 0, 0]);
      for (const [x, z, r] of [[-1.1, -.3, .3], [-.6, .55, .25], [1.25, -.55, .28], [-1.3, .45, .22]]) {
        cyl(g, r, r, .02, TT_C.lily, x, .05, z, 10);
      }
      for (const [x, z] of [[-1.1, -.3], [1.25, -.55]]) {
        for (let k = 0; k < 5; k++) { const a = k * 1.26; cone(g, .07, .18, TT_C.lotus, x + Math.cos(a) * .06, .14, z + Math.sin(a) * .06, 4, [Math.sin(a) * .5, 0, -Math.cos(a) * .5]); }
        ball(g, .05, C.gold, x, .14, z);
      }
      g.userData.tick = t => { const s = 1 + Math.sin(t * 1.7) * .05; moon.scale.set(s, 1, 1 + Math.sin(t * 1.3 + 1) * .05); };
      return g;
    },

    /* sạp Trung Thu: khung tre, mái bạt sọc đỏ vàng, nền ≈ 2×1.3, cao ≈ 2.3; goods: star|fish|mask|cake */
    stall(goods) {
      const g = new THREE.Group(), top = .72, sway = [];
      for (const x of [-.9, .9]) for (const z of [-.55, .55]) cyl(g, .05, .05, 1.95, C.bamboo, x, .97, z, 6);
      box(g, 1.9, top, .8, C.wood, 0, top / 2, .15);
      box(g, 1.92, .14, .82, C.red, 0, top - .1, .16);
      box(g, 1.8, 1.1, .08, C.woodDk, 0, 1.15, -.55);                        // vách sau treo hàng
      for (let i = 0; i < 6; i++) box(g, .36, .05, 1.5, i % 2 ? C.red : TT_C.cloth, -.9 + .36 * i, 2.02 + (i % 2) * .01, 0, [.18, 0, 0]);   // mái bạt sọc, nghiêng về trước
      const hang = (fn, x) => { const pv = new THREE.Group(); pv.position.set(x, 1.85, .5); pv.userData.live = true; g.add(pv); box(pv, .015, .16, .015, C.black, 0, -.08, 0); fn(pv); sway.push(pv); };
      if (goods === 'star') {
        [-.65, 0, .65].forEach((x, i) => hang(pv => starLantern(pv, .16, 0, -.36, 0, [TT_C.star, C.red, TT_C.star][i]), x));
        for (const x of [-.5, .1, .6]) starLantern(g, .13, x, top + .2, .25, x > 0 ? C.red : TT_C.star);
        for (const x of [-.6, 0, .6]) starLantern(g, .14, x, 1.2, -.48, x ? TT_C.star : C.red);
      } else if (goods === 'fish') {
        [-.55, .45].forEach(x => hang(pv => fishLantern(pv, .14, 0, -.36, 0), x));
        for (const x of [-.45, .45]) fishLantern(g, .11, x, top + .12, .2);
        fishLantern(g, .13, 0, 1.25, -.46);
      } else if (goods === 'mask') {
        [[-.6, 1.4, TT_C.maskA], [0, 1.4, TT_C.maskB], [.6, 1.4, TT_C.maskA], [-.3, .95, TT_C.maskB], [.3, .95, TT_C.maskA]]
          .forEach(([x, y, c]) => mask(g, .17, x, y, -.47, c));
        for (const x of [-.5, .5]) drum(g, .13, x, top + .14, .2);
        hang(pv => starLantern(pv, .14, 0, -.34, 0), 0);
      } else if (goods === 'cake') {
        for (let i = 0; i < 3; i++) cake(g, .15, .08, -.55 + i * .55, top, .2, i === 1 ? TT_C.deo : TT_C.cake);
        cake(g, .14, .07, -.27, top + .08, .2);
        for (let i = 0; i < 3; i++) {                                          // hộp bánh xếp chồng trên kệ sau
          box(g, .4, .16, .3, i % 2 ? TT_C.cloth : C.red, -.55 + i * .55, 1.0, -.35);
          box(g, .4, .16, .3, i % 2 ? C.red : TT_C.cloth, -.55 + i * .55, 1.17, -.35);
        }
        hang(pv => starLantern(pv, .14, 0, -.34, 0, C.red), -.5); hang(pv => starLantern(pv, .14, 0, -.34, 0), .5);
      }
      if (sway.length) g.userData.tick = t => sway.forEach((o, i) => { o.rotation.z = Math.sin(t * 1.7 + i) * .12; });
      return g;
    },

    /* cột đèn: cột tre, tay treo, đèn ông sao phát sáng */
    post() {
      const g = new THREE.Group();
      cyl(g, .05, .07, 2.2, C.bamboo, 0, 1.1, 0, 6);
      box(g, .5, .05, .05, C.bamboo, .2, 2.1, 0);
      starLantern(g, .18, .42, 1.72, 0);
      return g;
    },
    /* cụm 3 đèn lồng giấy hình trụ đặt dưới đất (đỏ, vàng, hồng), cao ≈ .5 */
    groundLanterns() {
      const g = new THREE.Group();
      [[0, 0, C.red, .5], [.32, .12, TT_C.star, .4], [-.18, .3, TT_C.sash, .36]].forEach(([x, z, c, h]) => {
        cyl(g, .13, .13, h, GLOW(c, .8), x, h / 2 + .02, z, 8);
        for (const y of [.02, h + .02]) cyl(g, .14, .14, .04, C.woodDk, x, y, z, 8);
      });
      return g;
    },
    /* cây bưởi: tán tròn xanh đậm lấm tấm quả bưởi, cao ≈ 2.6 */
    pomeloTree() {
      const g = new THREE.Group();
      cyl(g, .1, .15, 1.1, C.woodDk, 0, .55, 0, 6);
      blob(g, .95, C.greenDk, 0, 1.7, 0, [1, .85, 1]);
      blob(g, .6, C.green, .3, 2.25, .1);
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; ball(g, .14, TT_C.pomelo, Math.cos(a) * .85, 1.35 + (i % 3) * .22, Math.sin(a) * .7); }
      return g;
    },

    /* ── nhân vật, cao ≈ TK_MAN (thỏ ≈ 1.05 cả tai) ── */
    /* Chị Hằng: váy dài trắng hồng, dải lụa hồng, tóc đen búi hai bên cài trâm vàng, đứng trên đám mây nhỏ */
    hang() {
      const g = new THREE.Group();
      for (let i = 0; i < 6; i++) { const a = i * 1.05; blob(g, .17, GLOW(0xffffff, .25), Math.cos(a) * .3, .08, Math.sin(a) * .22, [1, .6, 1]); }
      blob(g, .2, GLOW(0xffffff, .25), 0, .12, 0, [1.3, .6, 1]);
      cone(g, .36, .78, TT_C.dress, 0, .55, 0, 10);                           // váy dài
      cyl(g, .15, .19, .3, TT_C.dress, 0, .82, 0, 8);
      cyl(g, .2, .2, .06, TT_C.sash, 0, .72, 0, 8);                            // thắt lưng lụa
      for (const s of [-1, 1]) {
        cyl(g, .06, .13, .38, TT_C.dress, s * .22, .76, .03, 6, [.35, 0, s * .45]);   // tay áo rộng
        ball(g, .05, C.skin, s * .3, .6, .14);
        box(g, .05, .7, .02, TT_C.sash, s * .38, .55, -.05, [0, 0, s * .25]);  // dải lụa bay hai bên
      }
      ball(g, .23, C.skin, 0, 1.08, 0);
      ball(g, .25, TT_C.hair, 0, 1.13, -.05, [1, .95, .95]);
      ball(g, .14, TT_C.hair, 0, .95, -.2, [1, 1.7, .7]);                       // tóc dài sau lưng
      for (const s of [-1, 1]) {
        ball(g, .1, TT_C.hair, s * .19, 1.3, -.03);                             // búi tóc
        cyl(g, .012, .012, .22, C.gold, s * .19, 1.36, -.03, 4, [0, 0, s * .8]); // trâm vàng
        ball(g, .028, C.black, s * .08, 1.07, .21);
        ball(g, .04, C.pink, s * .14, 1.0, .18);
      }
      ball(g, .035, C.gold, 0, 1.22, .2);                                        // hoa vàng trên trán
      return lit(g, .55);
    },
    /* Chú Cuội: áo nâu, quần đen xắn gối, khăn quấn đầu, cười tươi, vác bó củi sau lưng */
    cuoi() {
      const g = new THREE.Group();
      for (const s of [-1, 1]) {
        ball(g, .07, C.skin, s * .1, .04, .04, [1, .6, 1.4]);
        cyl(g, .06, .06, .22, C.skin, s * .1, .17, 0, 6);
        cyl(g, .085, .08, .2, TT_C.pants, s * .1, .36, 0, 6);
      }
      cyl(g, .2, .24, .46, TT_C.shirtBrown, 0, .66, 0, 8);
      cyl(g, .25, .25, .06, C.woodDk, 0, .48, 0, 8);
      for (const s of [-1, 1]) {
        cyl(g, .06, .07, .34, TT_C.shirtBrown, s * .27, .72, .02, 6, [0, 0, s * .4]);
        ball(g, .055, C.skin, s * .33, .56, .04);
      }
      ball(g, .24, C.skin, 0, 1.08, 0);
      for (const s of [-1, 1]) { ball(g, .03, C.black, s * .08, 1.12, .21); ball(g, .045, C.pink, s * .14, 1.03, .18); }
      box(g, .16, .04, .03, 0x7a2e2e, 0, .99, .22);                              // miệng cười
      cyl(g, .25, .25, .12, TT_C.turban, 0, 1.24, -.01, 10);                     // khăn quấn
      cyl(g, .19, .23, .08, TT_C.turban, 0, 1.33, -.01, 10);
      /* bó củi sau lưng, buộc dây */
      const wood = new THREE.Group(); wood.position.set(0, .82, -.3); wood.rotation.z = .25; g.add(wood);
      for (const [x, z] of [[-.06, 0], [.06, 0], [0, -.08], [-.1, -.08], [.1, -.08]]) cyl(wood, .04, .04, .72, TT_C.bark, x, 0, z, 5);
      cyl(wood, .17, .17, .04, C.straw, 0, .15, -.04, 8); cyl(wood, .17, .17, .04, C.straw, 0, -.15, -.04, 8);
      return lit(g, .25);
    },
    /* Thỏ Ngọc: thỏ trắng chibi, tai dài trong hồng, nơ đỏ, cầm chày giã cạnh cối nhỏ */
    rabbit() {
      const g = new THREE.Group();
      for (const s of [-1, 1]) ball(g, .1, TT_C.rabbit, s * .12, .06, .08, [1, .6, 1.5]);
      ball(g, .25, TT_C.rabbit, 0, .3, 0, [1, 1.05, .95]);
      ball(g, .08, TT_C.rabbit, 0, .25, -.25);                                   // đuôi bông
      ball(g, .23, TT_C.rabbit, 0, .66, .04);
      for (const s of [-1, 1]) {
        const ear = new THREE.Group(); ear.position.set(s * .1, .84, .0); ear.rotation.z = -s * .2; g.add(ear);
        ball(ear, .07, TT_C.rabbit, 0, .17, 0, [1, 2.8, .7]);
        ball(ear, .045, TT_C.rabbitIn, 0, .17, .035, [1, 2.6, .4]);
        ball(g, .03, C.black, s * .08, .69, .23);
        ball(g, .04, C.pink, s * .13, .62, .2);
        ball(g, .06, TT_C.rabbit, s * .2, .36, .17);                               // tay
      }
      ball(g, .03, C.pink, 0, .64, .26);
      for (const s of [-1, 1]) ball(g, .05, C.red, s * .06, .47, .2, [1, .7, .6]);   // nơ đỏ
      ball(g, .025, C.red, 0, .47, .22);
      cyl(g, .13, .1, .2, TT_C.bark, .34, .1, .22, 8);                           // cối giã thuốc
      cyl(g, .1, .1, .02, 0x3a2a1e, .34, .2, .22, 8);
      cyl(g, .025, .025, .42, C.wood, .3, .36, .2, 5, [0, 0, .35]);              // chày
      return lit(g, .55);
    },
    /* Bác làm đèn: tóc bạc, kính tròn, áo xanh, tạp dề nâu, cầm đèn ông sao phát sáng */
    maker() {
      const g = new THREE.Group();
      for (const s of [-1, 1]) box(g, .12, .07, .2, C.black, s * .09, .035, .03);
      cyl(g, .16, .16, .34, TT_C.pants, 0, .22, 0, 8);
      cyl(g, .2, .25, .5, TT_C.shirtBlue, 0, .62, 0, 8);
      box(g, .32, .5, .04, TT_C.apron, 0, .5, .22);                              // tạp dề
      for (const s of [-1, 1]) {
        cyl(g, .06, .07, .34, TT_C.shirtBlue, s * .26, .7, .03, 6, [0, 0, s * .35]);
        ball(g, .055, C.skin, s * .31, .54, .06);
      }
      ball(g, .24, C.skin, 0, 1.08, 0);
      ball(g, .24, TT_C.grey, 0, 1.15, -.06, [1, .8, .95]);                     // tóc bạc
      for (const s of [-1, 1]) {
        mesh(g, G('TorusGeometry', .06, .012, 4, 10), C.black, s * .09, 1.1, .22);   // kính tròn
        ball(g, .022, C.black, s * .09, 1.1, .22);
        ball(g, .04, C.pink, s * .15, 1.0, .18);
      }
      box(g, .06, .012, .012, C.black, 0, 1.1, .23);
      ball(g, .12, TT_C.grey, 0, .97, .17, [1, .4, .6]);                         // ria bạc
      /* đèn ông sao trên cán tre, cử động nhẹ */
      cyl(g, .018, .018, .8, C.bamboo, .36, .85, .1, 5, [0, 0, -.25]);
      const lamp = new THREE.Group(); lamp.position.set(.48, 1.28, .1); lamp.userData.live = true; g.add(lamp);
      starLantern(lamp, .17, 0, -.15, 0);
      g.userData.tick = t => { lamp.rotation.z = Math.sin(t * 2) * .15; };
      return g;
    },

    /* ── đồ để tìm, cao ≈ .4–.7 ── */
    item(id) {
      const g = new THREE.Group();
      if (id === 'star') {                                                     // đèn ông sao có cán
        starLantern(g, .2, 0, .42, 0);
        cyl(g, .015, .015, .5, C.bamboo, .1, .25, -.03, 5, [0, 0, -.2]);
      } else if (id === 'cake') {                                              // hai bánh nướng trên đĩa vàng
        cyl(g, .32, .26, .05, C.gold, 0, .025, 0, 12);
        cake(g, .24, .14, 0, .05, 0);
        cake(g, .17, .11, .02, .21, .02, TT_C.deo);
      } else if (id === 'mask') {                                              // mặt nạ có que cầm
        cyl(g, .018, .018, .3, C.wood, 0, .15, 0, 5);
        mask(g, .24, 0, .48, 0, TT_C.maskA);
      } else if (id === 'pomelo') {
        pomelo(g, .24, 0, 0, 0);
      } else if (id === 'drum') {                                              // trống con và đôi dùi
        drum(g, .22, 0, .26, 0);
        for (const s of [-1, 1]) cyl(g, .018, .018, .36, C.wood, s * .16, .5, .1, 5, [0, 0, s * .6]);
      }
      return lit(g, .4);
    }
  });
  return kit;
}
