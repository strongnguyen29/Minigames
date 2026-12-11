/* Làng Noel giấy: bố cục thị trấn (quảng trường, 4 phố dài, 2 vòng ngõ), lô nhà, khu dựng dần, nhân vật và chỗ giấu.
   Dữ liệu thuần, tất định. Đơn vị theo bản thử (docs/superpowers/mockups/noel-spike-scene.js): búp bê cao ~5,1.
   Trục x sang đông, z về nam. Yaw camera: 0 nhìn về bắc (−z), −90 đông, 90 tây, 180 nam. */
const XMAS_ROAD = 2.1, XMAS_LANE = 1.0, XMAS_RINGS = [28, 84];
const XMAS_PAPER_BOUND = { x0: -176, x1: 176, z0: -186, z1: 114 };
const XMAS_POND = { x: 152, z: 0, rx: 8.5, rz: 6.5 };
/* 4 phố từ mép quảng trường; half: lòng phố + sân trước nhà (nhà phố cách trục 7,8) */
const XMAS_ROADS = [
  { id: 'n', yaw: 0, x0: 0, z0: -9, x1: 0, z1: -158, half: 5.5 },
  { id: 'e', yaw: -90, x0: 9, z0: 0, x1: 140, z1: 0, half: 5.5 },
  { id: 'w', yaw: 90, x0: -9, z0: 0, x1: -152, z1: 0, half: 5.5 },
  { id: 's', yaw: 180, x0: 0, z0: 9, x1: 0, z1: 100, half: 5.5 }
];

/* ---- lô: mốc cố định + nhà và sạp nối nhau dọc phố ---- */
const XMAS_LOTS = (() => {
  let s = 20261224 >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
  const between = (a, b) => a + rnd() * (b - a);
  const lots = [];
  const R2 = Math.PI / 2;
  /* hình chữ nhật trục thẳng (mọi lô quay theo bội số 90°) */
  const box = o => { const t = Math.abs(Math.sin(o.yaw)) > .5, hw = (t ? o.d : o.w) / 2, hd = (t ? o.w : o.d) / 2; return [o.x - hw, o.x + hw, o.z - hd, o.z + hd] };
  const clear = o => { const a = box(o); return lots.every(q => { if (q.walk) return true; const b = box(q); return a[1] + .5 <= b[0] || b[1] + .5 <= a[0] || a[3] + .5 <= b[2] || b[3] + .5 <= a[2] }) };
  const add = o => { lots.push(Object.assign({ yaw: 0, seed: lots.length * 31 + 7 }, o)); };

  /* mốc cố định */
  add({ id: 'workshop', kind: 'landmark', street: 'n', x: -8, z: -17, w: 7.6, d: 5.2, yaw: R2 });
  add({ id: 'post', kind: 'landmark', street: 'n', x: 8, z: -17, w: 7, d: 5, yaw: -R2 });
  add({ id: 'santa-house', kind: 'landmark', street: 'n', x: 0, z: -165, w: 10, d: 6.4, yaw: 0 });
  add({ id: 'bakery', kind: 'landmark', street: 'e', x: 36, z: -7.5, w: 7, d: 5, yaw: 0 });
  [[14, -5.2], [21, -5.2], [14, 5.4], [21, 5.4]].forEach(([x, z], i) => add({ id: 'stall-e' + i, kind: 'stall', street: 'e', x, z, w: 4.6, d: 2, yaw: z < 0 ? 0 : Math.PI }));
  add({ id: 'pond', kind: 'landmark', street: 'e', x: XMAS_POND.x, z: XMAS_POND.z, w: XMAS_POND.rx * 2, d: XMAS_POND.rz * 2, yaw: 0 });
  add({ id: 'stable', kind: 'landmark', street: 'w', x: -17, z: -8, w: 7.6, d: 5, yaw: 0 });
  add({ id: 'hill', kind: 'landmark', street: 'w', x: -162, z: -2, w: 10, d: 14, yaw: 0 });
  add({ id: 'gate', kind: 'landmark', street: 's', x: 0, z: 97, w: 9.6, d: 1, yaw: 0, walk: true });   // cổng: bé đi qua được

  /* nhà và sạp dọc phố, chừa chỗ ngõ cắt ngang; mỗi phố một tỉ lệ sạp */
  const THEME = { n: .1, e: .5, w: .1, s: .1 };
  for (const r of XMAS_ROADS) {
    const L = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), ux = (r.x1 - r.x0) / L, uz = (r.z1 - r.z0) / L;
    for (let d = 4; d < L - 10; d += 9) {
      const fromC = 9 + d;
      if (XMAS_RINGS.some(R => Math.abs(fromC - R) < 6.5)) continue;
      for (const sd of [-1, 1]) {
        const u = rnd(), pick = rnd(), w = between(5.6, 7.4), wallH = between(3.6, 4.8), chimney = rnd() < .6;
        if (u >= .95) continue;
        const stall = u < THEME[r.id], off = stall ? XMAS_ROAD + 3 : 7.8;
        const x = r.x0 + ux * d - uz * sd * off, z = r.z0 + uz * d + ux * sd * off;
        /* mặt nhà quay ra phố: phố Bắc/Nam nhà quay ngang, phố Đông/Tây nhà bên bắc quay xuống, bên nam quay lên */
        const yaw = Math.abs(x) < Math.abs(z) ? (x < 0 ? R2 : -R2) : (z < 0 ? 0 : Math.PI);
        const o = stall ? { kind: 'stall', w: 4.6, d: 2, goods: Math.floor(pick * 3) } : { kind: 'house', w, d: 4.6, wallH, chimney, roof: Math.floor(pick * 6) };
        Object.assign(o, { id: `${r.id}${Math.round(d)}${sd < 0 ? 'a' : 'b'}`, street: r.id, x: +x.toFixed(2), z: +z.toFixed(2), yaw });
        if (clear(o)) add(o);
      }
    }
  }
  return lots;
})();

