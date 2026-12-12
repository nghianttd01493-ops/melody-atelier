# KẾ HOẠCH KIỂM THỬ (TEST PLAN) & BỘ TEST CASE CHI TIẾT — YÊU CẦU Y2

**Dự án được kiểm thử (SUT):** Hệ thống Thương mại Điện tử Nhạc cụ **MELODY • ATELIER**  
**Môn học:** Kiểm thử nâng cao cùng AI (JAVA) — FPT Polytechnic  
**Phương pháp thiết kế áp dụng:** Phân vùng tương đương (*Equivalence Partitioning - EP*), Phân tích giá trị biên (*Boundary Value Analysis - BVA*), Bảng quyết định (*Decision Table - DT*), Chuyển đổi trạng thái (*State Transition - ST*).

---

## PHẦN 1: TEST PLAN NGẮN GỌN (SINH BẰNG GEN AI + RAG & ĐÃ HIỆU ĐÍNH)

### 1.1. Phạm vi kiểm thử (Test Scope)
- **Trong phạm vi (In-Scope):**
  1. **Kiểm thử tích hợp Controller & REST API bằng JUnit 5 (Y3 — 18 Test Cases):**
     - `authController`: Đăng ký (`POST /register`), Đăng nhập (`POST /login`), Đăng xuất (`GET /logout`), Phân quyền RBAC (`requireAuth`, `requireAdmin`).
     - `apiController` & `shopController`: Live Search (`GET /api/products/search`), Bộ lọc đa tiêu chí (`GET /products`), Giỏ hàng (`POST/PATCH/DELETE /api/cart`), Gợi ý phụ kiện Cross-sell, Mã giảm giá (`POST /api/cart/voucher`), Đặt hàng Transaction trừ kho (`POST /checkout`), Xác nhận VietQR (`POST /orders/:id/confirm-payment`), Hủy đơn hoàn kho (`POST /orders/:id/cancel`).
     - `adminController`: CRUD Sản phẩm, Cập nhật tồn kho trực tuyến (`PATCH /admin/inventory/:productId`), Xử lý lịch thử đàn (`PATCH /admin/inquiries/:id/status`), Kiểm duyệt đánh giá (`DELETE /admin/reviews/:id`).
  2. **Kiểm thử giao diện tự động E2E bằng Selenium WebDriver + TestNG + Page Object Model (Y4 — 10 Test Cases):**
     - Luồng Đăng ký thành viên mới & kiểm tra lỗi giá trị biên trên giao diện `/register`.
     - Luồng Đăng nhập sai mật khẩu, Đăng nhập Customer, Đăng nhập Admin chuyển hướng `/admin` trên `/login`.
     - Luồng **CRUD hoàn chỉnh trên giao diện Quản lý Danh mục (`/admin/categories`)**: Tạo mới modal → Đọc hiển thị bảng → Sửa thông tin modal → Xóa dòng kèm hộp thoại xác nhận `window.confirm`.
     - Luồng **CRUD hoàn chỉnh trên giao diện Quản lý Sản phẩm (`/admin/products`)**: Thêm nhạc cụ mới → Tìm kiếm theo mã SKU → Cập nhật giá & tồn kho → Xóa nhạc cụ.
- **Ngoài phạm vi (Out-of-Scope):** Kiểm thử hiệu năng chịu tải lớn (JMeter) và kiểm thử đồ họa khung hình WebGL Three.js FPS.

### 1.2. Môi trường & Công cụ kiểm thử
| Thành phần | Cấu hình chuẩn |
| :--- | :--- |
| **Ứng dụng đích (SUT)** | Node.js `v24.x` + Express `5.3.0` + SQLite (`database/melody_music.sqlite`) tại `http://localhost:3000` |
| **Ngôn ngữ & Build** | Java JDK 17+ / Apache Maven (`pom.xml`) |
| **Framework kiểm thử** | **JUnit Jupiter 5.11.3** (Y3 Controller Tests) & **TestNG 7.10.2** (Y4 UI Suite & Smoke Group) |
| **Tự động hóa UI** | **Selenium WebDriver 4.26.0** (Mô hình Page Object Model, Chrome Headless/Headed) |
| **Báo cáo & CI/CD** | **ExtentReports 5.1.2** (`target/extent-reports/Melody_Automation_Report.html`) + **GitHub Actions** (`.github/workflows/automation-tests.yml`) |

