# Làng Noel kiểu giấy pop-up: thiết kế

Ngày: 2026-12-11

## Ý tưởng và lý do

Người dùng thấy làng Noel 3D hiện tại **đơn điệu**: bản đồ nhỏ hình bầu dục, ít cảnh, chỉ 4 nhân vật đứng yên, phần lớn là nền tuyết trống. Mục tiêu là **làm làng thú vị hơn**, có nhiều thứ để bé khám phá, và dựng lại toàn bộ theo **phong cách mô hình giấy pop-up** như repo tham khảo [xikhar/papercraft](https://github.com/xikhar/papercraft) (giấy phép MIT). Làm **làng Noel trước**. Làng Tết và Trung Thu đổi theo sau, trong một thiết kế khác.

Bố cục mới là **một thị trấn kéo dài**: một quảng trường chính, 4 phố dài đi về 4 hướng, các ngõ nhỏ nối các phố với nhau. Camera **tự xoay nhìn về cuối phố** bé đang đi.

Ảnh bản thử (dựng bằng kit papercraft, ngoài app, bỏ đi được) nằm ở `docs/superpowers/mockups/`:
- `noel-giay-ngay.png`, `noel-giay-hoang-hon.png`: phong cách giấy (bố cục cũ).
- `noel-pho-*.png`: quảng trường và 4 phố, camera nhìn về cuối phố.
- `noel-pho-dai-*.png`: phố dài gấp 3 (bố cục đã chốt): toàn cảnh, giữa phố Bắc, giữa phố Đông.

Mã bản thử để tham khảo (không phải mã app): thư mục nháp của phiên, `spike/assets/templates/noel/scene.js`. Bản sao nằm ở `docs/superpowers/mockups/noel-spike-scene.js`.

Thành công nghĩa là: bé vào làng thấy ngay một thị trấn Noel đông vui bằng giấy, muốn đi hết các phố và ngõ để xem có gì, chạm vào các nhân vật phụ cho vui; việc đố và tìm đồ hằng ngày vẫn chạy như cũ; **máy tính bảng Android tầm trung** của bé chạy mượt; đợt 1 có trước Noel (24/12/2026).

## Mục tiêu

- Dựng lại **toàn bộ cảnh làng Noel theo phong cách giấy**: mọi thứ là tấm bìa có độ dày, in hoa văn nhiều lớp, viền cắt nâu sẫm, đứng lên từ nền giấy in, bóng mềm màu xanh tím trên tuyết, ống kính kiểu chụp mô hình thu nhỏ.
- **Bố cục thị trấn**: quảng trường, 4 phố dài, 2 vòng ngõ, rừng thông bao quanh (chi tiết bên dưới).
- **Camera xoay theo phố**, nhìn về cuối phố.
- **Thêm nhiều nhân vật phụ để chạm cho vui** (không cho sao).
- **Cảnh sống động**: tuyết rơi, khói ống khói, chim bay, đèn lấp lánh, thú nhỏ đi lại, nhà cửa bật dựng lên khi vào làng.
- Việc hằng ngày giữ nguyên: 4 nhân vật chính, đố 3 câu hoặc tìm 3 món, tối đa 15 sao/ngày.

## Không làm lần này

- Đổi làng Tết và làng Trung Thu sang kiểu giấy (làm sau, thiết kế riêng). Hai làng này **giữ nguyên** cách dựng hiện tại.
- Thêm việc có sao, đổi luật sao, đổi câu đố, đổi kho đồ để tìm.
- Nhạc riêng cho làng Noel.
- Điều khiển mới (kéo để xoay camera, cần điều khiển, phím). Bé vẫn chỉ chạm để đi.
- Phương tiện đi nhanh (xe trượt, tàu chở bé). *(mình quyết: để sau nếu phố dài làm bé mệt)*

## Những điều không được xảy ra

- **Bé bị lạc hoặc kẹt.** Chạm vào đâu cũng phải đi được tới đó theo phố hoặc ngõ, không đứng ì trước một bức tường nhà. Luôn thấy được hướng tới nhân vật đang có việc.
- **Chóng mặt.** Camera xoay chậm, chỉ khi đổi phố; không lật 180° khi bé quay đầu.
- **Lộ "mặt cắt" của giấy.** Không tấm giấy phẳng nào bị nhìn thấy ngang cạnh (mỏng như sợi chỉ) khi camera xoay.
- **Máy giật, nóng hay treo.** Không bắt bé chờ lâu ở màn "Kuromi đang dẫn đường…". Không vượt giới hạn bộ nhớ canvas (Android tầm trung, Safari).
- **Làm hỏng làng Tết, làng Trung Thu**, cách lưu `S.xmas`, đồng bộ nhiều máy, hay màn "Làng đang ngủ" khi không có WebGL.
- **Copy nội dung của repo tham khảo** (ảnh gallery, nhân vật mẫu). Chỉ dùng thư viện (plumbing) theo MIT, nội dung làng tự vẽ.

## Ràng buộc từ dự án

(Đọc `CLAUDE.md` trước.)

- Script cổ điển chung phạm vi toàn cục, thứ tự trong `index.html` quan trọng, file mới thêm vào `index.html` **và** `FILES` của test cần nó. Không có bundler.
- Three.js hiện là **0.170.0** qua import map trong `index.html`, chỉ nạp khi vào làng (`w3Load()` trong `js/world3d.js`). Kit papercraft được thử với **r187** và là ES module (`import * as THREE from 'three'`).
- Lõi 3D hiện tại `w3Create(canvas, opts)` trả về `world` với: `THREE`, `camera`, `model`, `group`, `instances`, `npc`, `pickup`, `player`, `onTap`, `onPickup`, `onFrame`, `walkTo`, `obstacles`, `dispose`. `js/village-ui.js` (dùng chung 3 làng) gọi `w3Create(cv, C.world)` rồi dùng các hàm này. Đi lại hiện là **đường thẳng + trượt quanh vòng tròn vật cản**, không tìm đường (`vilWalk`, `cfg.around`).
- Màn chờ có hạn `VIL_BUILD_MS = 25000` ms: quá hạn thì báo "Làng đang ngủ".
- Sau khi sửa `js/`/`css/` phải chạy `npm run stamp`. Module nạp động (kit) không đi qua cơ chế `?v=` của `stamp`: cần gắn phiên bản vào URL khi `import()` để tránh cache cũ.
- Bé chơi làng trên **máy tính bảng Android tầm trung** (Chrome). Đây là máy chuẩn để đo độ mượt và thời gian chờ. GPU tầm trung (Mali/Adreno) yếu hơn máy tính nhiều: bóng mềm, làm mờ ống kính và hàng trăm canvas in giấy là phần nặng nhất. App vẫn phải chạy được trên iPhone/iPad (PWA, Safari giới hạn diện tích và bộ nhớ canvas), nhưng không phải máy chuẩn.
- Test: `tests/xmas*.test.js`, `tests/world3d.test.js`, `tests/village.test.js` và bước làng Noel trong `tests/e2e/smoke.mjs` đang dựa vào `XMAS_MAP`, `XMAS_SPOTS`, `w3Create`.
- Giọng: câu mới thêm vào `LINES` (`js/lines.js`), người dùng tự sinh mp3 (`voice:export` → `voice:generate` → `voice:manifest`). Chưa có mp3 thì đọc bằng giọng máy.

## Những gì người dùng đã quyết định

1. Làm **làng Noel trước**.
2. **Phong cách giấy** như repo papercraft (đã duyệt qua ảnh bản thử).
3. Nhân vật mới **chỉ để chạm cho vui**, không thêm việc có sao.
4. **Bố cục**: một quảng trường chính, **4 phố đi về 4 hướng**, **các ngõ nhỏ nối các phố**.
5. Phố **dài gấp 3** bản thử đầu tiên (như ảnh `noel-pho-dai-toan-canh.png`).
6. **Camera xoay theo phố, nhìn về cuối phố**; chỉ xoay khi đổi phố, đi ngược về thì không lật.
7. Máy chính của bé là **máy tính bảng Android tầm trung**.
8. **Cần kịp Noel**: chia làm hai đợt (xem "Hai đợt").
9. **Giữ làng Noel cũ làm dự phòng**: máy quá yếu hoặc làng giấy dựng lỗi thì tự vào làng cũ.

## Các cách làm đã cân nhắc

1. **Đưa thư viện papercraft vào repo và nâng three.js lên bản kit hỗ trợ** *(chọn)*. Dùng lại `paperkit-2d.js` (in giấy bằng canvas), `paperkit-3d.js` (tấm bìa có độ dày, hinge pop-up, ánh sáng giấy, bóng mềm, ống kính), `paper-motion.js`, `paper-life.js`. Ưu: đúng như ảnh bản thử (bản thử dựng đúng bằng kit này), đỡ tự viết phần khó (vật liệu giấy, in nhiều lớp, viền cắt, hinge). Nhược: kit nặng, phải nâng three.js cho cả app (làng Tết, Trung Thu cũng chạy trên bản mới), phải hạ hiệu ứng trên máy tính bảng tầm trung, phải tự viết lớp ghép vào `village-ui.js` vì `harness.js` của kit là khung demo (đi bằng phím, camera cố định).
2. **Tự viết bộ "giấy nhẹ" trên three.js 0.170**, học cách làm từ kit nhưng không nhập kit. Ưu: nhẹ, không đụng hai làng kia. Nhược: rất nhiều việc để đạt được vẻ ngoài trong ảnh, dễ ra "giấy giả" (vector phẳng), lệch so với bản thử người dùng đã duyệt.
3. **Giữ mô hình Kenney/khối cơ bản, chỉ thêm nội dung và bố cục mới.** Rẻ nhất nhưng không đáp ứng yêu cầu phong cách giấy. Loại.

Người dùng giao phần "cách làm" cho người viết; chọn cách 1 vì nó cho đúng vẻ ngoài đã duyệt với ít rủi ro sai lệch nhất.

## Thiết kế chi tiết

Mục ghi *(mình quyết)* là lựa chọn của người viết, người dùng chưa duyệt riêng; cứ theo đó trừ khi có lý do rõ ràng để đổi.

### 1. Thư viện và phiên bản three.js

- Chép `skills/papercraft/assets/lib/` (6 file) vào **`js/vendor/papercraft/`** kèm `LICENSE` (MIT) và một dòng ghi nguồn, commit gốc. Có thể sửa kit tại chỗ (ghi chú chỗ sửa). Không chép gallery, examples, scripts. Hàm vẽ mẫu trong `examples/countryside.js` (cây thông, bụi, đá, gỗ…) và `boxHouse` trong `examples/built-ground.js` thì **chép phần cần dùng** sang file của làng, sửa theo làng.
- **Nâng import map lên three 0.187.0** cho cả app *(mình quyết)*. Kiểm tra làng Tết và Trung Thu vẫn chạy và trông như cũ (e2e có sẵn chụp ảnh cả hai). Nếu bản mới làm hỏng chúng mà không sửa nhanh được thì dừng lại hỏi.
- Kit là ES module: nạp bằng `import()` động giống `w3Load()`, URL kèm `?v=<app-version>` (đọc từ `<meta name="app-version">`).

### 2. Lõi thế giới giấy

Một lõi mới cho làng Noel (gợi ý tên `js/paper3d.js`, script cổ điển, chỉ chạm tới three/kit bên trong hàm như `world3d.js`) với **cùng giao diện `world`** mà `village-ui.js` đang dùng (`camera`, `npc`, `pickup`, `player`, `onTap`, `onPickup`, `onFrame`, `walkTo`, `dispose`…), để `village-ui.js` gần như không phải sửa. Làng Tết/Trung Thu vẫn dùng `w3Create`. Cấu hình làng chọn lõi (ví dụ `cfg.engine = 'paper'`) *(mình quyết)*.

Lõi giấy gồm:
- Renderer, nền giấy in, đèn chính + đèn phụ kiểu giấy (`paperLights`), bóng mềm, ống kính (`PaperPost`), lấy từ kit; vòng render, tạm dừng khi ẩn tab, `dispose()` giải phóng hết như `w3Create`.
- **Mức chất lượng** *(mình quyết)*: tự chọn theo máy, có thể ép bằng tham số.
  - Thấp (**mặc định cho máy tính bảng Android tầm trung**, iPhone, iPad cũ): DPR ≤ 1.25, bóng 1024, không AO, ống kính ít mẫu (taps ~16) hoặc tắt làm mờ, in giấy độ phân giải 0.6–0.75.
  - Vừa/cao (máy tính, iPad chip M): như kit (bóng 2048/4096, ống kính đầy đủ).
  - Mức thấp phải giữ **≥ 30 khung hình/giây** trên máy tính bảng của bé khi đi giữa phố. Nếu vài giây đầu đo được dưới ~20 khung hình/giây thì tự hạ thêm (tắt bóng, tắt làm mờ) *(mình quyết)*.
- **Dựng theo khu (streaming)**: chia làng thành các khu (quảng trường, mỗi phố 3–4 đoạn, mỗi đoạn ngõ). Vào làng chỉ dựng khu quanh chỗ bé xuất hiện và khu kề bên, cho bé chơi ngay; các khu khác dựng dần ở nền khi bé đi tới gần (trước khi camera nhìn thấy). Khu xa có thể thu dọn để giữ bộ nhớ. Màn chờ phải xong **dưới ~8 giây trên máy tính bảng của bé**, luôn dưới `VIL_BUILD_MS`.
- **Nền in theo ô**: nền giấy (tuyết, phố lát đá, ngõ, quảng trường, hồ băng) in thành nhiều tấm nhỏ theo khu, mỗi canvas ≤ 4096×4096, không in một tấm khổng lồ như bản thử.
- **Pop-up**: khi một khu được dựng, các tấm giấy bật dựng lên theo hinge (nảy nhẹ, so le), như bản thử. Khi bé đi tới khu mới cũng vậy.
- **Cờ bật/tắt** *(mình quyết)*: trong lúc làm, làng giấy nằm sau một cờ (ví dụ `?paper=1` hoặc một hằng số), mặc định vẫn là làng cũ, để mỗi lần đẩy lên `main` (lên GitHub Pages ngay) bé không gặp làng làm dở. Bật cho mọi người khi xong.

### 3. Bố cục thị trấn

Trục x sang đông, z về nam. **Ảnh người dùng đã duyệt là chuẩn, không phải con số**: khi số liệu dưới đây lệch với bản thử thì theo bản thử. Các hằng số trong `docs/superpowers/mockups/noel-spike-scene.js` (`PLAZA`, `ROAD`, `LANE`, `ROADS`, `RINGS`, `POND`, vị trí nhà và nhân vật) là bố cục tham chiếu. Trong bản thử búp bê cao khoảng **5,1 đơn vị**; gọi chiều cao búp bê là `h`, các số dưới đây quy theo `h` (làm tròn) để chuyển sang thang đo của app *(mình quyết)*.

- **Quảng trường** tròn, bán kính ~1,8 h (`PLAZA.r = 9`), lát đá. Giữa là **cây thông lớn** (cao ~5 h, hai tấm cài chéo, quả châu, ngôi sao), quà dưới gốc, vòng 8 đèn, 2 ghế, vài trẻ con. Đoàn tàu chạy vòng quanh cây như làng cũ *(mình quyết; bỏ nếu khó làm bằng giấy)*.
- **4 phố chính**, mỗi phố dài ~18–30 h tính từ mép quảng trường (`ROADS`: bắc 158, tây 152, đông 140, nam 100 đơn vị tính từ tâm), lòng phố lát đá rộng ~0,8 h (`ROAD = 2.1` là nửa bề rộng), tuyết đọng mép phố. Tốc độ đi chỉnh sao cho bé đi hết phố dài nhất mất khoảng **25–30 giây** *(mình quyết)*. Nhà nối nhau hai bên, mặt nhà quay ra phố, khoảng 1,8 h một căn, chừa chỗ ngõ cắt ngang. Đèn đường so le hai bên, khoảng 1,4 h một cột.
  - **Phố Bắc, "phố Ông già Noel"**: cổng kẹo gậy ở đầu phố, xưởng quà của các chú lùn (mái xanh lá, các chú lùn khiêng quà), bưu điện (mái xanh dương, hòm thư đỏ, chú lùn đưa thư), nhà dân. **Cuối phố: nhà ông già Noel** (căn lớn nhất), ông đứng trước cửa, xe trượt chở quà.
  - **Phố Đông, "phố Chợ"**: nhiều sạp chợ mái sọc (kẹo, bánh gừng, đồ chơi), tiệm bánh gừng, khách đi chợ. **Cuối phố: hồ trượt băng** (in trên nền: mặt băng, vết nứt, vệt giày) với chim cánh cụt trượt, ghế ven hồ, **người tuyết**.
  - **Phố Tây, "phố Rừng"**: nhà gỗ, **chuồng tuần lộc** có hàng rào, cỏ khô, các chú tuần lộc. **Cuối phố: đồi trượt tuyết** (các lớp đồi giấy xếp chồng), trẻ con ngồi xe trượt.
  - **Phố Nam, "cổng làng"**: nhà dân hai bên. **Cuối phố: cổng chào** (cột gỗ, bảng đỏ, vòng lá thông), **lính chì gác cổng**. *(mình quyết: bé xuất hiện ở mép nam quảng trường, camera nhìn về bắc, để vừa vào đã thấy cây thông; không bắt đi từ cổng.)* Test hiện có "vào làng đứng gần nhân vật còn việc" đổi lại theo chỗ xuất hiện mới.
- **Ngõ**: hai vòng cung, mỗi vòng 4 đoạn nối các phố kề nhau. Vòng trong cách tâm ~5,5 h (`RINGS[0] = 28`, gần quảng trường), vòng ngoài ~16,5 h (`RINGS[1] = 84`, khoảng giữa phố). Ngõ hẹp (~0,4 h, `LANE = 1.0` là nửa bề rộng), nền tuyết giẫm. Nhà nhỏ một bên ngõ quay mặt vào ngõ. Mỗi đoạn ngõ có 2–3 "điều bất ngờ": mèo ngủ trên thùng gỗ, cú đậu, thỏ, đống tuyết, đèn, người tuyết nhỏ. Ngõ là đường tắt giữa các phố.
- **Ngoài thị trấn**: rừng thông phủ tuyết dày, đụn tuyết, đá; không đi vào được.
- **Bốn nhân vật chính ở bốn cuối phố** *(mình quyết)*: ông già Noel (Bắc), người tuyết (Đông, bên hồ), tuần lộc (Tây, trước đồi hoặc cạnh chuồng), lính chì (Nam, ở cổng).
- **14 chỗ giấu đồ** rải đều: mỗi phố 2–3 chỗ, mỗi vòng ngõ vài chỗ, không ở sau nhà (camera nhìn không thấy), không ở trên đường đi chính giữa phố.

Bản thử có số liệu cụ thể (`ROADS`, `RINGS`, vị trí nhà) để tham khảo; người làm được chỉnh cho đẹp, miễn giữ đúng cấu trúc trên.

### 4. Đi lại

Bé vẫn **chạm để đi** (`onTap` → `walkTo`). Thay đường thẳng bằng **tìm đường theo mạng phố**:

- Mạng đi được là đồ thị gồm quảng trường, các phố và các đoạn ngõ. Chạm vào đất thì lấy điểm đi được gần nhất trong mạng (trên phố, ngõ, quảng trường hoặc khoảng sân trước nhà), tìm đường ngắn nhất theo đồ thị rồi đi theo các điểm đó.
- Chạm vào nhân vật hay đồ vật thì đi tới điểm đi được gần nó nhất rồi dừng cách một đoạn (như `stopDist` hiện tại).
- Nhà, sạp, cây là vật cản; búp bê không đi xuyên. Va chạm vẫn có thể dùng vòng tròn như `w3Move` cho đồ nhỏ.
- `vilWalk`/`cfg.around` của làng cũ không dùng cho làng giấy; logic tìm đường là hàm thuần (không cần WebGL) để test bằng `node:test`.

### 5. Camera

- Nhìn chéo xuống như bây giờ (~47–50°), đi theo bé, khoảng cách sao cho búp bê cao chừng 8–12 % chiều cao màn hình khi đứng giữa phố.
- **Hướng nhìn theo vùng bé đang đứng**: phố Bắc → bắc; phố Đông → đông; phố Tây → tây; phố Nam → nam (nhìn về cổng). **Quảng trường và ngõ: giữ hướng của phố vừa rời**, tới phố mới mới đổi *(mình quyết)*. Lúc vào làng bé đứng ở mép nam quảng trường, camera nhìn về bắc (thấy cây thông). Chỉ tính là "vào phố" khi bé đã đi quá mép quảng trường hoặc vòng ngõ một đoạn (~1 h), ra khỏi phố cũng vậy, để đứng sát ranh không làm camera đổi qua đổi lại. Như vậy từ quảng trường đi sang phố Nam, camera xoay 180° **một lần**, khi bé đã thật sự bước vào phố Nam; chấp nhận được vì bé chủ động đổi phố và camera xoay chậm.
- Đổi hướng: xoay mượt khoảng 1 giây, không giật. Không lật theo hướng bé quay mặt.
- **Đèn chính xoay cùng camera** để bóng luôn đổ sang bên và ra sau như ảnh bản thử.
- **Tấm giấy phẳng tự quay về phía camera** (nhân vật, bụi, sạp, đèn, quà…) khi camera đổi hướng: quay mượt cùng lúc với camera. Cây là hai tấm cài chéo nên giữ nguyên hoặc quay theo (`crossTurn` của kit). Nhà là hộp gấp, nhìn mọi phía được: **phải in cả 4 mặt** (mặt trước có cửa, mặt sau có cửa sổ, hai đầu hồi).
- Nếu nhà vẫn che bé (hiếm, vì camera nhìn dọc phố) thì làm mờ nhà đó.
- Màn dọc (điện thoại cầm dọc) giữ ống kính theo cạnh ngắn như kit làm sẵn.

### 6. Nhân vật và đồ vật

- **Búp bê của bé**: giữ **ảnh bộ đồ đã chọn** (cutout từ tiệm thời trang, `vilOutfit().src`) làm tấm giấy có viền cắt, dùng `imageCard` của kit *(mình quyết)*, không thay bằng búp bê vẽ như bản thử. Nhún khi đi, quay mặt về phía camera.
- **4 nhân vật chính**: vẽ lại bằng giấy (bản thử có ông già Noel, người tuyết, tuần lộc; lính chì vẽ mới). Giữ dấu `❗`/`✓` trên đầu, hộp thoại, lời thoại như cũ. Kích thước lớn hơn nhân vật phụ một chút để dễ nhận ra.
- **Nhân vật phụ chạm cho vui**: ít nhất **15 nhân vật** (chú lùn, trẻ con, chim cánh cụt, bánh gừng, mèo, cú, thỏ, cún…), rải khắp các phố và ngõ, không trùng quá 3 cái giống hệt trong một khung hình. Chạm vào thì: nhảy lên (hinge nảy), một tiếng vui nhỏ, và nói một câu ngắn (nhóm lời mới, ví dụ `xmas_fun_<loại>_1..3`, chọn ngẫu nhiên). Không cho sao, không lưu gì. Bé đang đi tới chỗ khác thì chạm nhân vật phụ không làm bé đổi đường *(mình quyết)*.
- **Đồ để tìm** (hộp quà, tất, kẹo gậy, bánh gừng, bông tuyết, vòng nguyệt quế): vẽ lại bằng giấy, vẫn lấp lánh và nhún như bây giờ.
- **Cảnh sống**: tuyết rơi bằng bông tuyết giấy, khói ống khói (đĩa giấy xoắn, nhỏ, không che camera), chim bay ngang, chim cánh cụt trượt trên hồ, thú nhỏ đi lại theo `paper-life`. Có thể tắt bớt ở mức chất lượng thấp.

### 7. Lưu và đồng bộ

Không đổi dạng `S.xmas` (`{day, done, found, bonus}`) và `mergeVillage`. `makeVillage` chỉ dùng **số lượng** chỗ giấu để chọn chỉ số (`plan.spots`); toạ độ lấy từ danh sách của giao diện (`L.spots[s]`). Vì vậy làng giấy có **danh sách toạ độ riêng, đúng 14 chỗ**, làng cũ giữ `XMAS_SPOTS` của nó; cùng một `S.xmas` dùng được cho cả hai. Nếu trong một ngày bé chuyển giữa hai làng, chỉ số đã nhặt vẫn hợp lệ (chỉ là chỗ giấu ở vị trí khác), chấp nhận được.

### 7b. Làng cũ làm dự phòng

- Làng Noel cũ (khối và mô hình Kenney, `w3Create`, `XMAS_MAP`, đoàn tàu, test hiện có) **giữ nguyên**.
- Vào làng Noel thì thử làng giấy trước. Chuyển sang làng cũ khi: không nạp được kit hoặc three bản mới; dựng khu đầu tiên lỗi hoặc quá ~12 giây; máy báo yếu rõ ràng (không có WebGL2, hoặc `deviceMemory` ≤ 2 GB nếu trình duyệt có báo) *(mình quyết các ngưỡng)*. Nhớ lựa chọn này trên máy (localStorage, không đồng bộ) để lần sau vào thẳng làng cũ, có cách cho bố mẹ thử lại làng giấy *(mình quyết)*.
- Không có WebGL thì vẫn là màn "Làng đang ngủ" như bây giờ.
- Hai làng dùng chung nhân vật chính, lời thoại, câu đố, việc hằng ngày và sao.

### 7c. Hai đợt

**Đợt 1, trước Noel 24/12:**
- Thư viện kit, nâng three.js, lõi giấy (mức chất lượng thấp chạy được trên máy tính bảng), dựng theo khu, cờ bật/tắt, dự phòng sang làng cũ.
- Quảng trường, 4 phố dài với nhà và cảnh cuối phố, rừng quanh làng.
- Tìm đường (trên phố và quảng trường; ngõ có thể đơn giản), camera xoay theo phố.
- Búp bê của bé, 4 nhân vật chính, đồ để tìm, 14 chỗ giấu. Việc hằng ngày chạy trọn.
- Tuyết rơi, khói ống khói, pop-up khi dựng.
- Kiểm thử, bật cờ cho bé **sau khi người dùng thử trên máy tính bảng** và thấy ổn.

**Đợt 2, sau Noel:**
- Hai vòng ngõ đầy đủ với nhà nhỏ và điều bất ngờ.
- Nhân vật phụ chạm cho vui (15+), lời thoại và giọng của họ.
- Cảnh sống thêm: chim bay, thú đi lại, chim cánh cụt trượt.
- Mức chất lượng vừa/cao tinh chỉnh.

Nếu đợt 1 không kịp trọn, ưu tiên theo thứ tự: chạy mượt và không lỗi > việc hằng ngày đầy đủ > đủ 4 phố > trang trí.

### 8. Giọng

Thêm nhóm lời cho nhân vật phụ vào `LINES`. Người dùng tự sinh mp3 sau. Không đổi lời của 4 nhân vật chính.

### 9. Kiểm thử

- Unit test (`node:test`, không WebGL): dữ liệu bản đồ (chỗ giấu và nhân vật nằm trên vùng đi được, không trong nhà), tìm đường (đi được từ chỗ xuất hiện tới mọi nhân vật và mọi chỗ giấu, không xuyên nhà), chọn hướng camera theo vị trí (kể cả vùng đệm), chọn mức chất lượng.
- Cập nhật test hiện có đang dựa vào bố cục cũ (`tests/xmas-ui.test.js`, `tests/world3d.test.js` nếu đổi) cho đúng bố cục mới; test làng Tết/Trung Thu giữ nguyên và phải qua.
- e2e (`tests/e2e/smoke.mjs`): vào làng Noel, chụp ảnh, không lỗi console, nói chuyện với một nhân vật; chạy cả làng Tết và Trung Thu sau khi nâng three.js. Chụp thêm ảnh ở một phố khác để thấy camera đã xoay.
- Đo trên máy tính bảng Android của bé (người dùng tự kiểm, trước khi bật cờ): thời gian màn chờ, độ mượt khi đi giữa phố, máy không nóng. Nên có một bản chỉ có lõi + quảng trường + một phố để người dùng thử sớm, trước khi làm hết cảnh *(mình quyết)*.
- Test dự phòng: kit nạp lỗi hoặc dựng quá hạn thì vào làng cũ, không kẹt màn chờ.

## Để người làm tự quyết

- Cấu trúc file cụ thể (bao nhiêu file, tên file), miễn đúng thứ tự nạp và `FILES` của test.
- Số liệu bố cục chính xác, màu, hoa văn, hình dáng từng món, miễn giữ phong cách và cấu trúc ở trên.
- Cách chia khu để dựng dần và ngưỡng khoảng cách.
- Thuật toán tìm đường (đồ thị điểm, lưới…).
- Giữ hay bỏ đoàn tàu quanh cây thông.
- Phần nào của `harness.js` trong kit đáng chép lại (bản thử dùng nguyên harness, app thì không).
