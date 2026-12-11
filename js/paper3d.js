/* Lõi thế giới giấy pop-up (làng Noel giấy), dùng kit papercraft (MIT) trong js/vendor/papercraft/.
   Script cổ điển: chỉ chạm tới three và kit bên trong hàm (import() động), nên nạp vào node vẫn được.
   Đơn vị theo bản thử: búp bê cao ~5,1. Yaw camera tính bằng độ: 0 nhìn về −z, −90 về đông, 90 về tây, 180 về nam. */
const PC_SPEED = 5.5;        // tốc độ đi (đơn vị/giây): đi hết phố dài nhất ~27 giây
const PC_PICK_R = 2;         // bán kính nhặt đồ
const PC_PITCH = 47;         // góc nhìn xuống (độ)
const PC_DIST = 56;          // khoảng cách camera tới điểm nhìn
const PC_FOV = 40;
const PC_TURN_S = 1;         // thời gian xoay camera khi đổi phố (giây, ease-out)
const PC_BUILD_MS = 12000;   // quá hạn này mà khu đầu chưa dựng xong thì chuyển sang làng cũ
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
  if (!_pcLib) _pcLib = Promise.all([import('three'), import('papercraft/paperkit-2d.js'), import('papercraft/paperkit-3d.js'),
    import('papercraft/paper-motion.js'), import('papercraft/paper-life.js')])
    .then(([THREE, P2, P3, motion, life]) => ({ THREE, P2, P3, motion, life }))
    .catch(e => { _pcLib = null; throw e });
  return _pcLib;
}