### 1.3. Phân nhóm kiểm thử (Test Groups) & Tiêu chí Đạt (Pass/Exit Criteria)
- **Nhóm `smoke`:** 12 kịch bản đường găng quan trọng nhất (Đăng ký, Đăng nhập Admin/Customer, Đặt hàng trừ kho, CRUD Sản phẩm & Danh mục) — bắt buộc đạt **100% PASS** trên mọi lần `push` / `pull_request`.
- **Nhóm `regression`:** Toàn bộ **28 Test Cases** (18 JUnit + 10 Selenium TestNG) bao phủ cả luồng tích cực (Positive), tiêu cực (Negative), giá trị biên (Boundary) và toàn vẹn Transaction CSDL.
- **Dữ liệu kiểm thử độc lập:** Tự động chạy `node database/seeds/seed.js --reset` trước phiên kiểm thử và dùng hậu tố thời gian thực (`System.currentTimeMillis()`) cho email/SKU tạo mới để chạy lặp lại nhiều lần không xung đột khóa `UNIQUE`.

---

## PHẦN 2: BỘ TEST CASE CHI TIẾT CHO CONTROLLER — JUNIT 5 (Y2 & Y3)

| Mã TC | Controller / Endpoint | Kỹ thuật | Nhóm | Tên kịch bản & Dữ liệu đầu vào | Kết quả mong đợi (Expected) | Lớp & Phương thức JUnit 5 |
| :---: | :--- | :---: | :---: | :--- | :--- | :--- |
| **TC_J01** | `authController.postLogin` | EP / DT | `smoke` | Đăng nhập Admin hợp lệ (`admin@gmail.com` / `admin123`) | HTTP `302`, `Location: /admin`, cấp cookie `connect.sid` | `AuthControllerJUnitTest#testAdminLoginSuccess` |
| **TC_J02** | `authController.postLogin` | EP / DT | `smoke` | Đăng nhập Customer hợp lệ (`nguyenvan.an@email.com` / `123456`) | HTTP `302`, `Location: /`, hiển thị tên người dùng trên Header | `AuthControllerJUnitTest#testCustomerLoginSuccess` |
| **TC_J03** | `authController.postLogin` | EP (Negative) | `regression` | Đăng nhập sai mật khẩu / email không tồn tại (Parameterized 3 bộ dữ liệu) | HTTP `401`, hiển thị thông báo *"Email hoặc mật khẩu không chính xác"* | `AuthControllerJUnitTest#testLoginInvalidCredentials` |
| **TC_J04** | `authController.postRegister` | BVA (6 ký tự) | `smoke` | Đăng ký thành viên mới hợp lệ với mật khẩu đúng biên dưới `6 ký tự` (`123456`) | HTTP `302`, `Location: /`, tạo bản ghi mới trong bảng `users` | `AuthControllerJUnitTest#testRegisterValidAtMinBoundary` |
| **TC_J05** | `authController.postRegister` | BVA (5 ký tự) | `regression` | Đăng ký thất bại do mật khẩu dưới biên `5 ký tự` (`12345`) | HTTP `400`, báo lỗi *"Mật khẩu phải có ít nhất 6 ký tự"* | `AuthControllerJUnitTest#testRegisterPasswordBelowMinBoundary` |
| **TC_J06** | `authController.postRegister` | EP (Negative) | `regression` | Đăng ký thất bại do `confirm_password` không khớp `password` | HTTP `400`, báo lỗi *"Mật khẩu xác nhận không khớp"* | `AuthControllerJUnitTest#testRegisterMismatchedConfirmPassword` |
| **TC_J07** | `authController.postRegister` | EP (Unique) | `regression` | Đăng ký thất bại do trùng email đã tồn tại (`nguyenvan.an@email.com`) | HTTP `409`, báo lỗi *"Email này đã được sử dụng"* | `AuthControllerJUnitTest#testRegisterDuplicateEmail` |
| **TC_J08** | `apiController.searchProducts` | EP | `smoke` | Live Search với từ khóa `"Gibson"` (`GET /api/products/search?q=Gibson`) | HTTP `200` JSON `ok: true`, `total >= 1`, chứa SKU `GBS-LP50S` | `ShopAndApiControllerJUnitTest#testLiveSearchValidKeyword` |
| **TC_J09** | `apiController.searchProducts` | BVA (Rỗng) | `regression` | Live Search với từ khóa rỗng `q=""` | HTTP `200` JSON `ok: true`, `total: 0`, `items: []` | `ShopAndApiControllerJUnitTest#testLiveSearchEmptyKeyword` |
| **TC_J10** | `shopController.products` | DT | `regression` | Lọc kết hợp Thương hiệu Fender (`brand=2`) + Giá `>= 10.000.000` + Sort giảm dần | HTTP `200`, hiển thị `Fender Player Stratocaster` và thanh `data-active-filter-chips` | `ShopAndApiControllerJUnitTest#testMultiCriteriaFilterAndChips` |
| **TC_J11** | `apiController.addToCart` & `Product.findAccessorySuggestions` | DT (Cross-sell) | `smoke` | Thêm Piano `Roland FP-30X` (`id=3`) vào giỏ → kiểm tra gợi ý phụ kiện | HTTP `200` JSON, `suggestions[0].sku == "ACC-PDL-RLD"` (Pedal Roland DP-10) | `ShopAndApiControllerJUnitTest#testCartCrossSellForPiano` |
| **TC_J12** | `apiController.applyVoucher` | BVA (`< 5M` vs `>= 5M`) | `regression` | Áp mã `MELODY10` khi giỏ `< 5tr` (1× F310 = 3.59tr) so với `>= 5tr` (2× F310 = 7.18tr) | `< 5tr` trả HTTP `400`; `>= 5tr` trả HTTP `200` với `discount = 718000` | `ShopAndApiControllerJUnitTest#testVoucherMinOrderBoundary` |
| **TC_J13** | `shopController.postCheckout` & `confirmPayment` | ST (VietQR) | `smoke` | Đặt đơn `bank_qr` → kiểm tra trừ kho → xác nhận thanh toán VietQR | Đơn tạo `unpaid`, kho giảm đúng SL; sau `confirm-payment` chuyển `paid` & `confirmed` | `ShopAndApiControllerJUnitTest#testVietQrCheckoutAndConfirmPayment` |
| **TC_J14** | `accountController.cancelOrder` | ST (Hoàn kho) | `smoke` | Khách hàng hủy đơn đang `pending` (`POST /orders/:id/cancel`) | Đơn chuyển `cancelled`, số lượng tồn kho được cộng hoàn lại chính xác | `ShopAndApiControllerJUnitTest#testCancelPendingOrderRestoresInventory` |
| **TC_J15** | `middlewares/auth.requireAdmin` | DT (RBAC) | `smoke` | Kiểm tra chặn quyền truy cập `/admin` với Guest và với Customer | Guest bị redirect `302` sang `/login?...&admin=1`; Customer bị redirect `302` về `/` | `AdminControllerJUnitTest#testAdminRbacProtection` |
| **TC_J16** | `adminController` Product CRUD | EP / ST | `smoke` | Tạo sản phẩm mới → Cập nhật giá & kho → Xóa sản phẩm vừa tạo | Tạo `302`, cập nhật thành công, `DELETE` trả `200 { ok: true }` | `AdminControllerJUnitTest#testAdminProductCrudLifecycle` |
| **TC_J17** | `adminController.deleteProduct` | EP (FK Restrict) | `regression` | Xóa sản phẩm đã nằm trong đơn hàng lịch sử (`id=1` Yamaha F310) | Từ chối xóa với HTTP `400` (`ok: false`) bảo vệ toàn vẹn khóa ngoại `order_items` | `AdminControllerJUnitTest#testCannotDeleteOrderedProduct` |
| **TC_J18** | `adminController.updateInventory` | BVA (`qty=0` vs `qty>0`) | `regression` | Cập nhật tồn kho về `0` rồi cập nhật lên `12` (`PATCH /admin/inventory/:id`) | `qty=0` → `lowStock: true` & `status='out_of_stock'`; `qty=12` → `lowStock: false` & `status='active'` | `AdminControllerJUnitTest#testInlineInventoryZeroBoundarySync` |

