# Hóa Học 12 Studio — Bản GitHub Pages (v2.0)

Ứng dụng luyện đề Hóa Học 12 THPT với **594 câu hỏi**, **116 sơ đồ WebP sắc nét**, tách dữ liệu hoàn toàn ra JSON theo chuyên đề/đề thi.

## Cấu trúc thư mục
- `index.html` — Khung giao diện chính
- `styles.css` — Giao diện sáng/tối, bảng biểu, thẻ đề, responsive mobile
- `data-manager.js` — Tải `manifest.json`, cache dữ liệu, kiểm tra lỗi & chống XSS khi nhập JSON
- `app.js` — Logic luyện tập, thi thử chuẩn Bộ GD&ĐT, Tạo đề tự chọn, chống lặp câu & thống kê điểm yếu
- `data/manifest.json` — Danh mục 17 bộ đề
- `data/*.json` — 17 file dữ liệu câu hỏi độc lập
- `images/*.webp` — 116 hình minh họa WebP chất lượng cao

## Cách đưa lên GitHub Pages (khoảng 3 phút)
1. Đăng nhập **github.com**, bấm dấu **`+`** góc trên phải → **New repository**.
2. Đặt tên kho (ví dụ: `hoa-12`), chọn **Public**, bấm **Create repository**.
3. Bấm **uploading an existing file**, giải nén file `.zip` này và **kéo toàn bộ các file & thư mục bên trong** (`index.html`, `styles.css`, `app.js`, `data-manager.js`, `.nojekyll`, `data/`, `images/`) vào khung tải lên → bấm **Commit changes**.
4. Vào tab **Settings** → mục **Pages** → dưới *Branch* chọn **`main`** / **`/(root)`** → bấm **Save**.
5. Chờ 1–2 phút, GitHub sẽ hiện đường link web dạng `https://<username>.github.io/hoa-12/`.

## Cách thêm đề PDF mới về sau
- Chỉ cần thêm 1 file `data/ten-de-moi.json`, thêm ảnh (nếu có) vào `images/`, và thêm 1 mục khai báo trong `data/manifest.json` rồi tải lên GitHub. **Không cần sửa `index.html` hay `app.js`**.
- Hoặc nhập nhanh trực tiếp bằng nút **JSON** trên giao diện web.

*Lưu ý: Không mở trực tiếp `index.html` bằng cách nhấp đúp (`file://`) vì trình duyệt chặn `fetch()` JSON cục bộ. Hãy mở qua GitHub Pages hoặc Live Server.*
