# HỒ SƠ YÊU CẦU Y2: PROMPT RAG + BẢN AI SINH BAN ĐẦU + BẢN SINH VIÊN CHỈNH SỬA

> **Môn học:** Kiểm thử nâng cao cùng AI (JAVA) — FPT Polytechnic  
> **Dự án áp dụng:** Hệ thống Thương mại Điện tử & Showroom Nhạc cụ 3D **MELODY • ATELIER**  
> **Hạng mục đáp ứng:** Yêu cầu **Y2** (*"Dùng Gen AI + kỹ thuật RAG (cung cấp kiến thức về business rule) để sinh Test Plan ngắn gọn + bộ Test Case chi tiết. Phải có file ghi lại prompt + phiên bản AI sinh ra + phiên bản bạn chỉnh sửa"*)

---

## 1. QUY TRÌNH ÁP DỤNG KỸ THUẬT RAG (RETRIEVAL-AUGMENTED GENERATION)

Thay vì yêu cầu Gen AI sinh Test Case chung chung dẫn đến hiện tượng "ảo giác" (bịa đặt API endpoint, sai tên cột CSDL hoặc bỏ sót quy tắc nghiệp vụ riêng), quy trình **RAG thủ công có cấu trúc** được thực hiện qua 3 bước:

1. **Retrieval (Trích xuất tri thức nguồn từ codebase):** Quét trực tiếp 5 Controller (`authController.js`, `shopController.js`, `apiController.js`, `accountController.js`, `adminController.js`), Middleware (`middlewares/auth.js`) và Schema CSDL 14 bảng (`database/seeds/seed.js`) để đóng gói thành tài liệu ngữ cảnh chuẩn hóa `docs/testing-assignment/01_RAG_Business_Rules_Context.md` (`BR-01` → `BR-04`).
2. **Augmented Prompting (Bổ sung ngữ cảnh vào Prompt):** Đính kèm nguyên văn tài liệu `01_RAG_Business_Rules_Context.md` vào thẻ `<RETRIEVED_BUSINESS_RULES>` cùng yêu cầu áp dụng 4 kỹ thuật thiết kế kiểm thử hộp đen: **Phân vùng tương đương (EP)**, **Phân tích giá trị biên (BVA)**, **Bảng quyết định (Decision Table - DT)** và **Chuyển đổi trạng thái (State Transition - ST)**.
3. **Human-in-the-Loop Verification & Refinement (Sinh viên rà soát & hiệu chỉnh):** Đối chiếu bản nháp của AI với mã nguồn thực tế, phát hiện 6 điểm sai lệch/thiếu sót của AI và chỉnh sửa thành bộ **28 Test Cases chuẩn xác 100%** (`TC_J01`–`TC_J18` cho JUnit 5 và `TC_S01`–`TC_S10` cho Selenium WebDriver).

---

## 2. NGUYÊN VĂN PROMPT GỬI CHO GEN AI (KÈM RAG CONTEXT)

