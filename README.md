# Savills Cross-Selling Navigator (MVP)

Internal productivity tool giúp nhân viên Savills nhanh chóng xác định đúng
Business Unit và người liên hệ để referral chéo giữa các phòng ban.

## Cấu trúc

```
index.html                 Trang Home
explore-services.html      Trang Explore Services (bảng Advisory/Brokerage)
service-navigator.html     Trang Service Navigator (luồng 3 bước)
contact-directory.html     Trang Contact Directory

assets/css/style.css       Toàn bộ style (theme vàng Savills / navy / trắng)
assets/js/data-loader.js       Helper fetch JSON
assets/js/recent-searches.js   Helper đọc/ghi "Recent searches" (localStorage)
assets/js/navigator.js         Logic 3 bước (single-step-view) + mapping Asset+Need -> BU
assets/js/directory.js         Search trong Contact Directory

assets/data/business_units.json   10 Business Unit + mô tả (trang Home)
assets/data/explore_tables.json   Bảng Advisory (6 BU) + Brokerage (4 BU):
                                   asset / services / client need
assets/data/contacts.json         10 contact chính (đã khử trùng lặp, có ảnh thật)
assets/data/asset_types.json      17 loại tài sản (Step 1 Navigator)
assets/data/mapping.json          Asset type -> danh sách Business Unit khớp
                                   + quy tắc ưu tiên khi 1 need khớp nhiều BU

assets/img/                       Logo Savills thật, ảnh hero, graphic khối vàng
assets/img/contacts/              10 ảnh nhân viên thật (đã crop vuông 320x320)
```

## Vì sao là HTML/CSS/JS thuần, không phải Next.js

Môi trường build hiện tại không có kết nối Internet ra ngoài nên không thể
`npm install` Next.js/React. Site này KHÔNG cần bước build (build-less),
chạy được ngay khi mở `index.html`, và deploy được thẳng lên Netlify/Vercel
dạng static site. Dữ liệu đã tách hoàn toàn khỏi UI (toàn bộ trong
`assets/data/*.json`) nên đội dev có thể:
  1. Port UI sang Next.js/React sau này mà không phải viết lại dữ liệu, hoặc
  2. Thay các file JSON bằng API/database thật mà không phải sửa UI nhiều
     (chỉ cần đổi `data-loader.js` từ `fetch('assets/data/...')` sang
     `fetch('/api/...')`).

## Logic mapping Service Navigator

1. Người dùng chọn 1 Asset Type (Step 1).
2. Hệ thống lọc ra các Business Unit có Asset List (theo bảng Explore
   Services) chứa loại tài sản đó, rồi gộp toàn bộ Client Need của các BU
   này để hiển thị ở Step 2 (không hiện need không liên quan).
3. Người dùng chọn 1 Client Need. Hệ thống tìm BU trong danh sách ứng viên
   ở bước 2 có Client Need đó.
   - Nếu chỉ 1 BU khớp -> đó là recommendation.
   - Nếu nhiều hơn 1 BU khớp (trường hợp duy nhất được phát hiện: Valuation
     và Banking & Corporate cùng có "Financing/mortgage" và
     "Reporting/internal decision making" trên cùng nhóm asset thương mại/
     dân dụng/công nghiệp) -> ưu tiên theo `tieBreakPriority` trong
     `mapping.json` (hiện đang set: Valuation trước).

## Deploy lên Netlify hoặc Vercel (không cần build)

### Cách 1 — Netlify Drop (nhanh nhất, không cần tài khoản Git)
1. Vào https://app.netlify.com/drop
2. Kéo thả cả thư mục `site` (thư mục chứa `index.html`) vào trình duyệt.
3. Netlify trả về ngay 1 public URL dạng `https://xxxx.netlify.app`.

### Cách 2 — Vercel (qua GitHub)
1. Tạo repo GitHub mới, push toàn bộ nội dung thư mục `site` lên (đây là
   root, không có `src/`, không cần package.json).
2. Vào https://vercel.com/new, import repo đó.
3. Ở bước cấu hình build: chọn Framework Preset = "Other", để trống Build
   Command và Output Directory (hoặc Output Directory = `.`).
4. Deploy — Vercel trả về public URL dạng `https://xxxx.vercel.app`.

### Cách 3 — Vercel CLI (nếu máy bạn có Node + đã login Vercel)
```
cd site
npx vercel --prod
```

## Việc còn để ngỏ (đã note trong Working Style của brief)

- Dữ liệu hiện lấy từ chính các mockup (theo xác nhận của bạn), chưa đối
  chiếu với Savills Service Catalogue.pdf gốc — khi có file đó, chỉ cần
  cập nhật lại 4 file trong `assets/data/`, UI không cần đổi.
- Thanh search ở Home hiện là UI-only (đúng yêu cầu brief, chưa có
  functionality thật — khác với "Recent searches" đã có functionality thật).

## Cập nhật vòng 2 (theo phản hồi của bạn)

- **Logo Savills thật** ở header, thay cho badge chữ "savills".
- **Ảnh nhân viên thật** cho cả 10 contact (Contact Directory + card
  Recommendation ở Service Navigator), đã crop vuông đồng bộ, có fallback
  về vòng tròn initials nếu ảnh lỗi/thiếu.
- **Recent Searches là tính năng thật**: mỗi lần hoàn tất 1 lượt Service
  Navigator, hệ thống tự lưu "Asset - Client Need" vào `localStorage` của
  trình duyệt (không qua server) và hiện lại trên Home, tối đa 6 mục gần
  nhất, có nút "Clear". Bấm vào 1 mục sẽ mở lại đúng kết quả đó.
- **Card "Explore all services" ở Home**: giờ cả card bấm được (không chỉ
  nút Learn more), có hiệu ứng hover nâng nhẹ + đổ bóng + thanh vàng bên
  trái sinh động khi rê chuột.
- **Service Navigator đổi sang single-step-view thật sự**: chuyển bước sẽ
  ẩn hẳn bước trước (có animation fade/slide), không còn hiển thị chồng
  từng bước xuống dưới như bản đầu. Có nút "← Back" giữa các bước, nút
  "Start over", và progress bar phía trên bấm được để nhảy lại bước đã
  hoàn thành.
- Tổng thể giao diện: gradient hero sống động hơn, bóng đổ/bo góc nhất
  quán, hover animation cho tile/button/card.

*Lưu ý: mình có thử tham khảo link Savills-Service-Navigator bạn gửi,
nhưng đó là ứng dụng React render phía client nên công cụ fetch của mình
không lấy được giao diện/CSS thực tế — phần thẩm mỹ ở trên là tự thiết kế
theo mô tả của bạn. Nếu chưa đúng ý, gửi mình screenshot của link đó để
mình chỉnh sát hơn.*
