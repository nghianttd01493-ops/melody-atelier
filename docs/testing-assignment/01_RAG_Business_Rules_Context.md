# TÀI LIỆU NGỮ CẢNH NGHIỆP VỤ (RAG KNOWLEDGE BASE) — DỰ ÁN MELODY • ATELIER

> **Mục đích sử dụng trong Y2 & Y6:** Tài liệu này đóng vai trò nguồn tri thức đầu vào (Retrieval-Augmented Generation Context) cung cấp chính xác các quy tắc nghiệp vụ (Business Rules), ràng buộc CSDL và đặc tả Controller của dự án **MELODY • ATELIER** cho Gen AI trước khi sinh Test Plan và bộ Test Case kiểm thử tự động.

---

## 1. Tổng quan Kiến trúc Ứng dụng (Y1)
- **Tên hệ thống:** MELODY • ATELIER (Website Thương mại Điện tử Nhạc cụ & Showroom 3D)
- **URL chạy cục bộ:** `http://localhost:3000`
- **Công nghệ:** Node.js + Express 5 (MVC), Pug SSR, React 19 + Three.js, SQLite (`database/melody_music.sqlite` — 14 bảng quan hệ).
- **Khởi tạo sạch CSDL trước kiểm thử:** `npm run db:reset` (`node database/seeds/seed.js --reset`).

---

## 2. Danh sách Controller & Quy tắc Nghiệp vụ (Business Rules)

### BR-01: Xác thực & Phân quyền (`authController.js` & `middlewares/auth.js`)
1. **Đăng ký (`POST /register`):**
   - Trường bắt buộc: `name`, `email`, `password`. Thiếu bất kỳ trường nào trả về **HTTP 400**.
   - Độ dài mật khẩu tối thiểu: **6 ký tự** (`password.length < 6` trả về **HTTP 400**; `6 ký tự` hợp lệ — giá trị biên).
   - Xác nhận mật khẩu: `confirm_password` phải trùng khớp `password` (sai lệch trả về **HTTP 400**).
   - Email duy nhất (không phân biệt hoa thường): nếu trùng email đã có trong bảng `users`, trả về **HTTP 409**.
   - Thành công: băm mật khẩu bằng `scrypt`, gán `role = 'customer'`, gộp giỏ hàng tạm (`mergeGuestCartToUser`), trả **HTTP 302** chuyển hướng về `/`.
2. **Đăng nhập (`POST /login`):**
   - Tài khoản không tồn tại, sai mật khẩu, hoặc `status = 'locked'`: trả **HTTP 401** kèm thông báo lỗi trên trang `/login`.
   - Đăng nhập hợp lệ với `role = 'admin'` hoặc `'staff'` (`admin@gmail.com` / `admin123`): trả **HTTP 302** chuyển hướng tới `/admin`.
   - Đăng nhập hợp lệ với `role = 'customer'` (`nguyenvan.an@email.com` / `123456`): trả **HTTP 302** chuyển hướng tới `/`.
3. **Kiểm soát truy cập RBAC (`requireAuth`, `requireAdmin`):**
   - Guest truy cập `/profile`, `/orders`, `/checkout`: chuyển hướng **HTTP 302** sang `/login?next=...` (hoặc **401 JSON** nếu gọi `/api/*`).
   - Guest truy cập `/admin/*`: chuyển hướng **HTTP 302** sang `/login?next=...&admin=1`.
   - Customer (`role = 'customer'`) truy cập `/admin/*`: bị chặn và chuyển hướng **HTTP 302** về `/` (hoặc **403 JSON**).

### BR-02: Tìm kiếm, Bộ lọc & Chi tiết sản phẩm (`shopController.js` & `apiController.js`)
1. **Live Search (`GET /api/products/search?q=<keyword>&limit=6`):**
   - Từ khóa rỗng (`q=""`): trả `{ ok: true, total: 0, items: [] }`.
   - Từ khóa hợp lệ: tìm kiếm không phân biệt hoa thường trên `name`, `sku`, `short_description`, `brand.name` của các sản phẩm `status != 'inactive'`.