```markdown
Vai trò: Bạn là Senior QA Automation Lead chuyên về JUnit 5, TestNG và Selenium WebDriver 4.
Nhiệm vụ: Dựa TUYỆT ĐỐI vào tài liệu Business Rules trong thẻ <RETRIEVED_BUSINESS_RULES> bên dưới của dự án web "MELODY • ATELIER", hãy sinh:
1. Một Test Plan ngắn gọn (Mục tiêu, Phạm vi In-Scope/Out-of-Scope, Chiến lược kết hợp JUnit 5 cho Controller/API và Selenium POM cho UI, Tiêu chí Pass/Fail, Phân nhóm Smoke vs Regression).
2. Bộ Test Case chi tiết kiểm thử các phương thức trong Controller (cho JUnit 5) và luồng UI Đăng ký, Đăng nhập, CRUD Danh mục/Sản phẩm (cho Selenium WebDriver).

Yêu cầu kỹ thuật bắt buộc:
- Áp dụng rõ ràng 4 kỹ thuật: Equivalence Partitioning (EP), Boundary Value Analysis (BVA), Decision Table (DT), State Transition (ST).
- Không tự bịa đặt URL hay mã trạng thái HTTP ngoài tài liệu RAG.
- Định dạng bảng gồm: Mã TC | Nhóm/Module | Kỹ thuật | Tên kịch bản | Đầu vào & Các bước | Kết quả mong đợi | Phân loại (Smoke/Regression).

<RETRIEVED_BUSINESS_RULES>
- BR-01 (Xác thực & RBAC - authController.js & middlewares/auth.js):
  + POST /register: Bắt buộc name, email, password; password.length >= 6 (nhỏ hơn 6 trả HTTP 400 "Mật khẩu phải có ít nhất 6 ký tự."); password === confirm_password (lệch trả HTTP 400 "Mật khẩu xác nhận không khớp."); email duy nhất (trùng trả HTTP 409 "Email này đã được sử dụng..."). Thành công tạo role='customer', gộp giỏ hàng khách vãng lai, redirect 302 '/'.
  + POST /login: Xác thực scrypt. Admin/Staff redirect 302 '/admin'; Customer redirect 302 '/'. Sai thông tin trả HTTP 401 render lại login kèm lỗi "Email hoặc mật khẩu không chính xác.".
  + RBAC (/admin/*): Guest -> 302 '/login?next=...&admin=1'; Customer -> 302 '/'.
- BR-02 (Tìm kiếm, Lọc & Cross-sell - apiController.js & shopController.js):
  + GET /api/products/search?q=<keyword>&limit=6: Cho phép cả Guest. q rỗng trả { ok: true, items: [], total: 0 }.
  + GET /products: Lọc kết hợp q, category, brand, min_price, max_price, sort; render vùng [data-active-filter-chips].
  + POST /api/cart/items: Trả gợi ý phụ kiện thông minh (Cross-sell): nếu giỏ có Piano (category_id=2, VD productId=3) ưu tiên gợi ý Pedal Roland DP-10 (SKU: ACC-PDL-RLD).
- BR-03 (Voucher, VietQR & Đơn hàng ACID - apiController.js & shopController.js & accountController.js):
  + POST /api/cart/voucher: Mã MELODY10 giảm 10% (tối đa 2.000.000đ) với điều kiện tổng giỏ hàng >= 5.000.000đ (nhỏ hơn trả HTTP 400).
  + POST /checkout: Tạo đơn trong SQL Transaction, trừ tồn kho tức thì. Phương thức bank_qr tạo payment_status='unpaid', redirect 302 '/order-success?order=<id>'.
  + POST /orders/:id/confirm-payment: Chuyển đơn bank_qr của chính chủ từ unpaid/pending sang payment_status='paid', status='confirmed' (HTTP 200 JSON).
  + POST /orders/:id/cancel: Khách hủy đơn ở trạng thái pending -> chuyển sang 'cancelled' và cộng hoàn lại đúng số lượng tồn kho đã trừ.
- BR-04 (Quản trị Admin CRUD & Tồn kho - adminController.js):
  + Danh mục (/admin/categories): POST tạo/cập nhật qua modal #cat-form, DELETE /admin/categories/:id xóa JSON { ok: true }.
  + Sản phẩm (/admin/products): POST /admin/products/add, POST /admin/products/edit/:id, DELETE /admin/products/:id. Nếu sản phẩm đã nằm trong order_items lịch sử (VD id=1 Yamaha F310) -> từ chối xóa HTTP 400 { ok: false } để bảo toàn khóa ngoại.
  + PATCH /admin/inventory/:productId: Cập nhật tồn kho >= 0; trả lowStock=true nếu quantity <= 5, đồng bộ status='out_of_stock' khi quantity = 0.
</RETRIEVED_BUSINESS_RULES>
```

---

