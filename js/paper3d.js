/* Lõi thế giới giấy pop-up (làng Noel giấy), dùng kit papercraft (MIT) trong js/vendor/papercraft/.
   Script cổ điển: chỉ chạm tới three và kit bên trong hàm (import() động), nên nạp vào node vẫn được.
   Đơn vị theo bản thử: búp bê cao ~5,1. Yaw camera tính bằng độ: 0 nhìn về −z, −90 về đông, 90 về tây, 180 về nam. */
const PC_SPEED = 5.5;        // tốc độ đi (đơn vị/giây): đi hết phố dài nhất ~27 giây
const PC_PICK_R = 2;         // bán kính nhặt đồ
const PC_PITCH = 47;         // góc nhìn xuống (độ)
const PC_DIST = 56;          // khoảng cách camera tới điểm nhìn
const PC_FOV = 40;
const PC_TURN_S = 1;         // thời gian xoay camera khi đổi phố (giây, ease-out)
const PC_BUILD_MS = 25000;   // hạn màn chờ làng giấy, tính cả lần đầu tải bộ kit (mạng chậm ~8 s); máy yếu do pcQuality + tự hạ chất lượng lo
const PC_NEAR = 45, PC_FAR = 100;   // dựng khu cách bé ≤ PC_NEAR, bỏ khu đã dựng cách > PC_FAR

/* mức chất lượng: low cho máy tính bảng Android tầm trung, iPhone, iPad cũ; high cho máy tính, iPad chip M */
const PC_LEVELS = {
  low: { dpr: 1.25, shadow: 1024, lens: { focusBand: .5, maxBlur: 4, taps: 16 }, print: .7, snow: 60, puffs: 'near' },
  high: { dpr: 2, shadow: 2048, lens: { focusBand: .42, maxBlur: 9 }, print: 1, snow: 140, puffs: 'all' }
};

function pcQuality({ webgl2, deviceMemory, touch, forced } = {}) {
  if (forced === 'low' || forced === 'high') return forced;
  if (!webgl2 || (deviceMemory != null && deviceMemory <= 2)) return 'off';
  return touch ? 'low' : 'high';
}

/* thông tin máy từ trình duyệt (không test trong node) */
function pcProbe() {
  let webgl2 = false;
  try { webgl2 = !!document.createElement('canvas').getContext('webgl2') } catch (e) {}
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
  const forced = new URLSearchParams(location.search).get('pq');
  return { webgl2, deviceMemory: nav.deviceMemory, touch, forced };
}

/* xoay yaw (độ) về đích theo cung ngắn: ease-out, có giới hạn tốc độ để đổi đích giữa chừng không giật.
   Tốc độ tối đa 540°/s (= 3 lần 180°/giây), còn lệch < 0,1° thì trả đúng đích */
function pcYawStep(cur, goal, dt) {
  const diff = ((goal - cur + 540) % 360) - 180;
  if (Math.abs(diff) < .1) return goal;
  const step = Math.sign(diff) * Math.min(Math.abs(diff) * (1 - Math.exp(-7 * dt)), 540 * dt);
  const next = cur + step;
  return next > 180 ? next - 360 : next <= -180 ? next + 360 : next;
}

/* khoảng cách từ điểm tới hình chữ nhật khu */
const pcZoneDist = (q, x, z) => Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1));
/* khu cần dựng (gần trước) và khu nên bỏ; giữa near và far thì giữ nguyên để không dựng/bỏ qua lại */
function pcZonePlan(zones, x, z, built, near = PC_NEAR, far = PC_FAR) {
  const has = id => (built instanceof Set ? built.has(id) : built.includes(id));
  const build = zones.filter(q => !has(q.id) && pcZoneDist(q, x, z) <= near)
    .sort((a, b) => pcZoneDist(a, x, z) - pcZoneDist(b, x, z)).map(q => q.id);
  const drop = zones.filter(q => has(q.id) && pcZoneDist(q, x, z) > far).map(q => q.id);
  return { build, drop };
}

/* nạp three và kit (nhớ kết quả; nạp lỗi thì quên để lần sau thử lại) */
let _pcLib = null;
function pcLoad() {
  if (!_pcLib) _pcLib = Promise.all([import('three'), import('papercraft/lib/paperkit-2d.js'), import('papercraft/lib/paperkit-3d.js'),
    import('papercraft/lib/paper-motion.js'), import('papercraft/lib/paper-life.js'),
    import('papercraft/examples/countryside.js'), import('papercraft/examples/built-ground.js')])
    .then(([THREE, P2, P3, motion, life, EX, BG]) => ({ THREE, P2, P3, motion, life, EX, BG }))
    .catch(e => { _pcLib = null; throw e });
  return _pcLib;
}

