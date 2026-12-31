<div align="center">
  <img src="assets/icon128.png" width="92" alt="XsPDF" />
  <h1>XsPDF</h1>
  <p><strong>Miễn Phí Mãi Mãi · Mã Nguồn Mở · Bộ Công Cụ PDF 100% Offline Cho Mọi Người</strong></p>
  <p>Chuyển ảnh, ghi chú, Markdown, HTML &amp; PDF thành 1 file PDF nét gọn — nén file nặng cực nhanh mà vẫn giữ nguyên chữ vector, tự cân thẳng trang nghiêng và làm phẳng khử bóng xám ngay trên trình duyệt. Không upload. Không tài khoản. Không giới hạn.</p>

  <p>
    <a href="https://github.com/HugoNguyenAn/CrispPDF"><img src="https://img.shields.io/badge/GitHub-Trang%20chủ%20XsPDF-2563eb?style=for-the-badge" alt="Trang chủ GitHub" /></a>
    <a href="https://github.com/HugoNguyenAn/CrispPDF/releases/latest"><img src="https://img.shields.io/badge/Bản%20mới-v1.3.0-0891b2?style=for-the-badge" alt="Release v1.3.0" /></a>
    <img src="https://img.shields.io/badge/Giấy%20phép-MIT%20(Miễn%20phí%20mãi%20mãi)-15803d?style=for-the-badge" alt="MIT License" />
    <img src="https://img.shields.io/badge/Riêng%20tư-100%25%20Offline-0f766e?style=for-the-badge" alt="100% Offline" />
  </p>

  <p>
    <a href="https://github.com/HugoNguyenAn/CrispPDF"><strong>🏠 Trang chủ GitHub</strong></a> ·
    <a href="https://github.com/HugoNguyenAn/CrispPDF/releases/latest"><strong>⬇ Tải bản v1.3.0</strong></a> ·
    <a href="GUIDE.vi.md"><strong>📖 HDSD Chi Tiết (VI)</strong></a> ·
    <a href="GUIDE.md"><strong>📖 Guide (EN)</strong></a> ·
    <a href="README.md"><strong>English</strong></a>
  </p>
</div>

---

## 💙 Miễn phí mãi mãi. Mã nguồn mở thật sự.

**XsPDF** được làm ra cho người dùng phổ thông: học sinh/sinh viên gộp ảnh bài giảng thành PDF đẹp, nhân viên văn phòng nén hợp đồng trước khi gửi email, giáo viên sắp xếp tài liệu và bất kỳ ai **không muốn tải giấy tờ cá nhân lên website lạ**.

- **Miễn phí mãi mãi (Free Forever)** — không gói Pro, không giới hạn số lượt mỗi ngày, không chèn watermark.
- **Mã nguồn mở (Giấy phép MIT)** — toàn bộ code extension nằm công khai trong thư mục [`extension/`](extension/) để ai cũng tự kiểm chứng được lời hứa *không upload, không theo dõi*.
- **100% offline & riêng tư** — mọi thao tác diễn ra ngay trên máy tính của bạn. Tắt mạng vẫn chạy bình thường.

---

## ✨ XsPDF làm được gì?

### 1. Chuyển mọi tài liệu → 1 file PDF nét và gọn
- Kéo thả **100+ ảnh** (JPG, PNG, WebP, BMP, GIF, SVG), **file chữ (.txt)**, **Markdown (.md)**, **HTML**, hoặc **PDF có sẵn** để gộp chung.
- Đổi thứ tự trang, xoay ảnh bị ngược (`↻`), chọn khổ giấy (**Vừa nội dung**, **A4**, **Letter**, **Legal**), chiều giấy (**Tự động / Dọc / Ngang**) và lề trang.
- 4 chế độ nén sẵn sàng cho mọi nhu cầu:
  - **Gốc an toàn (Lossless Safe)** — nét tối đa cho tài liệu quan trọng hoặc in ấn.
  - **Nét & Nhẹ (Smart Crisp)** *(khuyên dùng)* — giữ chữ và ảnh sắc nét nhưng dung lượng giảm rõ rệt.
  - **Siêu nhẹ (Compact)** — nhỏ nhất để gửi email hoặc nộp qua cổng giới hạn MB.
  - **Scan Trắng Đen (B&W Scan)** — nền giấy trắng sạch, chữ rõ như máy photocopy.

### 2. Nén, tự cân thẳng & làm phẳng PDF có sẵn
- **Lossless gọn cấu trúc** — dọn rác và metadata ẩn nhưng **giữ nguyên 100% chữ vector** bôi đen/tìm kiếm được.
- **Turbo Nén nét thông minh *(v1.3.0)*** — engine binary `xref` zero-copy + **pool Web Worker đa nhân tự co giãn (tối đa 28 luồng, xếp lịch LPT lớn trước & tái sử dụng `OffscreenCanvas`)** nén **664.6 MiB → 153.22 MiB (-77%) chỉ trong 12.93s** *(nhanh gấp 12.3× v1.2.0, nhanh hơn 18% so với v1.2.2)*, kèm **tự động gộp ảnh trùng (Image XObject Dedup)**, **dự báo thời gian chờ (ETA)**, **ước tính dung lượng 0ms**, **nút `(i)` giải thích từng mục**, **chạy lại tức thì từ RAM**, và **tự động fallback `pdf-lib`** cho PDF mã hóa/nén xref, **giữ nguyên 100% chữ vector, liên kết & dấu trang**. Nhẹ hơn cả PDF24 desktop (**162.1 MB**) gần **9 MB**.
- **Kéo thả cả Thư mục & Sắp xếp thông minh *(v1.3.0)*** — ném nguyên thư mục (quét cả thư mục con) hoặc bấm **`+ Thư mục`**; tự sắp xếp tự nhiên (`page_1, page_2, …, page_10`) và tự bỏ file rác hệ thống. Giao diện sạch 100% offline, không xin quyền OAuth/Drive/Gmail.
- **Sửa bản scan (Cân thẳng + Làm phẳng + Nén)** — tự nhận diện trang chụp nghiêng (**Auto-Deskew**) và khử bóng xám/ánh sáng bàn lệch/nền vàng (**Flatten & Remove Shadows**).
- **Thân thiện với PDF lớn** — xử lý cuốn chiếu từng trang một để trình duyệt không bị đơ hay tràn RAM.