## 3. PHIÊN BẢN DO AI SINH BAN ĐẦU (RAW AI DRAFT — VERSION 1.0)

Dưới đây là bản nháp đầu tiên do Gen AI phản hồi trước khi sinh viên can thiệp chỉnh sửa:

### 3.1. Bản nháp Test Plan (AI Version 1.0)
- **Mục tiêu:** Kiểm thử các chức năng chính của website bán nhạc cụ Melody Atelier bằng JUnit 5 và Selenium.
- **Phạm vi:** Đăng ký, Đăng nhập, Tìm kiếm, Giỏ hàng, Thanh toán, Admin CRUD.
- **Công cụ:** Java, JUnit 5, Selenium WebDriver, Chrome.
- **Tiêu chí hoàn thành:** 100% test case chạy pass.

### 3.2. Bản nháp Danh sách Test Case (AI Version 1.0 — 16 Test Cases sơ khởi)

| Mã TC (AI) | Module | Kỹ thuật | Kịch bản AI đề xuất | Đầu vào AI sinh | Kết quả mong đợi (AI sinh) | Vấn đề phát hiện khi review |
|---|---|---|---|---|---|---|
| `TC01` | Auth | EP | Đăng nhập Admin thành công | `admin@gmail.com` / `admin123` gửi JSON tới `POST /api/login` | HTTP `200 OK`, trả về JWT token | **SAI GIAO THỨC:** App dùng Express Form `application/x-www-form-urlencoded` tại `POST /login` trả `302` kèm cookie `connect.sid`, không dùng `/api/login` hay JWT. |
| `TC02` | Auth | EP | Đăng nhập Customer thành công | `nguyenvan.an@email.com` / `123456` | Redirect `302` về `/home` | **SAI URL ĐÍCH:** Controller redirect về `'/'` chứ không phải `'/home'`. |
| `TC03` | Auth | EP | Đăng nhập sai mật khẩu | `admin@gmail.com` / `wrong` | HTTP `401` | Chưa gom kiểm thử tham số hóa (`@ParameterizedTest`) cho nhiều tổ hợp sai email/mật khẩu. |
| `TC04` | Register | BVA | Đăng ký thành công | `password = "12345678"` (8 ký tự) | Redirect `302` | **CHƯA ĐÚNG GIÁ TRỊ BIÊN:** Biên tối thiểu là `6` ký tự (`Min = 6`), cần test đúng `"123456"` và thiếu test biên dưới `Min - 1 = 5` (`"12345"`). |
| `TC05` | Register | EP | Đăng ký trùng email | `nguyenvan.an@email.com` | HTTP `400 Bad Request` | **SAI HTTP CODE:** `authController.js` dòng 93 trả về **`409 Conflict`** khi `EMAIL_EXISTS`, không phải `400`. Thiếu test lệch `confirm_password`. |
| `TC06` | Search | EP | Tìm kiếm sản phẩm | `GET /api/products/search?q=Guitar` | Trả danh sách sản phẩm | Chưa kiểm tra biên chuỗi rỗng `q=""` và chưa đối chiếu SKU cụ thể (`GBS-LP50S`). |
| `TC07` | Cart | DT | Thêm sản phẩm vào giỏ | `POST /api/cart/items` (`productId=1`) | `200 OK` | Bỏ sót hoàn toàn nghiệp vụ **Smart Cross-sell** ưu tiên gợi ý Pedal `ACC-PDL-RLD` khi thêm Piano (`productId=3`). |
| `TC08` | Voucher | EP | Áp mã giảm giá `MELODY10` | Giỏ hàng bất kỳ + mã `MELODY10` | HTTP `200`, giảm 10% | **THIẾU BVA VOUCHER:** Không kiểm tra biên `< 5.000.000đ` (1x Yamaha F310 = `3.590.000đ` phải bị chặn `HTTP 400`) so với `>= 5.000.000đ` (2x F310 = `7.180.000đ` giảm `718.000đ`). |
| `TC09` | Checkout | ST | Đặt hàng VietQR | `POST /checkout` (`payment_method=bank_qr`) | Đơn hàng thành công | Chưa kiểm tra bước chuyển trạng thái xác nhận thanh toán `POST /orders/:id/confirm-payment` (`unpaid -> paid`) và chưa kiểm tra hủy đơn `cancel` hoàn lại tồn kho! |
| `TC10` | Admin | DT | Kiểm tra phân quyền `/admin` | Truy cập `/admin` khi chưa đăng nhập | HTTP `403 Forbidden` | **SAI HÀNH VI RBAC:** Middleware redirect `302` Guest về `/login?next=%2Fadmin&admin=1` và Customer về `'/'`, không trả `403`. |
| `TC11` | Admin | CRUD | Tạo/Sửa/Xóa sản phẩm bằng JUnit | `POST /admin/products/add`, `DELETE /admin/products/1` | Xóa sản phẩm `id=1` trả `200 OK` | **NGUY HIỂM / SAI RÀNG BUỘC FK:** Sản phẩm `id=1` đã nằm trong đơn hàng mẫu `#1001` (`order_items`), xóa phải trả `400 { ok: false }`! Phải tách riêng `TC_J17` kiểm thử bảo vệ khóa ngoại. |
| `TC12` | UI Auth | EP | Selenium đăng ký & đăng nhập | Nhập form `/register`, kiểm tra tên user trên thanh header Trang chủ `/` | Thấy tên user trên header `/` | **LỖI DOM THỰC TẾ:** Trang chủ `home.pug` dùng sân khấu 3D `Hero3DStage` ghi đè `block header` nên không hiển thị tên user ở góc phải như trang con — cần điều hướng sang `/profile` để assert tên & email chính xác! |
| `TC13`–`TC16` | UI CRUD | CRUD | Selenium CRUD Danh mục & Sản phẩm | Điền tên cố định `"Guitar Test"`, bấm `.delete-btn` rồi kiểm tra bảng ngay | Dòng biến mất ngay lập tức | **2 LỖI FLAKY:** (1) Slug cố định gây đụng độ `UNIQUE` ở lần chạy thứ 2; (2) Nút `.delete-btn` bật hộp thoại native `window.confirm(...)` + hiệu ứng mờ dần `260ms` trước khi xóa thẻ `<tr>`, nếu không `Alert.accept()` sẽ nổ `UnhandledAlertException`! |