---

## PHẦN 3: BỘ TEST CASE TỰ ĐỘNG HÓA GIAO DIỆN — SELENIUM + TESTNG + POM (Y4)

| Mã TC | Trang giao diện (Page Object) | Nhóm | Các bước tự động hóa trên trình duyệt | Kết quả mong đợi trên UI | Lớp & Phương thức TestNG |
| :---: | :--- | :---: | :--- | :--- | :--- |
| **TC_S01** | `RegisterPage` (`/register`) | `smoke` | Mở `/register`, điền Họ tên, Email động, SĐT, Mật khẩu `User@123`, tích điều khoản, nhấn *Tạo tài khoản* | Chuyển hướng về `/`, trang `/profile` hiển thị đúng họ tên & email vừa đăng ký | `AuthSeleniumTest#testRegisterNewCustomerSuccess` |
| **TC_S02** | `RegisterPage` (`/register`) | `regression` | Mở `/register`, nhập mật khẩu xác nhận khác mật khẩu gốc, tích điều khoản, nhấn *Tạo tài khoản* | Giữ lại trang `/register`, hiển thị hộp cảnh báo lỗi *"Mật khẩu xác nhận không khớp"* | `AuthSeleniumTest#testRegisterMismatchedPasswordShowsError` |
| **TC_S03** | `LoginPage` (`/login`) | `regression` | Mở `/login`, nhập `admin@gmail.com` và mật khẩu sai `WrongPassword999`, nhấn *Đăng nhập* | Hiển thị banner lỗi màu đỏ *"Email hoặc mật khẩu không chính xác"* | `AuthSeleniumTest#testLoginWrongPasswordShowsError` |
| **TC_S04** | `LoginPage` (`/login`) | `smoke` | Mở `/login`, nhập `admin@gmail.com` / `admin123`, nhấn *Đăng nhập* | Tự động chuyển vào `/admin`, hiển thị tiêu đề *"Tổng quan vận hành"* | `AuthSeleniumTest#testAdminLoginRedirectsToDashboard` |
| **TC_S05** | `AdminCategoriesPage` (`/admin/categories`) | `smoke` | Admin nhấn *Thêm danh mục* → nhập Tên & Slug trong `#cat-modal` → nhấn *Lưu* | Modal đóng, dòng danh mục mới xuất hiện trong bảng `.data-table` | `AdminCategoryCrudSeleniumTest#testCreateCategoryUI` |
| **TC_S06** | `AdminCategoriesPage` (`/admin/categories`) | `smoke` | Đọc & kiểm tra tên danh mục và mã `slug` trên bảng sau phiên đăng nhập mới | Hiển thị chính xác tên và `slug` vừa tạo bền vững trong CSDL | `AdminCategoryCrudSeleniumTest#testReadCreatedCategoryUI` |
| **TC_S07** | `AdminCategoriesPage` (`/admin/categories`) | `smoke` | Nhấn nút *Sửa* (`button[data-edit-cat]`) trên dòng danh mục mới → đổi tên → nhấn *Lưu* | Bảng cập nhật tên danh mục mới thành công | `AdminCategoryCrudSeleniumTest#testUpdateCategoryNameUI` |
| **TC_S08** | `AdminCategoriesPage` (`/admin/categories`) | `smoke` | Nhấn nút *Xóa* (`.delete-btn`) → chấp nhận `Alert.accept()` → chờ hiệu ứng xóa | Dòng danh mục biến mất khỏi bảng và khỏi CSDL | `AdminCategoryCrudSeleniumTest#testDeleteCategoryWithConfirmAlertUI` |
| **TC_S09** | `AdminProductsPage` (`/admin/products`) | `smoke` | Mở `/admin/products/add` → điền Tên, SKU động, Giá, Tồn kho → Lưu → Lọc theo SKU | Sản phẩm mới hiển thị đúng tên, SKU, giá định dạng VNĐ trên bảng | `AdminProductCrudSeleniumTest#testCreateAndSearchProductUI` |
| **TC_S10** | `AdminProductsPage` (`/admin/products`) | `smoke` | Nhấn *Sửa* sản phẩm vừa tạo → đổi giá & tồn kho → Lưu → Nhấn *Xóa* + `Alert.accept()` | Giá cập nhật đúng sau khi sửa, và dòng sản phẩm bị xóa sạch sau khi xác nhận xóa | `AdminProductCrudSeleniumTest#testUpdateAndDeleteProductUI` |
