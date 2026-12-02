# Làng Trung Thu (3D): thiết kế

Ngày: 2026-12-02

## Ý tưởng

Bản đồ 3D thứ ba, chủ đề **Tết Trung Thu**, **làm theo khuôn làng Tết** (xem `2026-11-07-lang-tet-3d-design.md`): chọn bộ đồ, vào làng, gặp 4 nhân vật, đố 3 câu hoặc đi tìm 3 món, tối đa 15 sao/ngày, cộng thêm vào sao của làng Noel và làng Tết. Điểm khác: **cảnh đêm có trăng rằm**.

Người dùng quyết định: theo khuôn làng Tết, cảnh đêm có trăng. Mọi chỗ còn lại là lựa chọn của người viết.

## Không làm

- Cơ chế chơi mới (rước đèn tương tác, làm bánh…). Chỉ có đố và tìm đồ như hai làng kia.
- Giới hạn theo mùa. Làng mở quanh năm, nên không gắn với năm cụ thể nào.
- Nhạc riêng: tiệm âm thanh chưa có bài Trung Thu, nên làng phát nhạc nền chung. Muốn có nhạc riêng thì tải bài lên R2 rồi thêm `music.theme('vil-trungthu', radioUrl({file:'songs/...'}))` cuối `js/trungthu-ui.js`.

## Thiết kế

- **Nhân vật:** Chị Hằng 👸 (xưng chị, gọi bé là em), Chú Cuội 👨 (chú/con), Thỏ Ngọc 🐰 (tớ/bạn), Bác làm đèn 👴 (bác/con, dùng giọng ông già qua `LINE_VOICES`).
- **Đồ để tìm:** đèn ông sao ⭐, bánh trung thu 🥮, mặt nạ 🎭, quả bưởi 🍈, trống con 🥁. 14 chỗ giấu.
- **Bố cục:** giữa làng là **mâm cỗ trông trăng** (mâm đỏ, bánh nướng, bánh dẻo, bưởi, hồng, con chó làm từ múi bưởi) trên sân be, có vòng đèn lồng giấy và dây đèn lồng. Bắc: sạp bánh, cây đa của chú Cuội, nhà mái ngói. Đông: phố đèn với ba sạp (đèn ông sao, đèn cá chép, mặt nạ và trống). Tây: ao trăng có bóng trăng lung linh và vườn bưởi. Nam: cổng chào "Làng Trung Thu".
- **Cảnh đêm:** `w3Create` có thêm `night` (ánh trăng xanh nhạt thay nắng), `fog:[gần,xa]` (mép xa chìm vào màu trời) và hạt `'fireflies'` (đốm sáng vàng bay lên). Mặc định không đổi, nên Noel và Tết giữ nguyên. Đèn lồng, đèn ông sao, đồ để tìm, Chị Hằng và Thỏ Ngọc tự phát sáng nhẹ để ban đêm vẫn nhìn rõ. Có 3 đèn điểm ấm ở mâm cỗ, phố đèn và ao.
- **Mặt trăng:** camera nhìn chéo xuống 50° nên bầu trời không bao giờ lọt vào khung hình 3D. Vì vậy trăng rằm là một lớp trang trí CSS (`.xmoon`) phủ ở góc trên bên phải, qua tuỳ chọn mới `deco` của `village-ui.js`.
- **Model:** `js/trungthu-models.js` (`ttKit`) lấy lại cây, tre, nhà, cổng và dây đèn từ `tetKit` với tuỳ chọn mới `{glow:true}`, rồi thêm phần riêng.
- **Câu đố:** `js/trungthu-quiz.js`, 88 câu, id `ttq001…`, chỉ thêm vào cuối. Chủ đề: date, legend, lantern, food, custom, moon, manners, math. Không có ma quỷ, không có nghi lễ, không có chi tiết khác nhau tùy vùng, không có "năm nay".
- **Lưu và đồng bộ:** `S.trungthu` cùng dạng với `S.tet`, được gộp bằng `mergeVillage`.

## File

`js/trungthu-quiz.js`, `js/trungthu.js` (`TT_V`), `js/trungthu-models.js` (`ttKit`), `js/trungthu-ui.js` (`TT_MAP`, `TT_UI`, `ttHome/ttVillage/ttTalk`). Test: `tests/trungthu*.test.js`, thêm bước e2e.

## Việc người dùng tự làm

Sinh giọng cho các nhóm lời `trungthu_*`: chạy `npm run voice:export` → `voice:generate trungthu_` → `voice:manifest`. Khi chưa có mp3 thì app đọc bằng giọng máy.