---

## 4. TỔNG HỢP CÁC CHỈNH SỬA CỦA SINH VIÊN (PHIÊN BẢN CHÍNH THỨC — VERSION 2.0)

Sau khi rà soát kỹ bản nháp của AI đối chiếu với source code dự án **MELODY • ATELIER**, sinh viên đã thực hiện **8 nhóm chỉnh sửa cốt lõi** để nâng cấp từ 16 kịch bản sơ sài thành **28 Test Cases hoàn chỉnh** (`TC_J01` → `TC_J18` và `TC_S01` → `TC_S10`):

1. **Chuẩn hóa giao thức Session & HTTP Status Code (`TC_J01`–`TC_J07`):**
   - Đổi từ giả định JSON JWT sang `application/x-www-form-urlencoded` kết hợp `CookieManager` tự động lưu phiên `connect.sid` và tắt auto-redirect (`Redirect.NEVER`) để bắt chính xác mã `302` cùng header `Location` (`'/admin'` vs `'/'`).
   - Sửa mã kỳ vọng khi trùng email tại `TC_J07` từ `400` thành **`409 Conflict`** khớp dòng 93 của `authController.js`.
2. **Bổ sung đầy đủ cặp Giá trị biên BVA cho Mật khẩu (`TC_J04`, `TC_J05`) và Tồn kho (`TC_J18`):**
   - Mật khẩu: Kiểm tra sát biên hợp lệ `Min = 6` (`"123456"` → `302`) và sát biên không hợp lệ `Min - 1 = 5` (`"12345"` → `400`).
   - Tồn kho (`PATCH /admin/inventory/:id`): Kiểm tra biên `quantity = 0` (`lowStock = true`, tự động đồng bộ trạng thái hết hàng) và `quantity = 12 > 5` (`lowStock = false`).