**Kết quả đo thực tế** (file slide y khoa 44 trang ảnh `4000×2250`, chạy offline trong Chromium):
| Chế độ | Dung lượng | Tiết kiệm | Thời gian |
| :--- | :---: | :---: | :---: |
| File PDF gốc | `21.43 MB` | — | — |
| **Nén nét thông minh (200 DPI · 82% · mặc định)** | **`10.22 MB`** | **`-52%`** | **`8.05s`** |
| Nén nét thông minh (150 DPI · 82%) | `6.79 MB` | `-68%` | `6.72s` |

### 3. So sánh chất lượng trước khi lưu
- **Thanh kéo Trước / Sau** ngay trong ứng dụng để tự kiểm tra độ sắc nét bằng mắt thường.
- **Báo rõ số liệu tiết kiệm** (Ban đầu → Sau nén → `% giảm`).
- **Giao diện dễ chịu:** chế độ Sáng / Tối / Tự động, theme theo mùa (**Minimal**, **Tết 2027**, **Noel**) và chuyển đổi nhanh **Anh / Việt**.

---

## 🆚 So sánh nhanh với web nén PDF thông thường

| Tiêu chí | XsPDF | Web nén PDF miễn phí khác |
| :--- | :---: | :---: |
| **Chi phí & giới hạn** | ✅ Miễn phí mãi mãi, không giới hạn | ❌ Giới hạn lượt/MB, đòi nâng cấp Pro |
| **Bảo mật tài liệu** | ✅ 0 byte rời khỏi máy (offline) | ❌ Phải tải file lên máy chủ lạ |
| **Cần đăng ký tài khoản?** | ✅ Không bao giờ | ❌ Hay bắt đăng nhập mới cho tải |
| **Tự cân thẳng trang nghiêng** | ✅ Có sẵn miễn phí | ❌ Thường là tính năng trả phí |
| **Làm phẳng & khử bóng xám** | ✅ Có sẵn miễn phí | ❌ Hiếm web miễn phí có |
| **So sánh Trước / Sau** | ✅ Thanh kéo trực tiếp | ❌ Phải tải về mới biết bị mờ |
| **Chế độ Lossless giữ chữ** | ✅ Có sẵn | ❌ Hay biến cả trang thành ảnh mờ |
| **Mã nguồn mở** | ✅ Giấy phép MIT (`extension/`) | ❌ Đóng kín, không kiểm chứng được |

---

## 🚀 Cài đặt nhanh trong 30 giây

Hỗ trợ **Google Chrome, Microsoft Edge, Brave, Cốc Cốc, Arc**.

1. **Tải về** [`XsPDF-v1.3.0.zip`](https://github.com/HugoNguyenAn/CrispPDF/releases/download/v1.3.0/XsPDF-v1.3.0.zip) từ mục [Releases mới nhất](https://github.com/HugoNguyenAn/CrispPDF/releases/latest) và **giải nén** vào một thư mục cố định (ví dụ `Documents\XsPDF`).
2. Mở trang quản lý tiện ích của trình duyệt:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
   - Cốc Cốc: `coccoc://extensions`
3. Bật công tắc **Developer mode (Chế độ dành cho nhà phát triển)** ở góc trên bên phải.
4. Bấm **Load unpacked (Tải tiện ích đã giải nén)** và chọn thư mục vừa giải nén (thư mục chứa file `manifest.json`).
5. Bấm biểu tượng mảnh ghép 🧩 trên thanh trình duyệt và **ghim XsPDF** để mở nhanh 1 click.

> **Khi cập nhật bản mới:** Chép đè file mới vào đúng thư mục đó rồi bấm nút **Tải lại (↻)** trên thẻ tiện ích — không mất cài đặt ngôn ngữ/giao diện.

---

## 📖 Hướng dẫn sử dụng đầy đủ (HDSD)

Xem hướng dẫn từng bước cực dễ hiểu (kèm mẹo chọn chế độ cho bài tập, hợp đồng, gửi email, in ấn và hỏi đáp lỗi thường gặp):

- **Tiếng Việt:** [GUIDE.vi.md — Hướng dẫn sử dụng đầy đủ](GUIDE.vi.md)
- **English:** [GUIDE.md — Complete How-to-Use Guide](GUIDE.md)

---

## 🔐 Cam kết riêng tư & an toàn

- **0 quyền đọc trang web**, **0 upload**, **0 quảng cáo**, **0 thu thập dữ liệu**.
- Toàn bộ mã nguồn công khai trong [`extension/`](extension/). Kiểm tra toàn vẹn file tải về bằng [`SHA256SUMS.txt`](SHA256SUMS.txt).

<div align="center">
  <p>Làm vì cộng đồng · Miễn phí mãi mãi theo <a href="LICENSE">Giấy phép MIT</a>.</p>
  <p><sub>Nếu XsPDF giúp ích cho bạn, hãy tặng repo 1 ⭐ để nhiều người biết đến công cụ sạch &amp; miễn phí này nhé!</sub></p>
</div>