/* ===================== Thế giới giấy =====================
   pcCreate(canvas, opts) → Promise<world>, cùng giao diện với w3Create (js/world3d.js) để js/village-ui.js dùng chung:
   THREE, camera, obstacles, player, npc, pickup, onTap, onPickup, onFrame, walkTo, dispose.
   opts = {town (townMake), zones [{id,x0,z0,x1,z1}], quality 'low'|'high', start {x,z}, sky, stock, ground,
           light {key, fill, leak}, buildZone: async (w, zone) => void}
   Riêng cho thế giới giấy (dùng trong buildZone):
     w.K: module kit {THREE, P2, P3, motion, life, EX (examples/countryside.js), BG (examples/built-ground.js)}; w.Q: mức chất lượng (PC_LEVELS); w.paper: giấy dùng chung
     w.card(pts, paint, o) → tấm giấy in (makeCard); w.put(node, {x, z, yaw, solid, sway, occlude, height}) → bản lề pop-up
       (yaw null: tấm giấy quay về phía camera, quay theo khi camera đổi hướng)
     w.stamp(key, make) → bản sao của món in sẵn (make chạy một lần cho mỗi key; khu bị dỡ không giải phóng hình dùng chung)
     w.ground(rect, draw, {ppu}): in nền giấy cho một khu (draw nhận bộ công cụ vẽ: g, X, Z, ppu, rnd, washes, torn, bandOf, line, water, drifts)
     w.lamp(x, y, z, k), w.glow(group), w.chimney(top): khói cho ống khói (top = userData.chimneyTop của nhà hộp: {object, offset});
       khói chỉ bay ở các ống khói gần bé nhất (PC_SMOKE[mức puffs] chỗ)
     w.yield(): nhường khung hình khi dựng lâu (gọi thường xuyên trong buildZone); thế giới đã giải phóng thì ném PC_GONE
     w.ready: Promise, xong khi các khu quanh chỗ xuất hiện đã dựng; w.lift(on): hộp thoại mở thì đẩy góc nhìn
     w.debug: {yaw(), zone(), fps(), built()} */
const PC_GONE = { gone: true };   // ném ra khi thế giới đã bị giải phóng giữa lúc dựng
const PC_HERO_H = 5.1;           // chiều cao búp bê (đơn vị thế giới)
const PC_AHEAD = 16;
const PC_SMOKE = { near: 4, all: 12 };   // số ống khói có khói cùng lúc theo PC_LEVELS[...].puffs             // camera nhìn trước mặt bé một đoạn theo hướng phố (bé ở nửa dưới màn hình)

