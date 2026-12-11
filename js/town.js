/* Thị trấn có phố: vùng đi được, điểm đi được gần nhất, tìm đường theo phố và ngõ, phố quyết định hướng camera.
   Logic thuần (không DOM, không WebGL) để test bằng node.
   def = {plaza:{x,z,r,hub?},                 // hub: bán kính vòng không đi được ở tâm (gốc cây thông lớn), đường đi vòng quanh
          roads:[{id,yaw,x0,z0,x1,z1,half}],   // half: nửa bề rộng đi được (lòng phố + sân trước nhà); yaw camera (độ, 0 nhìn về −z)
          lanes:[{id,pts:[[x,z],…],half}],      // ngõ: đường gấp khúc, hai đầu nằm trên phố
          lots:[{x,z,w,d,yaw}],                 // vật cản chữ nhật (nhà, sạp, hồ); yaw radian như rotation.y của three
          enter}                                // độ sâu vùng đệm: phải đi quá mép quảng trường / chỗ ngõ cắt phố từng này mới tính là vào phố */
const TOWN_LOT_PAD = .4;   // nới lô nhà để búp bê không đứng sát tường
const TOWN_STEP = 1;       // bước lấy mẫu khi kiểm một đoạn thẳng có đi được không

/* khoảng cách từ (px,pz) tới đoạn AB, kèm điểm chiếu và tham số t ∈ [0,1] */
function townSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2));
  const x = ax + dx * t, z = az + dz * t;
  return { d: Math.hypot(px - x, pz - z), t, x, z };
}