3. **Thiết lập kiểm thử BVA hai đầu biên cho Voucher `MELODY10` (`TC_J12`):**
   - Test dưới biên `< 5.000.000đ`: Giỏ hàng 1 cây Yamaha F310 (`3.590.000đ`) → áp mã `MELODY10` nhận `HTTP 400`.
   - Test trên biên `>= 5.000.000đ`: Tăng số lượng lên 2 cây (`7.180.000đ`) → áp mã `MELODY10` nhận `HTTP 200`, số tiền giảm chính xác `718.000đ` (10%).
4. **Bổ sung kiểm thử Bảng quyết định Cross-sell (`TC_J11`) & Bộ lọc đa tiêu chí (`TC_J10`):**
   - Xác minh khi thêm Piano điện Yamaha P-45 (`productId = 3`, `category_id = 2`), mảng `suggestions[0].sku` trả về đúng Pedal `ACC-PDL-RLD`.
   - Kiểm tra đồng thời lọc thương hiệu + giá tối thiểu + sắp xếp (`?brand=2&min_price=10000000&sort=price_desc`) và sự xuất hiện của vùng chip `[data-active-filter-chips]`.
5. **Hoàn thiện kiểm thử Chuyển đổi trạng thái (State Transition) cho VietQR & Hoàn kho (`TC_J13`, `TC_J14`):**
   - `TC_J13`: Luồng `bank_qr` (`unpaid / pending`) → gọi `POST /orders/:id/confirm-payment` → xác minh chuyển sang `paid / confirmed`.
   - `TC_J14`: Đo tồn kho thực tế trước khi đặt COD (`stockBefore`), xác minh sau khi đặt giảm đúng `stockBefore - 2`, sau đó gọi `POST /orders/:id/cancel` và xác minh tồn kho phục hồi đúng bằng `stockBefore`.
6. **Bổ sung Test Case bảo vệ toàn vẹn khóa ngoại `order_items` (`TC_J17`):**
   - Thử gọi `DELETE /admin/products/1` (sản phẩm đã có đơn hàng lịch sử) → kỳ vọng hệ thống chặn xóa với `HTTP 400` và `{ "ok": false }`, không làm hỏng dữ liệu kế toán.
7. **Khắc phục triệt để điểm mù DOM & Flaky Test trên Selenium UI (`TC_S01`–`TC_S10`):**
   - Ở `TC_S01`, sau khi đăng ký thành công (`302 -> /`), điều hướng sang `/profile` để xác minh Họ tên & Email bền vững trong session.
   - Ở `TC_S05`–`TC_S10`, sinh hậu tố thời gian thực `System.currentTimeMillis() % 100000` cho `slug` và `sku`, kết hợp `acceptConfirmAlert()` xử lý hộp thoại `window.confirm` và `ExpectedConditions.invisibilityOfElementLocated` chờ hiệu ứng xóa dòng hoàn tất.
8. **Phân tách rõ nhóm `smoke` (15 TCs cốt lõi) và `regression` (toàn bộ 28 TCs):**
   - Gắn nhãn `@Tag("smoke")` trong JUnit 5 và `groups = {"smoke"}` trong TestNG để tích hợp trực tiếp với cấu hình Maven Profile `mvn test -Psmoke` trên GitHub Actions (Y5).

> **Bản Test Plan & 28 Test Cases hoàn chỉnh sau chỉnh sửa** được lưu trữ đầy đủ tại file: `docs/testing-assignment/02_Test_Plan_va_Test_Cases_Y2.md` và bảng tính Excel `docs/testing-assignment/Test_Cases_Melody_Atelier.xlsx`.