async function pcCreate(canvas, opts) {
  const K = await pcLoad();
  const { THREE, P2, P3, life: LIFE } = K;
  const Q = PC_LEVELS[opts.quality === 'high' ? 'high' : 'low'];
  const town = opts.town, zones = opts.zones || [];
  const DEG = Math.PI / 180;
  let dead = false;

  /* ---- renderer, giấy, đèn, ống kính ---- */
  canvas.style.touchAction = 'none';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.dpr));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(opts.sky || '#e6ebf2');
  P3.setPrintScale(Q.print);
  const paper = P3.paperTextures(renderer, { color: opts.stock || '#eef1f6', seed: 4, unitsPerTile: 5, fibres: 1.5, mottle: .08, normalStrength: 3 });
  const camera = new THREE.PerspectiveCamera(26, 1, 5, 600);
  const target = new THREE.Vector3(opts.start ? opts.start.x : 0, 1.5, opts.start ? opts.start.z : 0);
  const Lt = Object.assign({ key: '#fbf0e0', fill: '#a4bbe0', leak: '#6c84b0' }, opts.light);
  const KEY_DIR = [-.8, .95, .55], FILL_DIR = [.45, .5, 1];
  const lights = P3.paperLights(scene, { key: Lt.key, keyIntensity: 3, keyDir: KEY_DIR, fill: Lt.fill, fillIntensity: .8, fillDir: FILL_DIR,
    sky: '#fff0da', ground: opts.ground || '#e4eaf1', skyIntensity: .42, target: target.clone(), shadowExtent: 50, mapSize: Q.shadow, distance: 100 });
  P3.PAPER_LIGHT.leak.value.set(Lt.leak);
  P3.enableSoftShadows(lights.key, { softness: .26, maxPenumbra: 1.4 });
  let post = new P3.PaperPost(renderer, scene, camera, { haze: '#d8bf8e', hazeStart: 34, hazeEnd: 95, hazeAmount: .3, focusBand: .3, ramp: .3, maxBlur: 18,
    tint: [1.03, .985, .98], saturation: .96, greenDesat: .3, exposure: .82, contrast: 1.18, vignette: .03, ...Q.lens });
  /* nền giấy trơn trải rộng dưới mọi khu */
  const farMap = paper.map.clone(); farMap.repeat.set(160, 160); farMap.needsUpdate = true;
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), P3.paperMaterial({ color: opts.ground || '#e4eaf1', map: farMap }));
  beyond.rotation.x = -Math.PI / 2; beyond.position.set(target.x, -.02, target.z); beyond.receiveShadow = true; scene.add(beyond);

  /* ---- camera theo phố ---- */
  let zoneId = town ? town.camZone(target.x, target.z, null) : null;
  let yaw = town ? town.yawOf(zoneId) : 0, ahead = PC_AHEAD, lifted = false;
  const look = target.clone();
  function aspectFov(a) {   // giữ ống kính theo cạnh ngắn như kit: khung hẹp hơn 16:9 thì mở rộng góc dọc
    const REF = 16 / 9; if (a >= REF) return 26;
    return Math.min(60, 2 * Math.atan(Math.tan(13 * DEG) * REF / a) / DEG);
  }
  const rotY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
  let lightYaw = NaN;
  function placeCamera(k) {
    const yr = yaw * DEG, fx = -Math.sin(yr), fz = -Math.cos(yr);   // hướng nhìn trên mặt đất
    const px = player ? player.x : target.x, pz = player ? player.z : target.z;
    const gx = px + fx * ahead, gz = pz + fz * ahead;
    look.x += (gx - look.x) * k; look.z += (gz - look.z) * k; look.y = 1.5;
    const pr = PC_PITCH * DEG, d = PC_DIST * (camera.aspect < 1 ? 1.25 : 1);
    camera.position.set(look.x - fx * d * Math.cos(pr), look.y + d * Math.sin(pr), look.z - fz * d * Math.cos(pr));
    camera.lookAt(look);
    /* đèn chính và đèn phụ xoay cùng camera, bóng đổ sang bên và ra sau như ảnh bản thử */
    if (!(Math.abs(yaw - lightYaw) <= .2)) {   // lightYaw ban đầu NaN: lần đầu luôn đặt đèn
      lightYaw = yaw;
      for (const [L, dir] of [[lights.key, KEY_DIR], [lights.fill, FILL_DIR]]) {
        const v = new THREE.Vector3(...rotY(dir, yr)).normalize();
        L.position.copy(L.target.position).addScaledVector(v, 100);
      }
    }
    P3.fitShadow(lights, look);
    beyond.position.x = look.x; beyond.position.z = look.z;
  }
  function resize() {
    const w = canvas.clientWidth || canvas.width || 1, h = canvas.clientHeight || canvas.height || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = aspectFov(camera.aspect); camera.updateProjectionMatrix();
    if (post) post.setSize(w, h);
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(canvas); else window.addEventListener('resize', resize);

  /* ---- khu, bản lề, tấm giấy ---- */
  const built = new Map();      // id → {group, hinges, facers, chimneys}
  let cur = null;               // khu đang dựng (put/ground đặt vào đây)
  const facers = [];            // {h, jit}: tấm giấy quay theo camera
  const live = [];              // bản lề đang chuyển động
  const occluders = [];         // nhà có thể che bé
  const lamps = [], glowers = [], chimneys = [];
  let seedN = 1;
  const lean = P2.rng(7), turn = P2.rng(11);
  function card(pts, paint, o = {}) {
    const scale = o.scale || 1, sharp = o.sharp != null ? o.sharp : Q.print >= 1 ? 1 : 0;
    return P3.makeCard(pts, { paint, paper, seed: seedN++, thickness: .08, edgeWidth: .08 / scale, pxPerUnit: (sharp ? 40 : 28) * (o.res || 1) / scale,
      effects: sharp, holes: o.holes || null, back: o.back || 'kraft' });
  }
  function put(node, { x = 0, z = 0, yaw: y = null, solid = 0, sway = 0, occlude = false, height = null, scale = null, rest = null } = {}) {
    if (dead || !cur) return null;
    if (scale) node.scale.setScalar(scale);
    let hgt = height;
    if (hgt == null) { const b = new THREE.Box3().setFromObject(node); hgt = b.isEmpty() ? 1 : b.max.y - b.min.y; }
    const face = y == null, jit = face ? (turn() - .5) * 2 * 14 * DEG : 0;
    const h = P3.hinge(node, { at: new THREE.Vector3(x, .02, z), yaw: face ? yaw * DEG + jit : y, open: 0, size: Math.min(1, hgt / 12),
      rest: rest != null ? rest : (lean() - .5) * .07 });
    node.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } });
    h.swayAmp = sway; h.x = x; h.z = z;
    cur.group.add(h.group); cur.hinges.push(h);
    if (face) { const f = { h, jit }; facers.push(f); cur.facers.push(f) }
    if (occlude) { const oc = { group: h.group, x, z, faded: false }; occluders.push(oc); cur.occluders.push(oc) }
    if (solid) obstacles.push({ x, z, r: solid, zone: cur.id });
    return h;
  }
  /* in nền giấy cho một khu (như printGround của kit, nhưng theo từng ô để canvas nhỏ) */
  function ground(rect, draw, { ppu = Q.print >= 1 ? 16 : 10, seed = 20 } = {}) {
    if (dead || !cur) return null;
    const gw = rect.x1 - rect.x0, gd = rect.z1 - rect.z0;
    const maxPx = Q.print >= 1 ? 4096 : 2048, k = Math.min(1, maxPx / Math.max(gw * ppu, gd * ppu));
    const W = Math.round(gw * ppu), H = Math.round(gd * ppu), rnd = P2.rng(seed + Math.round(rect.x0 * 7 + rect.z0 * 13));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    const X = x => (x - rect.x0) * ppu, Z = z => (z - rect.z0) * ppu, dens = gw * gd / (352 * 300);
    const washes = (cols, { scales = [[60, 180, 460, .3], [200, 50, 150, .2], [700, 10, 34, .12]] } = {}) => {
      for (const [n0, r0, r1, a] of scales) for (let i = 0, n = Math.round(n0 * dens * 22 * 22 / (ppu * ppu) * (ppu / 22) ** 2); i < n; i++) {
        const x = rnd() * W, y = rnd() * H, r = (r0 + rnd() * (r1 - r0)) * ppu / 22, col = cols[Math.floor(rnd() * cols.length)];
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, P2.rgba(col, a * .6)); gr.addColorStop(.78, P2.rgba(col, a)); gr.addColorStop(.9, P2.rgba(P2.shade(col, -.15), a * 1.2)); gr.addColorStop(1, P2.rgba(col, 0));
        g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    };
    const path = pts => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); };
    const torn = (pts, fill, fringe = 'rgba(255,248,230,0.7)') => {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / .18));
        for (let q = 0; q < n; q++) { const t = q / n, j = (rnd() - .5) * .12 + Math.sin((x0 + z0 + t * L) * 1.7) * .05; out.push([x0 + (x1 - x0) * t + j, z0 + (z1 - z0) * t + j]); }
      }
      path(out); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = fringe; g.lineWidth = .15 * ppu; g.stroke();
    };
    const bandOf = (pts, half) => {
      const Lf = [], Rt = [];
      pts.forEach(([x, z], i) => {
        const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], tx = bx - ax, tz = bz - az, n = Math.hypot(tx, tz) || 1;
        Lf.push([x - tz / n * half, z + tx / n * half]); Rt.push([x + tz / n * half, z - tx / n * half]);
      });
      return [...Lf, ...Rt.reverse()];
    };
    const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w * ppu; g.lineCap = 'round'; g.lineJoin = 'round'; path(pts); g.stroke(); };
    const inside = (x, z, poly) => { let q = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) q = !q; } return q; };
    const water = (pts, { colors = ['#8fa7ad', '#6d8a92'], rim = '#e8e2d4', markColor = 'rgba(250,244,228,0.8)' } = {}) => {
      let cx = 0, cz = 0; for (const [x, z] of pts) { cx += x / pts.length; cz += z / pts.length; }
      const about = q => pts.map(([x, z]) => [cx + (x - cx) * q, cz + (z - cz) * q]);
      if (rim) torn(about(1.07), rim);
      torn(pts, colors[0]); if (colors[1]) torn(about(.62), P2.rgba(colors[1], .55));
      let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
      for (const [x, z] of pts) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); }
      g.lineCap = 'round';
      for (let q = 0, N = Math.round((bx1 - bx0) * (bz1 - bz0) * .35); q < N; q++) {   // vết nứt trên băng
        const x = bx0 + rnd() * (bx1 - bx0), z = bz0 + rnd() * (bz1 - bz0);
        if (!inside(x, z, about(.9))) continue;
        g.strokeStyle = markColor; g.lineWidth = .05 * ppu; g.beginPath();
        let px = x, pz = z; g.moveTo(X(px), Z(pz)); for (let s = 0; s < 4; s++) { px += (rnd() - .5) * 1.6; pz += (rnd() - .5) * 1.6; g.lineTo(X(px), Z(pz)); }
        g.stroke();
      }
    };
    const drifts = (fn, { n = 9000, inn = .5, out = .005, threshold = .68 } = {}) => {
      const mask = P2.tileNoise(256, 9, rnd), at = (x, y) => mask[(Math.floor(y / H * 256) & 255) * 256 + (Math.floor(x / W * 256) & 255)];
      for (let q = 0, N = Math.round(n * dens); q < N; q++) { const x = rnd() * W, y = rnd() * H; if (rnd() > (at(x, y) > threshold ? inn : out)) continue; fn(x, y); }
    };
    g.fillStyle = opts.ground || '#e4eaf1'; g.fillRect(0, 0, W, H);
    draw({ g, W, H, ppu, X, Z, rnd, rect, washes, torn, bandOf, line, water, drifts, P2 });
    g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(paper.sheet, 'repeat'); g.fillRect(0, 0, W, H);
    /* khu chồng lên khu đứng trước trong danh sách: phần chồng thuộc khu trước (như xmasZoneOf), khoét đi để nền không đè nhau */
    let holes = false;
    for (const q of zones) {
      if (q.id === cur.id) break;
      const x0 = Math.max(rect.x0, q.x0), x1 = Math.min(rect.x1, q.x1), z0 = Math.max(rect.z0, q.z0), z1 = Math.min(rect.z1, q.z1);
      if (x1 > x0 && z1 > z0) { g.clearRect(X(x0), Z(z0), (x1 - x0) * ppu, (z1 - z0) * ppu); holes = true }
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mat = P3.paperMaterial({ map: tex, normalMap: paper.normalMap.clone(), normalScale: .9, alphaTest: holes ? .5 : 0 });
    mat.normalMap.repeat.set(gw / 5, gd / 5); mat.normalMap.needsUpdate = true;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), mat);
    sheet.rotation.x = -Math.PI / 2; sheet.position.set((rect.x0 + rect.x1) / 2, 0, (rect.z0 + rect.z1) / 2); sheet.receiveShadow = true;
    cur.group.add(sheet);
    return sheet;
  }
  /* nhường khung hình: dựng lâu quá ~8 ms thì chờ khung sau */
  let slice = 0;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  async function yieldFrame() {
    if (dead) throw PC_GONE;
    if (now() - slice < 8) return;
    /* trang bị ẩn (bé chuyển app) thì requestAnimationFrame dừng: dựng tiếp bằng setTimeout để không quá hạn chờ */
    await new Promise(r => (document.hidden ? setTimeout(r, 0) : requestAnimationFrame(() => r())));
    slice = now();
    if (dead) throw PC_GONE;
  }
  /* giải phóng một nhóm; hình và vật liệu dùng chung của w.stamp (userData.shared) chỉ giải phóng khi all (lúc rời làng) */
  function freeGroup(group, all = false) {
    const geos = new Set(), mats = new Set(), texs = new Set();
    group.traverse(o => {
      if (o.geometry && (all || !o.geometry.userData.shared)) geos.add(o.geometry);
      [].concat(o.material || []).forEach(m => {
        if (!all && m.userData.shared) return;
        mats.add(m); for (const k in m) if (m[k] && m[k].isTexture && m[k] !== paper.map && m[k] !== paper.normalMap) texs.add(m[k]);
      });
    });
    group.removeFromParent();
    geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); texs.forEach(x => x.dispose());
  }
  function dropZone(id) {
    const z = built.get(id); if (!z) return;
    built.delete(id);
    for (const f of z.facers) facers.splice(facers.indexOf(f), 1);
    for (const o of z.occluders) occluders.splice(occluders.indexOf(o), 1);
    for (let i = obstacles.length - 1; i >= 0; i--) if (obstacles[i].zone === id) obstacles.splice(i, 1);
    for (const c of z.chimneys) chimneys.splice(chimneys.indexOf(c), 1);
    if (smokeAt) { const keep = smokeAt.filter(c => !z.chimneys.includes(c)); smokeAt.length = 0; smokeAt.push(...keep) }
    for (const h of z.hinges) { const i = live.indexOf(h); if (i >= 0) live.splice(i, 1) }
    freeGroup(z.group);
  }
  /* món in sẵn dùng lại nhiều lần (thông, bụi, đá): make() chạy một lần cho mỗi key, sau đó trả bản sao chung hình và vật liệu */
  const stamps = new Map();
  function stamp(key, make) {
    let src = stamps.get(key);
    if (!src) {
      src = make();
      src.traverse(o => { if (o.geometry) o.geometry.userData.shared = true; [].concat(o.material || []).forEach(m => { m.userData.shared = true }) });
      stamps.set(key, src);
    }
    return src.clone(true);
  }
  /* dựng một khu: nền + mọi thứ trên nền, rồi bật dựng lên theo bản lề (gần trước, so le) */
  let building = null;
  async function buildZone(zone) {
    const z = { id: zone.id, group: new THREE.Group(), hinges: [], facers: [], occluders: [], chimneys: [] };
    scene.add(z.group); built.set(zone.id, z);
    cur = z; slice = now();
    try { await opts.buildZone(world, zone) }
    finally { if (cur === z) cur = null }
    if (dead) throw PC_GONE;
    const px = player ? player.x : target.x, pz = player ? player.z : target.z;
    z.hinges.sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz));
    z.hinges.forEach((h, i) => { h.set(1, .05 + Math.min(1.6, i * .012) + lean() * .05); live.push(h) });
  }
  function pumpZones() {
    if (building || dead || !zones.length) return;
    const px = player ? player.x : target.x, pz = player ? player.z : target.z;
    const plan = pcZonePlan(zones, px, pz, [...built.keys()]);
    plan.drop.forEach(dropZone);
    const next = plan.build[0]; if (!next) return;
    const zone = zones.find(q => q.id === next);
    building = buildZone(zone).catch(e => { if (e !== PC_GONE) console.warn('Không dựng được khu ' + zone.id, e) }).finally(() => { building = null });
  }

  /* ---- búp bê, nhân vật, đồ để tìm ---- */
  const obstacles = [], npcs = [], pickups = [], ticks = [];
  let player = null, walk = null, tapCb = null, pickCb = null;
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  function hitbox(root, r, h, kind, id) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), hitMat);
    m.position.y = h / 2; m.userData.hit = { kind, id }; root.add(m); return m;
  }
  const heightOf = o => { const b = new THREE.Box3().setFromObject(o); return b.isEmpty() ? 1 : b.max.y - b.min.y };
  const sparkTex = _w3CanvasTex(THREE, 64, (g, s) => {
    const h = s / 2, w = s / 12; g.translate(h, h); g.fillStyle = '#fff6b0';
    for (const a of [0, Math.PI / 2]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, -h);
      g.quadraticCurveTo(0, 0, w, 0); g.quadraticCurveTo(0, 0, 0, h); g.quadraticCurveTo(0, 0, -w, 0); g.quadraticCurveTo(0, 0, 0, -h); g.fill(); g.restore(); }
  });
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src });

  const world = {
    THREE, K, Q, paper, scene, camera, renderer, obstacles, town,
    card, put, ground, stamp, yield: yieldFrame,
    lamp(x, y, z, k = 1) { lamps.push([x, y, z, k]) },
    glow(group) { glowers.push(group); group.traverse(o => o.userData.setGlow && o.userData.setGlow(.35)) },
    chimney(top) { if (cur && top && top.object) { chimneys.push(top); cur.chimneys.push(top) } },
    get zone() { return cur ? cur.id : null },
    ready: null,
    lift(on) { lifted = !!on },
    debug: { yaw: () => yaw, zone: () => zoneId, fps: () => fps, built: () => [...built.keys()] },
    /* búp bê giấy: ảnh bộ đồ in lên tấm bìa có viền cắt, quay mặt về camera */
    player(src, { x = 0, z = 0 } = {}) {
      const root = new THREE.Group(); root.position.set(x, 0, z); scene.add(root);
      player = { x, z, root, face: 1, card: null,
        setSrc(s) {
          loadImg(s).then(img => {
            if (dead) return;
            const c = P3.imageCard(img, { height: PC_HERO_H, paper });
            c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } });
            if (player.card) { root.remove(player.card); freeGroup(player.card) }
            player.card = c; root.add(c);
          }).catch(e => console.warn('Không nạp được ảnh búp bê', e));
        } };
      player.setSrc(src);
      target.set(x, 1.5, z); zoneId = town ? town.camZone(x, z, zoneId) : null; yaw = town ? town.yawOf(zoneId) : 0; placeCamera(1);
      return player;
    },
    npc(id, obj, { x = 0, z = 0, r = 1.2 } = {}) {
      const root = new THREE.Group(); root.position.set(x, 0, z); root.add(obj); scene.add(root);
      obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } });
      const h = heightOf(obj); hitbox(root, r + .8, h + .5, 'npc', id); obstacles.push({ x, z, r });
      let mark = null;
      const n = { id, x, z, root, obj, h, phase: Math.random() * 6, blink: false,
        setMark(text) {
          if (mark) { root.remove(mark); mark.material.map.dispose(); mark.material.dispose(); mark = null; }
          if (!text) return;
          const tex = _w3CanvasTex(THREE, 128, (g, s) => {
            g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 4, 0, 7); g.fill();
            g.font = `${s * .6}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
            g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, s / 2, s / 2 + s * .04);
          });
          mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
          mark.scale.setScalar(1.6); mark.position.y = h + 1.4; mark.renderOrder = 10; root.add(mark);
          n.blink = text === '❗' || text === '!';
        },
        get mark() { return mark } };
      npcs.push(n); return n;
    },
    pickup(id, obj, { x = 0, z = 0 } = {}) {
      const root = new THREE.Group(); root.position.set(x, 0, z); root.add(obj); scene.add(root);
      obj.traverse(o => { if (o.isMesh) o.castShadow = true });
      const h = heightOf(obj); hitbox(root, 1.6, Math.max(h, 1.5) + 1, 'pickup', id);
      const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      spark.position.set(.4, h * .8 + .3, .4); root.add(spark);
      const p = { id, x, z, root, obj, spark, h, phase: Math.random() * 6,
        remove() { const i = pickups.indexOf(p); if (i < 0) return; pickups.splice(i, 1); freeGroup(root) } };
      pickups.push(p); return p;
    },
    onTap(cb) { tapCb = cb },
    onPickup(cb) { pickCb = cb },
    onFrame(cb) { ticks.push(cb) },
    /* đi tới (x,z) theo phố và ngõ; dừng khi cách đích ≤ stop; onArrive(tới nơi thật hay không) */
    walkTo(x, z, stop = 0, onArrive) {
      if (!player) return;
      const pts = town ? town.path(player.x, player.z, x, z) : [{ x, z }];
      walk = { x, z, stop, onArrive, pts };
    },
    dispose
  };

  /* ---- chạm: nhân vật/đồ (hitbox), không trúng thì lấy điểm trên mặt đất ---- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  let down = null;
  const onDown = e => { down = { x: e.clientX, y: e.clientY } };
  const onUp = e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) { down = null; return }
    down = null;
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const targets = npcs.concat(pickups).map(o => o.root.children.find(c => c.userData.hit)).filter(Boolean);
    const hit = ray.intersectObjects(targets, false)[0];
    let ev = null;
    if (hit) {
      const info = hit.object.userData.hit, o = (info.kind === 'npc' ? npcs : pickups).find(v => v.id === info.id);
      ev = { kind: info.kind, id: info.id, x: o.x, z: o.z };
    } else if (ray.ray.intersectPlane(plane, hitP)) ev = { kind: 'ground', x: hitP.x, z: hitP.z };
    if (ev && tapCb) tapCb(ev);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);

  /* ---- vòng khung hình ---- */
  let raf = 0, last = 0, t = 0, fps = 0, fN = 0, fT = 0, degraded = false, firstT = 0;
  const fpsEl = typeof location !== 'undefined' && /[?&]fps=1(&|$)/.test(location.search) && canvas.parentNode ? (() => {
    const d = document.createElement('div'); d.className = 'pcfps';
    d.style.cssText = 'position:absolute;right:8px;bottom:8px;padding:2px 8px;border-radius:8px;background:rgba(0,0,0,.55);color:#fff;font:600 14px monospace;z-index:30;pointer-events:none';
    canvas.parentNode.appendChild(d); return d;
  })() : null;
  function degrade() {   // máy yếu: tắt bóng và ống kính
    degraded = true;
    renderer.shadowMap.enabled = false;
    scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true }) });
    if (post) { post.dispose(); post = null; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9 }
    console.warn('Làng giấy: máy chậm, tắt bóng và làm mờ');
  }
  function frame(tm) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, last ? (tm - last) / 1000 : 0); last = tm; t += dt;
    step(dt);
    if (post) { post.focus.set(player ? player.x : look.x, 1.5, player ? player.z : look.z); post.render(t) }
    else renderer.render(scene, camera);
    fN++; fT += dt;
    if (fT >= 1) {
      fps = Math.round(fN / fT); fN = 0; fT = 0;
      if (fpsEl) fpsEl.textContent = fps + ' fps' + (degraded ? ' (giảm)' : '');
      if (!firstT && world.readyDone) firstT = t;
      if (!degraded && opts.quality !== 'high' && firstT && t - firstT < 4 && t - firstT > 1 && fps < 20) degrade();
    }
  }
  const _v = new THREE.Vector3(), _box = new THREE.Box3();
  let occT = 0;
  function step(dt) {
    let moving = false;
    if (player && walk) {
      const w = walk; let budget = PC_SPEED * dt;
      while (budget > 0 && w.pts.length) {
        const q = w.pts[0], d = Math.hypot(q.x - player.x, q.z - player.z);
        if (d <= budget) { player.x = q.x; player.z = q.z; budget -= d; w.pts.shift() }
        else { const k = budget / d; if (Math.abs(q.x - player.x) > 1e-3) player.face = q.x > player.x ? 1 : -1; player.x += (q.x - player.x) * k; player.z += (q.z - player.z) * k; budget = 0 }
        moving = true;
        if (w.stop > 0 && Math.hypot(w.x - player.x, w.z - player.z) <= w.stop) { w.pts.length = 0; break }
      }
      if (!w.pts.length) {
        walk = null; moving = false;
        if (w.onArrive) w.onArrive(Math.hypot(w.x - player.x, w.z - player.z) <= w.stop + .05 + (w.stop ? 0 : .3));
      }
      if (pickCb) for (const p of pickups.slice()) if (!p.fired && Math.hypot(p.x - player.x, p.z - player.z) < PC_PICK_R) { p.fired = true; pickCb(p.id) }
    }
    if (town && player) {
      zoneId = town.camZone(player.x, player.z, zoneId);
      const goal = town.yawOf(zoneId), before = yaw;
      yaw = pcYawStep(yaw, goal, dt);
      if (yaw !== before) for (const f of facers) f.h.group.rotation.y = yaw * DEG + f.jit;
    }
    ahead += ((lifted ? -6 : PC_AHEAD) - ahead) * Math.min(1, dt * 4);
    if (player) {
      player.root.position.set(player.x, moving ? Math.abs(Math.sin(t * 10)) * .25 : 0, player.z);
      if (player.card) {
        player.card.rotation.y = yaw * DEG;
        player.card.scale.x += (player.face - player.card.scale.x) * Math.min(1, dt * 14);
      }
    }
    for (const n of npcs) {
      n.obj.position.y = Math.abs(Math.sin(t * 2.4 + n.phase)) * .12;
      n.obj.rotation.y = yaw * DEG;
      if (n.mark) {
        n.mark.position.y = n.h + 1.4 + Math.sin(t * 3 + n.phase) * .15;
        n.mark.material.opacity = n.blink ? .55 + .45 * Math.abs(Math.cos(t * 3)) : 1;
      }
    }
    for (const p of pickups) {
      p.obj.rotation.y += dt * 1.5; p.obj.position.y = .3 + Math.sin(t * 2.5 + p.phase) * .25;
      const s = .9 + .9 * Math.abs(Math.sin(t * 4 + p.phase)); p.spark.scale.setScalar(s); p.spark.material.rotation = t * 2;
    }
    for (let i = live.length - 1; i >= 0; i--) {
      const h = live[i], p = h.update(dt);
      if (!h.pending && Math.abs(p - h.open) < 1e-3 && Math.abs(h.spring.v || 0) < 1e-3) live.splice(i, 1);
    }
    /* nhà nằm giữa camera và bé thì làm mờ */
    occT += dt;
    if (player && occT > .25) {
      occT = 0;
      _v.set(player.x, 2, player.z);
      ray.set(camera.position, _v.clone().sub(camera.position).normalize());
      const far = camera.position.distanceTo(_v);
      for (const o of occluders) {
        const near = Math.hypot(o.x - player.x, o.z - player.z) < 30;
        let hide = false;
        if (near) { _box.setFromObject(o.group); const hp = ray.ray.intersectBox(_box, _v.clone()); hide = !!hp && camera.position.distanceTo(hp) < far - 1.5 }
        if (hide !== o.faded) {
          o.faded = hide;
          o.group.traverse(m => { if (m.isMesh) [].concat(m.material).forEach(mt => { mt.transparent = hide; mt.opacity = hide ? .35 : 1; mt.depthWrite = !hide; mt.needsUpdate = true }) });
        }
      }
    }
    placeCamera(Math.min(1, dt * 4));
    smokeT += dt; if (smokeT > .5) { smokeT = 0; pickSmoke() }
    if (life) life.update(dt, look);
    pumpZones();
    for (const f of ticks) f(dt, t);
  }

  /* tuyết rơi bằng bông tuyết giấy */
  let life = null, smokeAt = null, smokeT = 0;
  const _cp = new THREE.Vector3();
  function pickSmoke() {   // ống khói đã dựng xong (đứng thẳng) gần bé nhất
    if (!smokeAt || !player) return;
    const cap = PC_SMOKE[Q.puffs] || 4;
    const list = chimneys.map(c => { c.object.getWorldPosition(_cp); return { c, d: Math.hypot(_cp.x - player.x, _cp.z - player.z) } })
      .filter(o => o.d < 60).sort((a, b) => a.d - b.d).slice(0, cap);
    smokeAt.length = 0; for (const o of list) smokeAt.push(o.c);
  }
  try {
    life = LIFE.createLife({ scene, camera, heroHeight: PC_HERO_H, seed: 41, wind: [.6, .2] });
    life.fallers({ count: Q.snow, cut: 'flake', colors: ['#ffffff', '#f2f6fb', '#e6eef8'], size: [.18, .3], fall: [.5, .9], land: 12 });
    /* khói: paper-life đọc smokeAt theo tham chiếu mỗi khung hình; sức chứa cố định, đổ các ống khói gần nhất vào */
    smokeAt = new Array(PC_SMOKE[Q.puffs] || 4).fill([0, -50, 0]);
    life.puffs({ at: smokeAt, perEmitter: 3, life: 4.5, rise: .3, size: [.1, .22], colors: ['#f3f5f8', '#e6ebf1'] });
    smokeAt.length = 0;
    life.reset(look);
  } catch (e) { console.warn('Không tạo được tuyết rơi', e); life = null }

  const onVis = () => {
    if (dead) return;
    cancelAnimationFrame(raf); raf = 0;
    if (!document.hidden) { last = 0; raf = requestAnimationFrame(frame) }
  };
  document.addEventListener('visibilitychange', onVis);

  function dispose() {
    if (dead) return; dead = true;
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onVis);
    canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp);
    if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
    if (fpsEl) fpsEl.remove();
    for (const id of [...built.keys()]) dropZone(id);
    for (const src of stamps.values()) freeGroup(src, true);
    stamps.clear();
    freeGroup(scene);
    [sparkTex, hitMat, farMap].forEach(x => x.dispose());
    if (post) post.dispose();
    renderer.dispose(); renderer.forceContextLoss();
    npcs.length = pickups.length = obstacles.length = ticks.length = facers.length = live.length = occluders.length = 0;
    walk = player = tapCb = pickCb = null;
  }

  /* dựng các khu quanh chỗ xuất hiện trước khi cho bé chơi */
  resize(); placeCamera(1);
  if (!document.hidden) raf = requestAnimationFrame(frame);
  world.ready = (async () => {
    const st = opts.start || { x: 0, z: 0 };
    for (const id of pcZonePlan(zones, st.x, st.z, [...built.keys()]).build) {
      await buildZone(zones.find(q => q.id === id));
    }
    world.readyDone = true;
  })();
  world.ready.catch(() => {});
  return world;
}