/* ---- khu dựng dần: quảng trường, mỗi phố 4 đoạn, rừng chia ô 48×48 ---- */
const XMAS_ZONES = (() => {
  const B = XMAS_PAPER_BOUND, zones = [{ id: 'plaza', x0: -24, x1: 24, z0: -24, z1: 24 }];
  const cut = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  const n = cut(-24, B.z0, 4), e = cut(24, B.x1, 4), w = cut(-24, B.x0, 4), s = cut(24, B.z1, 4);
  for (let i = 0; i < 4; i++) {
    zones.push({ id: 'n' + (i + 1), x0: -40, x1: 40, z0: n[i + 1], z1: n[i] });
    zones.push({ id: 'e' + (i + 1), x0: e[i], x1: e[i + 1], z0: -40, z1: 40 });
    zones.push({ id: 'w' + (i + 1), x0: w[i + 1], x1: w[i], z0: -40, z1: 40 });
    zones.push({ id: 's' + (i + 1), x0: -40, x1: 40, z0: s[i], z1: s[i + 1] });
  }
  const inside = (x, z) => zones.some(q => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);
  for (let i = 0, x0 = B.x0; x0 < B.x1; i++, x0 += 48) for (let j = 0, z0 = B.z0; z0 < B.z1; j++, z0 += 48) {
    const x1 = Math.min(B.x1, x0 + 48), z1 = Math.min(B.z1, z0 + 48);
    const pts = [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]];
    if (!pts.every(([x, z]) => inside(x, z))) zones.push({ id: `f${i}_${j}`, x0, x1, z0, z1, forest: true });
  }
  return zones;
})();
/* khu chứa một điểm: khu đầu tiên trong danh sách (quảng trường, phố, rồi rừng) */
function xmasZoneOf(x, z) {
  const q = XMAS_ZONES.find(q => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);
  return q ? q.id : null;
}
XMAS_LOTS.forEach(o => { o.zone = xmasZoneOf(o.x, o.z) });

/* ---- định nghĩa thị trấn cho townMake ---- */
const XMAS_TOWN_DEF = {
  plaza: { x: 0, z: 0, r: 9, hub: 2.6 },   // hub: gốc cây thông lớn giữa quảng trường
  roads: XMAS_ROADS,
  lanes: XMAS_RINGS.flatMap((R, k) => [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([sx, sz], q) => {
    const n = Math.round(R / 4);
    return { id: `r${k}q${q}`, half: 1.6, pts: Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI / 2;
      return [+(sx * R * Math.sin(t)).toFixed(3), +(sz * R * Math.cos(t)).toFixed(3)] }) };
  })),
  lots: XMAS_LOTS.filter(o => !o.walk).map(({ x, z, w, d, yaw }) => ({ x, z, w, d, yaw })),
  enter: 5
};
const XMAS_TOWN = townMake(XMAS_TOWN_DEF);

/* ---- nhân vật chính, chỗ xuất hiện, 14 chỗ giấu ----
   meet: chỗ bé đứng nói chuyện, bên cạnh nhân vật (không đứng chắn giữa camera và nhân vật) */
const XMAS_PAPER_MAP = {
  start: { x: 0, z: 11 },
  npcs: {
    santa: { x: 3, z: -152, r: 1.2, meet: { x: -1, z: -151 } },
    snowman: { x: 138, z: 5, r: 1.2, meet: { x: 138, z: 1 } },
    reindeer: { x: -144, z: 5, r: 1.2, meet: { x: -144, z: 1 } },
    nutcracker: { x: 3.4, z: 92, r: 1.2, meet: { x: -.6, z: 92 } }
  },
  spots: [{ x: -2, z: -60 }, { x: 2, z: -100 }, { x: -2, z: -135 },
    { x: 60, z: -2 }, { x: 95, z: 2 }, { x: 120, z: -2 },
    { x: -60, z: 2 }, { x: -100, z: -2 }, { x: -130, z: 2 },
    { x: -2, z: 55 }, { x: 2, z: 80 },
    { x: -5, z: -6 },
    { x: 19.8, z: -19.8 }, { x: -19.8, z: 19.8 }]
};
