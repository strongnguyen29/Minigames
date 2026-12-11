# Làng Noel kiểu giấy, đợt 1 (trước Noel): kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng làng Noel mới bằng giấy pop-up: một thị trấn có quảng trường, 4 phố dài và rừng bao quanh. Camera xoay theo phố, bé chạm để đi theo đường phố. Làng nằm sau cờ `?paper=1`; dựng lỗi thì tự chuyển sang làng cũ. Mục tiêu là kịp 24/12/2026.

**Architecture:**
- Logic thuần, test được bằng `node:test`: đồ thị phố, tìm đường, chọn hướng camera, chọn mức chất lượng, xếp lịch dựng khu.
- Lõi thế giới giấy `pcCreate` có cùng giao diện `world` với `w3Create`, để `js/village-ui.js` chỉ cần thêm vài nhánh nhỏ.
- Cảnh Noel gồm: các hàm vẽ món giấy (chép và sửa từ bản thử) và cấu hình `XMAS_PAPER_UI`, dựng theo từng khu.
- Làng cũ (`XMAS_UI`, `w3Create`) giữ nguyên làm dự phòng.

**Tech Stack:** JS thuần (script cổ điển, phạm vi toàn cục), three.js 0.187.0 qua import map, kit papercraft (MIT), node:test với `tests/helpers/load.js`, Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-11-lang-noel-giay-design.md`. Đợt 2 (ngõ đầy đủ, nhân vật phụ, cảnh sống thêm) có kế hoạch riêng sau Noel.

Tài liệu tham chiếu khi làm:
- `docs/superpowers/mockups/noel-spike-scene.js`: bản thử, chạy cùng `harness.js` của kit.
- Ảnh `docs/superpowers/mockups/noel-pho-dai-*.png`.
- Kit gốc: https://github.com/xikhar/papercraft, commit `30e9aaff8aa244e2237f3ea8921952dcd2e8cda8`, thư mục `skills/papercraft/assets/`.

## Global Constraints

**Quy tắc chung của repo**
- Script cổ điển, không bundler. File mới phải thêm vào `index.html` đúng thứ tự **và** vào `FILES` của mọi test cần nó.
- Sửa bất kỳ `js/`/`css/` nào xong thì chạy `npm run stamp` rồi commit cả `index.html` và `version.json`. `tests/update.test.js` sẽ fail nếu quên.
- UI, chú thích code, tên test viết tiếng Việt. Commit viết tiếng Anh, theo conventional commit.

**Lõi và thư viện**
- three.js **0.187.0** cho cả app. Kit nằm trong `js/vendor/papercraft/`, giữ nguyên như gốc.
  - Muốn sửa kit thì đổi tên thư mục (`papercraft-2/`), vì module nạp động không đi qua `?v=` của `stamp`.
- Không đổi dạng `S.xmas` và `mergeVillage`. Làng giấy có **đúng 14 chỗ giấu**.
- Không copy nội dung gallery hay nhân vật mẫu của kit. Chỉ dùng thư viện và các hàm vẽ chung (cây, bụi, đá, nhà hộp), có ghi nguồn MIT.

**Máy, tốc độ và dự phòng**
- Máy chuẩn là **máy tính bảng Android tầm trung (Chrome)**. Mức `low`: DPR ≤ 1.25, bóng 1024, không AO, ống kính tối đa 16 mẫu hoặc tắt làm mờ, in giấy ở độ phân giải 0.6–0.75.
- **Tốc độ:** mức `low` giữ ≥ 30 khung hình/giây khi đi giữa phố. Vài giây đầu mà dưới ~20 thì tự hạ thêm (tắt bóng, tắt làm mờ).
- **Thời gian chờ:** màn chờ xong dưới ~8 giây trên máy chuẩn. Mỗi canvas in giấy tối đa 4096×4096 (mức `low`: 2048).
- **Dự phòng sang làng cũ** khi gặp một trong các trường hợp:
  - không nạp được kit hoặc three;
  - khu đầu tiên dựng lỗi hoặc quá **12 giây**;
  - không có WebGL2;
  - `navigator.deviceMemory` ≤ 2.

  Lựa chọn này nhớ trên máy, không đồng bộ. Không có WebGL thì vẫn hiện "Làng đang ngủ".

**Bố cục** (đơn vị của bản thử, búp bê cao ~5,1)
- `PLAZA {x:0,z:0,r:9}`, `ROAD = 2.1` (nửa bề rộng phố), `LANE = 1.0`, `RINGS = [28, 84]`.
- Phố: bắc tới z −158, đông tới x 140, tây tới x −152, nam tới z 100.
- Hồ băng `{x:152, z:0, rx:8.5, rz:6.5}`.
- Tốc độ đi `PC_SPEED = 5.5` đơn vị/giây, để đi hết phố dài nhất mất khoảng 27 giây.

**Camera**
- Yaw tính bằng độ. 0 nhìn về −z (bắc), −90 về đông, 90 về tây, 180 về nam.
- Đổi hướng mượt trong khoảng 1 giây, xoay theo cung ngắn.
- Ở quảng trường và trong ngõ, camera giữ hướng của phố vừa rời. Bé phải đi quá mép quảng trường hoặc mép vòng ngõ **5 đơn vị (~1 h)** thì mới tính là đã vào phố.
- Lúc vào làng bé đứng ở mép nam quảng trường `{x:0, z:11}`, camera nhìn về bắc.
- Đèn chính xoay cùng camera. Tấm giấy phẳng tự quay về phía camera. Nhà in đủ 4 mặt.

## Review Focus

1. **Bé chạm vào mái nhà, rừng thông hay hồ băng** (chỗ không đi được). Bé phải đi tới điểm đi được gần nhất, không đứng ì. Test ở Task 2: `townNearest`/`townPath` cho điểm trong lô nhà và điểm giữa rừng.
2. **Bé đứng sát ranh quảng trường và phố, đi qua đi lại.** Camera không được đổi hướng liên tục. Test ở Task 2: `townCamZone` với chuỗi vị trí dao động ±2 quanh mép.
3. **Rời làng giữa lúc đang dựng dần các khu** (bấm ⬅️ khi khu thứ 3 chưa xong). Khu về muộn phải bị bỏ, không vẽ lên thế giới đã giải phóng, không lỗi console. Test ở Task 5 với world giả, ở Task 9 bằng e2e.
4. **Mất mạng hoặc CDN lỗi khi vào làng giấy.** Phải chuyển sang làng cũ. Nếu làng cũ cũng không nạp được thì hiện "Làng đang ngủ", không kẹt ở màn chờ. Test ở Task 8.
5. **Bé đi tới một chỗ giấu ở xa** (cuối phố Tây). Đường tìm được phải tới sát món đồ để `onPickup` kích hoạt, bán kính nhặt `PC_PICK_R = 2`. Test ở Task 3: với mỗi chỗ giấu, điểm cuối của `townPath` cách chỗ giấu < `PC_PICK_R`.

---

### Task 1: Đưa kit papercraft vào repo, nâng three.js lên 0.187.0

**Files:**
- Create: `js/vendor/papercraft/{paperkit-2d.js,paperkit-3d.js,paper-motion.js,paper-life.js}`, `js/vendor/papercraft/LICENSE`, `js/vendor/papercraft/SOURCE.md`
- Modify: `index.html:5` (import map)
- Test: `tests/vendor.test.js` (mới)

**Interfaces:**
- Produces:
  - Import map có `"three"` và `"three/addons/"` trỏ tới `three@0.187.0`, cùng `"papercraft/": "./js/vendor/papercraft/"`.
  - Các file kit import nhau bằng đường dẫn tương đối `./` và import `'three'`, như bản gốc.

- [ ] **Step 1: Viết test `tests/vendor.test.js`**
  - Test `kit giấy có đủ file và giấy phép MIT`: 4 file js tồn tại; `LICENSE` chứa `MIT`; `SOURCE.md` chứa `30e9aaff8aa244e2237f3ea8921952dcd2e8cda8`.
  - Test `import map dùng three 0.187.0 và có papercraft/`: đọc `index.html`, khớp `three@0.187.0/build/three.module.min.js`, `three@0.187.0/examples/jsm/`, `"papercraft/":"./js/vendor/papercraft/"`.
  - Test `kit không import ngoài three và file cùng thư mục`: với mỗi file, mọi `from '...'` là `'three'` hoặc bắt đầu bằng `'./'`.
- [ ] **Step 2:** `node --test tests/vendor.test.js` → FAIL (thiếu file).
- [ ] **Step 3: Chép kit vào repo**
  - Chép 4 file lib từ kit, cùng `LICENSE`.
  - Viết `SOURCE.md`: nguồn, commit, ngày chép; ghi "không sửa tại chỗ; muốn sửa thì đổi tên thư mục".
  - Sửa import map: thay 2 URL sang `0.187.0`, thêm `"papercraft/":"./js/vendor/papercraft/"`.
- [ ] **Step 4:** `npm test` → PASS toàn bộ (gồm 398 test cũ).
- [ ] **Step 5: Kiểm làng cũ chạy được trên three mới**
  - Chạy `npm run e2e`. Kỳ vọng: không lỗi console. Ảnh `*-xmas-village`, làng Tết và làng Trung Thu trong `tests/e2e/shots/` trông như trước (so mắt với ảnh trước khi đổi).
  - Nếu làng cũ hỏng mà không sửa nhanh được (dưới ~1 giờ): dừng lại, báo người dùng.
- [ ] **Step 6:** `npm run stamp`, rồi commit:
  - Thông điệp: `chore: vendor papercraft kit and upgrade three.js to 0.187.0`.

### Task 2: Đồ thị phố và tìm đường (`js/town.js`)

**Files:**
- Create: `js/town.js`
- Modify: `index.html`: thêm `js/town.js` ngay sau `js/world3d.js`
- Test: `tests/town.test.js` (mới), `FILES = ['js/town.js']`

**Interfaces:**
- Produces (thuần, không DOM/WebGL):
  - `townMake(def) → T`. Định nghĩa thị trấn:

    ```
    def = {
      plaza: {x, z, r},
      roads: [{id, yaw, x0, z0, x1, z1, half}],   // half = nửa bề rộng đi được (lòng phố + sân trước nhà)
      lanes: [{id, pts: [[x, z], ...], half}],
      lots:  [{x, z, w, d, yaw}],                 // vật cản hình chữ nhật: nhà, sạp, hồ
      enter: 5,                                   // độ sâu vùng đệm khi vào phố
    }
    ```

  - `T.walkable(x, z) → boolean`: đúng khi điểm nằm trong quảng trường, hoặc cách trục một phố ≤ `half`, hoặc cách một ngõ ≤ `half`. Đồng thời điểm phải không nằm trong lô nào (lô được nới thêm 0,4).
  - `T.nearest(x, z) → {x, z}`: điểm đi được gần nhất. Trả lại chính điểm đó nếu nó đã đi được.
  - `T.path(ax, az, bx, bz) → [{x, z}, ...]`: các điểm cần đi qua. Không gồm điểm xuất phát; điểm cuối là `T.nearest(bx, bz)`.
  - `T.camZone(x, z, prev) → roadId`: phố quyết định hướng camera. `prev` là giá trị lần trước, lần đầu là `null`, khi đó trả `def.roads[0].id`.
  - `T.yawOf(roadId) → độ`.
- Thuật toán `path`:
  1. Dựng đồ thị: nút là tâm quảng trường, hai đầu mỗi phố, giao điểm phố với vòng ngõ, và các đỉnh polyline của ngõ. Cạnh nối các nút dọc phố và dọc ngõ.
  2. Chiếu điểm A và điểm B lên cạnh gần nhất.
  3. Tìm đường ngắn nhất bằng Dijkstra.
  4. Làm gọn: bỏ một nút khi đoạn thẳng từ nút trước tới nút sau đi được hết (lấy mẫu mỗi 1 đơn vị).
  5. Nếu A và B cùng nằm trên một đoạn thẳng đi được thì trả luôn `[B']`.
- Quy tắc `camZone`:
  - Điểm cách tâm quảng trường ≤ `r + enter`: trả `prev`.
  - Điểm nằm trên ngõ, hoặc cách giao điểm phố–vòng ngõ ≤ `half + enter`: trả `prev`.
  - Điểm trong hành lang một phố (ngoài hai vùng trên): trả id phố đó.
  - Ngoài mọi vùng: trả `prev`.

- [ ] **Step 1: Viết test**, dùng một thị trấn nhỏ dựng ngay trong test (quảng trường r 9, 2 phố bắc/đông dài 60, một ngõ cung bán kính 28 nối hai phố, một lô nhà 6×4 tại (8, −20)):
  - `điểm trên phố, trong quảng trường, trên ngõ thì đi được; trong lô nhà và giữa rừng thì không`
  - `chạm vào lô nhà thì nearest trả điểm đi được cách lô không quá 3`
  - `path từ quảng trường tới cuối phố đông: mọi đoạn đều đi được` (lấy mẫu mỗi 0,5 trên từng đoạn)
  - `path giữa hai phố qua ngõ ngắn hơn đường vòng qua quảng trường khi đứng gần ngõ`
  - `path cùng một phố chỉ có 1 điểm`
  - `camZone: đi từ quảng trường lên phố bắc chỉ đổi khi đã qua mép + enter` (`null` → id đầu; tại z −12 vẫn là `prev`; tại z −15 là `'n'`)
  - `camZone: dao động ±2 quanh mép quảng trường không đổi phố`: chuỗi z [−13, −11, −14, −12] bắt đầu từ `prev = 'e'` luôn trả `'e'`
  - `camZone: trên ngõ giữ phố vừa rời`
  - `yawOf: n 0, e −90, w 90, s 180`
- [ ] **Step 2:** `node --test tests/town.test.js` → FAIL (`townMake is not defined`).
- [ ] **Step 3:** Viết `js/town.js` theo Interfaces.
- [ ] **Step 4:** `node --test tests/town.test.js` → PASS.
- [ ] **Step 5:** `npm run stamp`, rồi commit:
  - Thông điệp: `feat: add street graph and pathfinding for town villages`.

### Task 3: Bố cục thị trấn Noel (`js/xmas-town.js`)

**Files:**
- Create: `js/xmas-town.js`
- Modify: `index.html`: thêm sau `js/xmas-ui.js`
- Test: `tests/xmas-town.test.js` (mới), `FILES = ['js/town.js','js/xmas-town.js']`

**Interfaces:**
- Consumes: `townMake` (Task 2).
- Produces:
  - `XMAS_TOWN_DEF`: dữ liệu `def` của `townMake`, dùng số liệu trong Global Constraints.
    - 4 phố: `n`, `e`, `w`, `s`, mỗi phố `half: 5.5`.
    - 8 đoạn ngõ: 2 vòng × 4 góc phần tư, `half: 1.6`, id `r0q0..r1q3`.
    - Lô vật cản lấy từ `XMAS_LOTS` và hồ băng.
  - `XMAS_LOTS: [{id, kind, street, x, z, w, d, yaw, zone}]`, sinh tất định với seed `20261224`:
    - `kind` thuộc `'house'|'stall'|'landmark'`.
    - `yaw` để mặt nhà quay ra phố.
    - `zone` là id khu chứa lô (xem `XMAS_ZONES`).
    - Mốc cố định:

      | Mốc | Vị trí |
      |---|---|
      | Xưởng quà | (−8, −17) |
      | Bưu điện | (8, −17) |
      | Nhà ông già Noel | (0, −165) |
      | Tiệm bánh gừng | (36, −7.5) |
      | Chuồng tuần lộc | (−17, −8) |
      | Cổng làng | (0, 97) |

    - Nhà phố cách nhau ~9 đơn vị, lệch trục phố ±7.8. Sạp đặt ở `ROAD + 3`. Bỏ lô trong ±6.5 quanh giao điểm với vòng ngõ.
    - Tỉ lệ sạp theo phố: Đông 0.5, các phố khác 0.1.
    - Đợt 1 chưa có nhà dọc ngõ.
  - `XMAS_ZONES: [{id, x0, z0, x1, z1}]`, các hình chữ nhật phủ thị trấn:
    - `plaza`: |x|, |z| ≤ 24;
    - mỗi phố chia 4 đoạn dọc trục, id `n1..n4`, `e1..e4`, `w1..w4`, `s1..s4`, rộng ±40 quanh trục;
    - `forest` là phần còn lại, chỉ dựng cây khi ở gần.
  - `XMAS_TOWN = townMake(XMAS_TOWN_DEF)`.
  - `XMAS_PAPER_MAP`:
    - `start: {x:0, z:11}`.
    - `npcs`: `{santa, snowman, reindeer, nutcracker}`, mỗi nhân vật `{x, z, r, meet:{x, z}}`.
      - Ông già Noel `(3, −152)`.
      - Người tuyết bên hồ `(138, 5)`.
      - Tuần lộc cuối phố Tây `(−144, 5)`.
      - Lính chì ở cổng `(3.4, 92)`.
      - `r: 1.2`. `meet` cách nhân vật 4 đơn vị, nằm trên phố, phía camera nhìn tới.
    - `spots`: 14 chỗ `{x, z}`. Phố Bắc 3, Đông 3, Tây 3, Nam 2, quảng trường 1, vòng ngõ trong 2.
- [ ] **Step 1: Viết test**
  - `mọi chỗ giấu, chỗ xuất hiện và chỗ đứng gặp nhân vật đều đi được`
  - `có đúng 14 chỗ giấu, mỗi phố ít nhất 2`
  - `từ chỗ xuất hiện có đường tới mọi chỗ gặp nhân vật và mọi chỗ giấu; điểm cuối cách chỗ giấu < 2`
  - `không lô nào chồng lên lòng phố (cách trục phố > ROAD) hay chồng lên nhau`
  - `chỗ giấu không nằm trong khoảng 3 đơn vị phía sau một lô nhà` ("phía sau" tính theo hướng camera của phố chứa chỗ giấu)
  - `bố cục tất định: hai lần nạp cho cùng XMAS_LOTS`
  - `mỗi lô và mỗi chỗ giấu thuộc đúng một khu`
- [ ] **Step 2:** Chạy test → FAIL.
- [ ] **Step 3:** Viết `js/xmas-town.js`. Cách đặt lô lấy theo `buildWorld` và `townHouse` trong `docs/superpowers/mockups/noel-spike-scene.js`.
- [ ] **Step 4:** Chạy test → PASS.
- [ ] **Step 5:** `npm run stamp`, rồi commit:
  - Thông điệp: `feat: lay out the Christmas town streets, lots and hiding spots`.

### Task 4: Phần thuần của lõi giấy (`js/paper3d.js`, phần 1)

**Files:**
- Create: `js/paper3d.js`
- Modify: `index.html`: thêm ngay sau `js/town.js`
- Test: `tests/paper3d.test.js` (mới), `FILES = ['js/town.js','js/paper3d.js']`

**Interfaces:**
- Produces:
  - Hằng số: `PC_SPEED = 5.5`, `PC_PICK_R = 2`, `PC_PITCH = 47`, `PC_DIST = 56`, `PC_FOV = 40`, `PC_TURN_S = 1`, `PC_BUILD_MS = 12000`.
  - `PC_LEVELS`: `{low:{dpr, shadow, lens, print, puffs}, high:{...}}`. Các giá trị lấy từ Global Constraints. `high` giống bản thử: shadow 2048, lens `{focusBand:0.42, maxBlur:9}`, print 1.
  - `pcQuality({webgl2, deviceMemory, touch, forced}) → 'off'|'low'|'high'`:
    - `forced` là `'low'` hoặc `'high'` (từ `?pq=`) thì thắng.
    - Không có WebGL2, hoặc `deviceMemory` ≤ 2: trả `'off'`.
    - Máy cảm ứng: trả `'low'`.
    - Còn lại: trả `'high'`.
  - `pcYawStep(cur, goal, dt) → độ`: tiến về `goal` theo cung ngắn, xong trong khoảng `PC_TURN_S`, kiểu ease-out. Còn lệch < 0,1° thì trả đúng `goal`.
  - `pcZonePlan(zones, x, z, built, near = 70, far = 140) → {build: [id], drop: [id]}`:
    - `build`: các khu chưa dựng có khoảng cách từ (x, z) tới hình chữ nhật của khu ≤ `near`, gần trước.
    - `drop`: các khu đã dựng có khoảng cách > `far`.
  - `pcProbe() → {webgl2, deviceMemory, touch, forced}`: đọc từ trình duyệt (WebGL2 qua canvas thử, `navigator.deviceMemory`, `matchMedia('(pointer:coarse)')`, `?pq=`). Hàm này không test trong node.
  - `pcLoad() → Promise<{THREE, P2, P3, motion, life}>`: dùng `import('three')`, `import('papercraft/paperkit-2d.js')`, `'papercraft/paperkit-3d.js'`, `'papercraft/paper-motion.js'`, `'papercraft/paper-life.js'`. Kết quả được nhớ; nạp lỗi thì xoá chỗ nhớ để lần sau thử lại.
- [ ] **Step 1: Viết test**
  - `pcQuality: máy cảm ứng có WebGL2 ra low, máy tính ra high, thiếu WebGL2 hay RAM ≤ 2 ra off, ?pq ép được`
  - `pcYawStep: từ 170 tới −170 đi qua 180 (cung ngắn), sau 1,2 giây đã tới đích`
  - `pcYawStep: đổi đích giữa chừng không giật (bước mỗi khung ≤ 180*dt*3)`
  - `pcZonePlan: chỉ dựng khu gần, gần trước; khu đã dựng mà xa thì bỏ; khu vừa dựng không bị bỏ ngay` (khoảng cách giữa `near` và `far`)
  - `pcZonePlan trên XMAS_ZONES: ở chỗ xuất hiện chỉ cần dựng plaza và đoạn đầu 4 phố`. Test này thêm `js/xmas-town.js` vào `FILES`.
- [ ] **Step 2:** Chạy test → FAIL.
- [ ] **Step 3:** Viết các hàm trên trong `js/paper3d.js`. Chỉ chạm three và kit bên trong `pcLoad`, như `w3Load`.
- [ ] **Step 4:** Chạy test → PASS.
- [ ] **Step 5:** `npm run stamp`, rồi commit:
  - Thông điệp: `feat: add paper world quality, camera turn and zone streaming helpers`.

### Task 5: Thế giới giấy `pcCreate` và nối vào giao diện làng

**Files:**
- Modify: `js/paper3d.js` (thêm `pcCreate`), `js/village-ui.js`, `js/xmas-ui.js`
- Create: `js/xmas-paper.js` (lúc này chỉ có khung `XMAS_PAPER_UI` với cảnh tạm: nền, phố và cây thông thường)
- Modify: `index.html`: thêm `js/xmas-paper.js` sau `js/xmas-town.js`
- Test: `tests/xmas-paper-ui.test.js` (mới), FILES = FILES của `tests/xmas-ui.test.js` + `js/town.js`, `js/paper3d.js`, `js/xmas-town.js`, `js/xmas-paper.js`

**Interfaces:**
- Consumes: `pcLoad`, `pcYawStep`, `pcZonePlan`, các hằng `PC_*` (Task 4); `T.path`, `T.camZone`, `T.yawOf`, `T.nearest` (Task 2).
- Produces:
  - `pcCreate(canvas, opts) → Promise<world>`.
    - `opts = {town, zones, quality, start, sky, ground, buildZone: async (w, zone, my) => void}`.
    - `world` có giao diện như `w3Create`:
      - `THREE`, `camera`, `obstacles`, `dispose()`;
      - `player(src, {x, z})`;
      - `npc(id, obj, {x, z, r}) → {setMark(text)}`;
      - `pickup(id, obj, {x, z}) → {remove()}`;
      - `onTap(cb)`: `cb` nhận `{kind:'npc'|'pickup'|'ground', id?, x, z}`;
      - `onPickup(cb)`, `onFrame(cb)`;
      - `walkTo(x, z, stop, onArrive)`: đi theo `town.path`, tự tìm đường.
    - Thêm riêng cho thế giới giấy:
      - `K`: các module kit.
      - `put(node, {x, z, yaw = null, solid = 0})`: `yaw` null thì tấm giấy quay về phía camera.
      - `lamp(x, y, z, k)`, `glow(group)`, `card(pts, paint, opts)`.
      - `ready`: Promise, xong khi các khu quanh chỗ xuất hiện đã dựng.
      - `lift(on)`: đẩy góc nhìn khi hộp thoại mở. Tính trong hệ toạ độ của camera, không theo trục z của thế giới.
      - `debug`: `{yaw(), zone(), fps(), built()}`.
  - Nội dung `pcCreate`, lấy từ kit (`paperLights`, `enableSoftShadows`, `fitShadow`, `PaperPost`, `hinge`, `imageCard`) và các phần đã dùng trong `harness.js`:
    - Renderer, đèn kiểu giấy, bóng mềm và ống kính theo `PC_LEVELS[quality]`.
    - Nền in theo khu, mỗi khu một tấm canvas.
    - Camera nhìn chéo `PC_PITCH`, đi theo bé. Yaw lấy từ `T.yawOf(T.camZone(...))` qua `pcYawStep`. Đèn chính xoay cùng yaw.
    - Mỗi khung: tấm giấy có `yaw` null quay theo camera; tự dựng hoặc bỏ khu theo `pcZonePlan`, mỗi khung tối đa một khu.
    - Pop-up hinge khi một khu vừa dựng xong.
    - Đo khung hình mỗi giây. Ở mức `low`, 3 giây đầu mà dưới 20 thì tắt bóng và làm mờ. Khi URL có `?fps=1` thì hiện số khung hình ở góc màn.
    - Khi `pcZonePlan` bỏ một khu: gỡ và giải phóng hết hình, vật liệu, canvas của khu đó (mỗi khu là một `Group` riêng).
    - Lô nào nằm giữa camera và bé thì làm mờ lô đó (độ trong 0,35), bé đi khỏi thì hiện lại.
    - Bán kính nhặt đồ `PC_PICK_R`.
    - Tạm dừng khi tab ẩn. `dispose()` giải phóng hết như `w3Create`.
  - `js/village-ui.js` thêm 6 nhánh tuỳ chọn trong cấu hình làng (không có thì chạy như cũ):
    - `C.create`: `vilBuild` gọi `await (C.create || w3Create)(cv, C.world)`, sau đó `await w.ready` nếu có.
    - `C.spawnAt === 'start'`: `vilStartPos` trả `C.map.start`.
    - `C.spots`: `vilSpawn` dùng `(C.spots || L.spots)[s]`.
    - `C.talkAt === 'meet'`: `vilGoNpc` đi tới `n.meet`; ngưỡng "đủ gần" là `C.talkNear || 2.2`.
    - `w.lift`: thay đoạn dời `camera.position.z`.
    - `C.buildMs`: hạn màn chờ, mặc định `VIL_BUILD_MS`.
  - `js/xmas-ui.js`:
    - `xmasPaperOn() → boolean`: đúng khi URL có `paper=1`; sai nếu không.
    - `xmasVillage = () => vilVillage(xmasPaperOn() && typeof XMAS_PAPER_UI !== 'undefined' ? XMAS_PAPER_UI : XMAS_UI)`.
  - `XMAS_PAPER_UI`: `Object.assign({}, XMAS_UI, {...})` với:
    - `create: (cv, world) => pcCreate(cv, {...world, town: XMAS_TOWN, zones: XMAS_ZONES, quality: pcQuality(pcProbe()), buildZone: xmasPaperZone})`;
    - `map: XMAS_PAPER_MAP`, `spots: XMAS_PAPER_MAP.spots`;
    - `spawnAt: 'start'`, `talkAt: 'meet'`, `talkNear: 6`, `around: null`, `buildMs: PC_BUILD_MS`;
    - `build: async () => {}` (cảnh do các khu tự dựng);
    - `fallback: XMAS_UI`.
- [ ] **Step 1: Viết test `tests/xmas-paper-ui.test.js`**. Dùng world giả như `setup()` trong `tests/xmas-ui.test.js`, với `pcCreate` giả trả world giả.
  - `không có cờ paper thì vào làng cũ (XMAS_UI), có ?paper=1 thì vào làng giấy`
  - `làng giấy: búp bê xuất hiện ở XMAS_PAPER_MAP.start dù còn việc`
  - `làng giấy: đồ để tìm sinh ở toạ độ XMAS_PAPER_MAP.spots, không phải XMAS_SPOTS`
  - `làng giấy: bấm nút nhân vật thì đi tới meet rồi nói chuyện`
  - `rời làng khi world giấy chưa ready thì world về muộn bị dispose, không dựng tiếp` (Review Focus 3)
  - Chạy lại test cũ: `tests/xmas-ui.test.js` vẫn PASS nguyên vẹn.
- [ ] **Step 2:** Chạy test → FAIL.
- [ ] **Step 3:** Viết các nhánh trong `village-ui.js`, `xmasPaperOn`, khung `XMAS_PAPER_UI`.
  - `xmasPaperZone(w, zone, my)` lúc này chỉ in nền (tuyết, phố lát đá) và rải cây thông thường tại các điểm `!T.walkable` trong khu.
  - Phải thoát ngay khi `my` khác lần dựng hiện tại (`vilGen`).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Viết `pcCreate` thật trong `js/paper3d.js`**, rồi kiểm bằng trình duyệt:
  - Chạy server (`node -e "import('./tests/e2e/serve.mjs').then(m=>m.serve(8080).then(r=>console.log(r.url)))"`), mở `/?paper=1`, vào làng Noel.
  - Kỳ vọng:
    - Làng hiện trong < 8 giây trên máy tính.
    - Chạm phố thì bé đi theo phố.
    - Đi sang phố Đông thì camera xoay về đông trong khoảng 1 giây.
    - Không lỗi console.
- [ ] **Step 6:** `npm run stamp`, rồi commit:
  - Thông điệp: `feat: paper world core behind ?paper=1 with street-following camera`.

### Task 6: Thư viện món giấy Noel (`js/xmas-paper-art.js`)

**Files:**
- Create: `js/xmas-paper-art.js`
- Modify: `index.html`: thêm trước `js/xmas-paper.js`
- Test: `tests/xmas-paper-art.test.js` (mới)

**Interfaces:**
- Consumes: `K` (`w.K` từ Task 5) gồm `P2.drawnPiece`, `P2.draw2`, `P2.shape`, `P2.roughen`, `P2.tierTips`, `P3.makeCard`, `P3.imageCard`, `P3.crossCard`, `P3.boxFold`.
- Produces:
  - `xmasArt(K) → A`, tạo lại cho mỗi lần dựng. Mọi hàm trả `[pts, paint]` hoặc một `THREE.Object3D`, đưa thẳng vào `w.card` hay `w.put`.
  - Món chép từ bản thử (`noel-spike-scene.js`, cùng tên):

    | Nhóm | Món |
    |---|---|
    | Đồ Noel | `present`, `candyCane`, `mailbox`, `sled`, `stall(awn, goods)`, `bigTree` |
    | Nhân vật | `santa`, `elf`, `penguin`, `snowman`, `reindeer`, `kid`, `gingerbread` |
    | Cảnh, nhóm K | `pine`, `bush`, `rock`, `drift`, `lamp`, `fence`, `hay`, `bench`, `barrel` |
    | Nhà | `house(opts)`: nhà hộp gấp, mái phủ tuyết |

  - Món mới:
    - `nutcracker()`: lính chì áo đỏ, mũ cao đen, kiểu tấm giấy như các nhân vật khác.
    - `gate()`: cổng làng.
    - Đồ để tìm: `item(id)` cho `present`, `sock`, `candy`, `cookie`, `flake`, `wreath`.
  - `house(opts)` phải in **đủ 4 mặt**:
    - mặt trước có cửa và cửa sổ;
    - mặt sau có cửa sổ;
    - hai đầu hồi có cửa sổ nhỏ.
  - `XMAS_ART_SIZE`: chiều cao (đơn vị thế giới) của từng nhân vật và món đồ, theo `GROW` của bản thử.
  - Ghi nguồn MIT ở đầu file cho các hàm vẽ chép từ `examples/countryside.js` và `examples/built-ground.js`.
- [ ] **Step 1: Viết test**. Test chạy trong node, không có canvas, nên chỉ kiểm danh sách:
  - `xmasArt có đủ món cho 4 nhân vật chính và 6 đồ để tìm` (truyền `K` giả, kiểm `typeof A[name] === 'function'`)
  - `XMAS_ART_SIZE có chiều cao cho mọi nhân vật chính, nhân vật chính cao hơn trẻ con`
- [ ] **Step 2:** Chạy test → FAIL.
- [ ] **Step 3:** Viết `js/xmas-paper-art.js`. Chép các hàm vẽ từ bản thử, đổi `import` thành `K.P2.xxx` và `K.P3.xxx`.
- [ ] **Step 4:** Chạy test → PASS.
- [ ] **Step 5:** `npm run stamp`, rồi commit:
  - Thông điệp: `feat: paper art pieces for the Christmas town`.

### Task 7: Quảng trường và phố Bắc, rồi cho người dùng thử trên máy tính bảng

**Files:**
- Modify: `js/xmas-paper.js` (`xmasPaperZone` dựng khu `plaza` và `n1..n4`; các khu khác vẫn là cảnh tạm)

**Interfaces:**
- Consumes: `A = xmasArt(w.K)` (Task 6); `XMAS_LOTS`, `XMAS_ZONES`, `XMAS_PAPER_MAP` (Task 3); `w.put`, `w.card`, `w.lamp`, `w.glow` (Task 5).
- Produces:
  - `xmasPaperZone(w, zone, my)` dựng mọi thứ của khu:
    - lô thuộc khu;
    - đèn đường so le mỗi 7 đơn vị;
    - cây, bụi, đá, đụn tuyết ở chỗ không đi được (mật độ như bản thử: cây xa phố, bụi và đá sát phố);
    - nhân vật đứng trang trí (chú lùn, trẻ con);
    - khói ống khói, ở mức `low` chỉ các nhà gần phố.
  - Nhân vật chính và đồ để tìm do `village-ui.js` đặt qua `npcObj` và `itemObj` của `XMAS_PAPER_UI`. Hai hàm này dùng `A.santa`, `A.snowman`, `A.reindeer`, `A.nutcracker`, `A.item(item.id)`.
  - Búp bê của bé dùng `imageCard` với ảnh bộ đồ.
- Nội dung (theo spec mục 3):
  - **Quảng trường:** cây thông lớn, quà, 8 đèn, 2 ghế, trẻ con. Không làm đoàn tàu ở đợt 1.
  - **Phố Bắc:**
    - đầu phố: cổng kẹo gậy;
    - xưởng quà có chú lùn khiêng quà; bưu điện có hòm thư;
    - nhà dân hai bên;
    - cuối phố: nhà ông già Noel và xe trượt chở quà.
  - Tuyết rơi bằng bông tuyết giấy (`life`), 140 bông ở mức `high`, 60 bông ở mức `low`.
- [ ] **Step 1:** Viết `xmasPaperZone` cho `plaza` và `n*`.
- [ ] **Step 2: Kiểm trên máy tính**
  - Chụp `/?paper=1` ở quảng trường và giữa phố Bắc (dùng `vilWorld.debug` để biết camera đang ở đâu).
  - Kỳ vọng:
    - Ảnh giống `noel-pho-plaza.png` và `noel-pho-dai-bac.png` về bố cục và phong cách.
    - Chờ < 8 giây trên máy tính.
    - Không lỗi console.
- [ ] **Step 3:** `npm test` → PASS. `npm run stamp`, rồi commit:
  - Thông điệp: `feat: paper plaza and north street for the Christmas town`.
- [ ] **Step 4: DỪNG, chờ người dùng thử trên máy chuẩn**
  - Đẩy lên `main`. Làng giấy vẫn ẩn sau cờ, bé không thấy.
  - Gửi người dùng đường dẫn `https://strongnguyen29.github.io/Minigames/?paper=1` và `...&fps=1` (hiện số khung hình/giây ở góc).
  - Nhờ người dùng ghi lại trên máy tính bảng Android:
    - thời gian màn chờ;
    - số khung hình khi đi giữa phố Bắc;
    - máy có nóng không;
    - ảnh chụp màn hình.
  - Theo kết quả:
    - Không đạt mục tiêu tốc độ hoặc thời gian chờ: chỉnh `PC_LEVELS.low` và `pcZonePlan` (`near`, kích thước khu) trước khi làm tiếp.
    - Chỉnh mãi không đạt: dừng lại, báo người dùng.

### Task 8: Ba phố còn lại, cảnh cuối phố, và dự phòng sang làng cũ

**Files:**
- Modify: `js/xmas-paper.js`, `js/village-ui.js` (dự phòng; nút cho bố mẹ trong `vilHome`), `js/xmas-ui.js`
- Test: `tests/xmas-paper-ui.test.js` (thêm test)

**Interfaces:**
- Consumes: như Task 7.
- Produces:
  - `xmasPaperZone` cho các khu `e*`, `w*`, `s*` và `forest`:
    - **Phố Đông:** sạp chợ (kẹo, bánh gừng, đồ chơi), tiệm bánh gừng. Cuối phố: hồ trượt băng in trên nền (mặt băng, vết nứt, vệt giày), chim cánh cụt, ghế, người tuyết.
    - **Phố Tây:** nhà gỗ, chuồng tuần lộc có hàng rào và cỏ khô. Cuối phố: đồi trượt tuyết nhiều lớp, trẻ con ngồi xe trượt.
    - **Phố Nam:** nhà dân. Cuối phố: cổng làng `A.gate()`, lính chì.
    - **`forest`:** cây thông dày, chỉ dựng phần gần bé.
    - Ngõ ở đợt 1 chỉ in nền tuyết giẫm (đi được), chưa có nhà hay điều bất ngờ.
  - Dự phòng trong `village-ui.js`: khi `C.fallback` có, các lỗi sau gọi `vilFallback(C)` thay cho `vilFail()`:
    - `C.create` bị từ chối (không nạp được kit hoặc three);
    - dựng quá `C.buildMs`;
    - `pcQuality` trả `'off'`: `XMAS_PAPER_UI.create` từ chối ngay với `Error('weak')`, không gọi `pcCreate`.

    `vilFallback(C)` làm hai việc: ghi `localStorage['be_vui_xmas_paper_v1'] = 'off'`, rồi `vilVillage(C.fallback)`.
  - `xmasPaperOn()` (đổi so với Task 5):
    - Trả sai khi `localStorage['be_vui_xmas_paper_v1'] === 'off'`, trừ khi URL có `paper=1`.
    - Trả đúng khi URL có `paper=1` hoặc hằng `XMAS_PAPER_DEFAULT` (khai báo trong `js/xmas-ui.js`) là đúng. Hằng này là `false` cho tới Task 10.
  - `vilHome(XMAS_UI)`: khi đã ghi `'off'`, hiện nút nhỏ "🧸 Thử lại làng giấy". Bấm thì xoá khoá rồi vào làng.
- [ ] **Step 1: Viết test**
  - `làng giấy không nạp được thì vào làng cũ và nhớ trên máy` (Review Focus 4): `pcCreate` giả bị từ chối → `vilCfg === XMAS_UI`, khoá `'off'`, không có `xfail`.
  - `làng giấy dựng quá hạn thì vào làng cũ, bản giấy về muộn tự giải phóng`
  - `máy quá yếu (pcQuality off) thì vào thẳng làng cũ, không gọi pcCreate`
  - `làng cũ cũng lỗi thì vẫn hiện Làng đang ngủ, không lặp vô hạn` (`XMAS_UI` không có `fallback`)
  - `đã nhớ off thì màn chọn đồ có nút Thử lại làng giấy; bấm thì xoá khoá`
  - `khoá be_vui_xmas_paper_v1 không vào bản lưu S và không đồng bộ` (`JSON.stringify(S)` không chứa khoá)
- [ ] **Step 2:** Chạy test → FAIL.
- [ ] **Step 3:** Viết phần dự phòng, rồi `xmasPaperZone` cho 3 phố còn lại.
- [ ] **Step 4:** `npm test` → PASS.
  - Chụp giữa và cuối mỗi phố bằng `/?paper=1`, so với `noel-pho-east.png`, `noel-pho-west.png`, `noel-pho-south.png` và `noel-pho-dai-dong.png`.
- [ ] **Step 5:** `npm run stamp`, rồi commit:
  - Thông điệp: `feat: finish the four paper streets and fall back to the classic village`.

### Task 9: e2e, công cụ đo, tài liệu

**Files:**
- Modify: `tests/e2e/smoke.mjs`, `CLAUDE.md` (mục 3D villages), `docs/superpowers/specs/2026-12-11-lang-noel-giay-design.md` (ghi chỗ đã lệch nếu có)

**Interfaces:**
- Consumes: `vilWorld.debug` (Task 5), `XMAS_PAPER_MAP` (Task 3).
- Produces: bước e2e mới cho làng giấy. Bước làng Noel cũ giữ nguyên.

- [ ] **Step 1: Thêm bước e2e cho làng giấy** (cả 3 khung nhìn)
  - Mở `/?paper=1`, vào làng Noel.
  - Chờ `vilReady` (tối đa 15 giây) và chụp `*-xmas-paper-plaza`.
  - Gọi `vilWorld.walkTo` tới giữa phố Đông, chờ tới nơi, kiểm `vilWorld.debug.yaw()` ≈ −90 (sai số 2°), chụp `*-xmas-paper-east`.
  - Gọi `xmasTalk` với một nhân vật và chụp hộp thoại.
  - Kiểm: không lỗi console, không cuộn ngang, nút không bị che.
- [ ] **Step 2: Thêm bước e2e "rời giữa lúc dựng"** (Review Focus 3)
  - Vào làng giấy rồi bấm ⬅️ ngay.
  - Chờ 5 giây: không lỗi console, `vilWorld` là null.
- [ ] **Step 3:** Chạy `npm run e2e` → PASS. Xem các ảnh trong `tests/e2e/shots/`.
- [ ] **Step 4: Sửa `CLAUDE.md`**, ngắn gọn:
  - làng Noel giấy và các file mới;
  - cờ `?paper=1`, `?pq=low|high`, `?fps=1`;
  - dự phòng và khoá `be_vui_xmas_paper_v1`;
  - kit trong `js/vendor/papercraft/` và quy tắc đổi tên thư mục khi sửa kit;
  - three 0.187.0.
- [ ] **Step 5:** `npm test` → PASS. `npm run stamp` nếu có đổi js. Commit:
  - Thông điệp: `test: e2e coverage for the paper Christmas village`.

### Task 10: Bật làng giấy cho bé (chỉ khi người dùng đồng ý)

**Files:**
- Modify: `js/xmas-ui.js` (`XMAS_PAPER_DEFAULT = true`)

- [ ] **Step 1: Xin người dùng đồng ý bật**
  - Người dùng xác nhận đã thử bản cuối trên máy tính bảng bằng `?paper=1`: đạt ≥ 30 khung hình/giây, chờ < 8 giây, đi đủ 4 phố, làm đủ 4 việc trong ngày.
  - Chưa xác nhận thì dừng ở đây.
- [ ] **Step 2:** Đặt `XMAS_PAPER_DEFAULT = true`. Sửa test `không có cờ paper thì vào làng cũ` thành `mặc định vào làng giấy; đã nhớ off thì vào làng cũ`.
- [ ] **Step 3:** `npm test` và `npm run e2e` → PASS.
  - Bước e2e của làng Noel cũ giờ chạy với khoá `'off'` có sẵn trong localStorage.
- [ ] **Step 4:** `npm run stamp`, rồi commit:
  - Thông điệp: `feat: make the paper Christmas village the default`.