2. **Bộ lọc danh mục & sản phẩm (`GET /products`, `GET /category/:slug`):**
   - Hỗ trợ kết hợp `q`, `brand` (mảng ID), `min_price`, `max_price`, `in_stock=1`, `sort` (`newest`, `featured`, `price_asc`, `price_desc`) và phân trang `page` (12 sản phẩm/trang).
   - Render thanh `data-active-filter-chips` khi có ít nhất 1 bộ lọc đang bật.
3. **Đánh giá sản phẩm (`POST /product/:slug/reviews`):**
   - Yêu cầu đăng nhập (`requireAuth`). `rating` giới hạn trong đoạn `[1, 5]`; `comment` không được rỗng.
   - Sau khi thêm hoặc xóa đánh giá, hệ thống tự động tính lại `products.rating` và `products.review_count`.

### BR-03: Giỏ hàng, Gợi ý phụ kiện, Voucher & Đặt hàng (`apiController.js`, `shopController.js`, `Order.js`)
1. **Giỏ hàng (`GET/POST/PATCH/DELETE /api/cart*`):**
   - Số lượng cộng dồn không vượt quá tồn kho thực tế (`inventory.quantity`). Nếu cập nhật `quantity <= 0`, sản phẩm bị xóa khỏi giỏ.
   - **Gợi ý phụ kiện (Cross-sell):** Nếu giỏ có Piano/Keyboard → ưu tiên `ACC-PDL-RLD`; Electric Guitar → `ACC-CBL-FND3`; Acoustic Guitar → `ACC-STR-EJ16`; không gợi ý trùng sản phẩm đã nằm trong giỏ.
2. **Mã giảm giá (`POST /api/cart/voucher`):**
   - `MELODY10`: giảm `10%`, yêu cầu `subtotal >= 5.000.000đ` (Biên: `4.999.999đ` từ chối HTTP 400; `5.000.000đ` chấp nhận).
   - `WELCOME500K`: giảm cố định `500.000đ`, yêu cầu `subtotal >= 3.000.000đ`.
   - `GUITAR20`: trạng thái `inactive` và `used_count = usage_limit = 30` → luôn từ chối HTTP 400.
3. **Đặt hàng Transaction (`POST /checkout`) & Phí vận chuyển:**
   - Miễn phí vận chuyển (`shipping_fee = 0`) khi `subtotal >= 5.000.000đ`, ngược lại `50.000đ`.
   - Thực thi ACID Transaction: kiểm tra tồn kho → trừ `inventory.quantity` (nếu về `0` tự đổi `products.status = 'out_of_stock'`) → tạo `orders` + `order_items` → tăng `vouchers.used_count` → xóa `cart_items`.
   - Xác nhận thanh toán VietQR (`POST /orders/:id/confirm-payment`): chuyển `payment_status = 'paid'` và `status = 'confirmed'`.
   - Khách hủy đơn (`POST /orders/:id/cancel`): chỉ cho phép khi `status = 'pending'`, chuyển sang `'cancelled'` và cộng hoàn lại `inventory.quantity`.

### BR-04: Nghiệp vụ Quản trị CRUD (`adminController.js`)
1. **Quản lý Sản phẩm (`/admin/products`):**
   - Thêm mới (`POST /admin/products/add`): bắt buộc `name`, `sku` (duy nhất, tự viết hoa), `price >= 0`; tạo đồng thời dòng `products` và `inventory`.
   - Cập nhật (`POST /admin/products/edit/:id`): sửa thông tin + tồn kho, tự đồng bộ `active` ↔ `out_of_stock`.
   - Xóa (`DELETE /admin/products/:id`): xóa thành công nếu sản phẩm chưa phát sinh `order_items`; nếu đã có trong đơn hàng cũ thì từ chối HTTP 400 để bảo toàn lịch sử chứng từ.
2. **Quản lý Danh mục (`/admin/categories`):**
   - Thêm mới / Cập nhật (`POST /admin/categories` — phân biệt qua trường ẩn `id`), Xóa (`DELETE /admin/categories/:id`).
3. **Quản lý Tồn kho trực tuyến (`PATCH /admin/inventory/:productId`):**
   - Cho phép cập nhật nhanh số lượng `quantity >= 0`; trả về `{ ok: true, quantity, lowStock: quantity <= 5 }`.