function townMake(def) {
  const P = def.plaza, roads = def.roads || [], lots = def.lots || [], enter = def.enter == null ? 5 : def.enter;
  const lanes = (def.lanes || []).map(l => ({ ...l, segs: l.pts.slice(1).map((q, i) => [l.pts[i][0], l.pts[i][1], q[0], q[1]]) }));

  /* ---- vùng đi được ---- */
  const inLot = (x, z, m) => lots.some(o => {
    const c = Math.cos(o.yaw || 0), s = Math.sin(o.yaw || 0), dx = x - o.x, dz = z - o.z;
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    return Math.abs(lx) <= o.w / 2 + m && Math.abs(lz) <= o.d / 2 + m;
  });
  const roadHit = (x, z, r) => townSeg(x, z, r.x0, r.z0, r.x1, r.z1);
  const laneHit = (x, z, l) => l.segs.reduce((b, s) => { const h = townSeg(x, z, ...s); return h.d < b.d ? h : b }, { d: Infinity });
  const inPlaza = (x, z, m = 0) => Math.hypot(x - P.x, z - P.z) <= P.r + m;
  const hub = P.hub || 0, inHub = (x, z) => hub > 0 && Math.hypot(x - P.x, z - P.z) < hub;
  function walkable(x, z) {
    const open = inPlaza(x, z) || roads.some(r => roadHit(x, z, r).d <= r.half) || lanes.some(l => laneHit(x, z, l).d <= l.half);
    return open && !inLot(x, z, TOWN_LOT_PAD) && !inHub(x, z);
  }
  /* đoạn thẳng a→b đi được hết (lấy mẫu) */
  function lineOK(a, b) {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / TOWN_STEP));
    for (let i = 0; i <= n; i++) if (!walkable(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
    return true;
  }

  /* ---- điểm đi được gần nhất: ứng viên trong từng hành lang (phố, ngõ, quảng trường), gần trước ---- */
  function nearest(x, z) {
    if (walkable(x, z)) return { x, z };
    const cand = [];
    const toward = (cx, cz, half) => {   // từ tâm hành lang đi về phía điểm chạm, dừng trong mép
      const d = Math.hypot(x - cx, z - cz), k = d > 1e-9 ? Math.min(d, Math.max(0, half - .05)) / d : 0;
      cand.push({ x: cx + (x - cx) * k, z: cz + (z - cz) * k, cx, cz });
    };
    if (hub > 0) {   // quảng trường có gốc cây ở tâm: ứng viên nằm giữa vòng hub và mép quảng trường
      const d = Math.hypot(x - P.x, z - P.z), ux = d > 1e-9 ? (x - P.x) / d : 0, uz = d > 1e-9 ? (z - P.z) / d : 1;
      const r = Math.min(P.r - .05, Math.max(hub + .3, d));
      cand.push({ x: P.x + ux * r, z: P.z + uz * r, cx: P.x + ux * (hub + .3), cz: P.z + uz * (hub + .3) });
    } else toward(P.x, P.z, P.r);
    for (const r of roads) { const h = roadHit(x, z, r); toward(h.x, h.z, r.half) }
    for (const l of lanes) { const h = laneHit(x, z, l); toward(h.x, h.z, l.half) }
    cand.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    for (const c of cand) {
      if (walkable(c.x, c.z)) return { x: c.x, z: c.z };
      /* ứng viên rơi vào lô nhà: lùi dần về tâm hành lang */
      for (let k = 1; k <= 10; k++) {
        const q = { x: c.x + (c.cx - c.x) * k / 10, z: c.z + (c.cz - c.z) * k / 10 };
        if (walkable(q.x, q.z)) return q;
      }
    }
    return { x: P.x, z: P.z };
  }

  /* ---- đồ thị: tâm quảng trường, hai đầu phố, chỗ ngõ cắt phố, các đỉnh của ngõ ---- */
  const nodes = [], edges = [];   // edges: [i, j]
  const node = (x, z) => nodes.push({ x, z }) - 1;
  const link = (i, j) => edges.push([i, j]);
  /* tâm quảng trường: một nút, hoặc khi có hub thì vòng 8 nút quanh gốc cây nối nhau */
  const ringR = (hub + P.r) / 2;
  const hubs = hub > 0 ? Array.from({ length: 8 }, (_, i) => node(P.x + Math.sin(i * Math.PI / 4) * ringR, P.z - Math.cos(i * Math.PI / 4) * ringR)) : [node(P.x, P.z)];
  if (hubs.length > 1) hubs.forEach((id, i) => link(id, hubs[(i + 1) % hubs.length]));
  const hubNear = (x, z) => hubs.reduce((b, id) => (Math.hypot(nodes[id].x - x, nodes[id].z - z) < Math.hypot(nodes[b].x - x, nodes[b].z - z) ? id : b), hubs[0]);
  const onRoad = roads.map(() => []);   // [{t, i}]
  roads.forEach((r, k) => { onRoad[k].push({ t: 0, i: node(r.x0, r.z0) }, { t: 1, i: node(r.x1, r.z1) }); link(hubNear(r.x0, r.z0), onRoad[k][0].i) });
  for (const l of lanes) {
    const ids = l.pts.map(([x, z]) => node(x, z));
    ids.slice(1).forEach((id, i) => link(ids[i], id));
    /* hai đầu ngõ gắn vào phố gần nhất */
    for (const end of [0, ids.length - 1]) {
      const [x, z] = l.pts[end];
      let best = null;
      roads.forEach((r, k) => { const h = roadHit(x, z, r); if (h.d <= r.half && (!best || h.d < best.h.d)) best = { k, h } });
      if (best) {
        const i = node(best.h.x, best.h.z); onRoad[best.k].push({ t: best.h.t, i });
        link(i, ids[end]);
      }
    }
  }
  onRoad.forEach(list => { list.sort((a, b) => a.t - b.t); list.slice(1).forEach((n, i) => link(list[i].i, n.i)) });
  const crossings = roads.map((r, k) => onRoad[k].filter(n => n.t > 0 && n.t < 1).map(n => nodes[n.i]));

  /* chỗ bám vào đồ thị của một điểm: các cạnh mà hành lang chứa điểm (qua điểm chiếu), hoặc tâm quảng trường */
  function attach(p, links) {
    const id = node(p.x, p.z);
    if (inPlaza(p.x, p.z)) for (const h of hubs) if (hubs.length === 1 || lineOK(p, nodes[h])) links.push([id, h]);
    const segEdges = edges.map(([i, j]) => ({ i, j, h: townSeg(p.x, p.z, nodes[i].x, nodes[i].z, nodes[j].x, nodes[j].z) }));
    let hits = segEdges.filter(e => e.h.d <= 6 && lineOK(p, e.h));
    if (!hits.length) hits = segEdges.sort((a, b) => a.h.d - b.h.d).slice(0, 1);
    for (const e of hits) {
      const q = node(e.h.x, e.h.z);
      links.push([id, q], [q, e.i], [q, e.j]);
    }
    return id;
  }

  function path(ax, az, bx, bz) {
    const A = { x: ax, z: az }, B = nearest(bx, bz);
    if (lineOK(A, B)) return [B];
    const n0 = nodes.length, extra = [];
    const ia = attach(A, extra), ib = attach(B, extra);
    const all = edges.concat(extra), N = nodes.length;
    const adj = Array.from({ length: N }, () => []);
    for (const [i, j] of all) {
      const w = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].z - nodes[j].z);
      adj[i].push([j, w]); adj[j].push([i, w]);
    }
    /* Dijkstra (đồ thị nhỏ: mảng là đủ) */
    const dist = new Array(N).fill(Infinity), prev = new Array(N).fill(-1), done = new Array(N).fill(false);
    dist[ia] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < N; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || u === ib) break;
      done[u] = true;
      for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u }
    }
    let chain = [];
    if (dist[ib] < Infinity) for (let v = ib; v >= 0; v = prev[v]) chain.unshift({ x: nodes[v].x, z: nodes[v].z });
    else chain = [A, B];
    nodes.length = n0;   // bỏ các nút tạm
    /* làm gọn: từ mỗi điểm nhảy tới điểm xa nhất còn nhìn thẳng thấy được */
    const out = [];
    for (let i = 0; i < chain.length - 1;) {
      let j = chain.length - 1;
      while (j > i + 1 && !lineOK(chain[i], chain[j])) j--;
      out.push(chain[j]); i = j;
    }
    /* bỏ điểm trùng điểm ngay trước nó (giữ điểm cuối) */
    return out.filter((p, i) => i === out.length - 1 || Math.hypot(p.x - (i ? out[i - 1] : A).x, p.z - (i ? out[i - 1] : A).z) > 1e-6);
  }

  /* ---- phố quyết định hướng camera (giữ phố cũ ở quảng trường, trong ngõ, và trong vùng đệm) ---- */
  function camZone(x, z, prev) {
    if (prev == null) prev = roads.length ? roads[0].id : null;
    if (inPlaza(x, z, enter)) return prev;
    for (let k = 0; k < roads.length; k++) {
      const r = roads[k];
      if (roadHit(x, z, r).d > r.half) continue;
      if (crossings[k].some(c => Math.hypot(x - c.x, z - c.z) <= r.half + enter)) return prev;
      return r.id;
    }
    return prev;
  }
  const yawOf = id => { const r = roads.find(q => q.id === id); return r ? r.yaw : 0 };

  return { def, walkable, nearest, path, camZone, yawOf, lineOK };
}
