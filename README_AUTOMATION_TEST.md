# HƯỚNG DẪN CHẠY KIỂM THỬ TỰ ĐỘNG & ĐƯA LÊN GITHUB ACTIONS (Y1 – Y6)

Tài liệu này hướng dẫn cách khởi chạy ứng dụng **MELODY • ATELIER** cùng bộ kiểm thử tự động **JUnit 5 + TestNG + Selenium WebDriver + ExtentReports** trên máy cá nhân (IntelliJ IDEA / Eclipse / NetBeans / CLI) và trên **GitHub Actions**.

---

## 1. Cấu trúc thư mục Kiểm thử & Hồ sơ Assignment

```text
Melody/
├── pom.xml                                                 # Cấu hình Maven (JUnit 5.11, TestNG 7.10, Selenium 4.26, ExtentReports 5.1)
├── .github/workflows/automation-tests.yml                  # GitHub Actions CI/CD (Push/PR, Smoke group, Upload Artifacts)
├── src/test/
│   ├── resources/
│   │   ├── testng.xml                                      # Full Regression Suite cho Selenium UI + ExtentTestNGListener
│   │   └── testng-smoke.xml                                # Smoke Group Suite (<include name="smoke"/>)
│   └── java/com/melody/
│       ├── config/
│       │   ├── TestConfig.java                             # Tham số cấu hình runtime (baseUrl, headless, tài khoản mẫu)
│       │   ├── ServerLifecycleManager.java                 # Tự động seed SQLite & bật Express server nếu cổng 3000 chưa chạy
│       │   ├── ExtentReportManager.java                    # Cấu hình giao diện Dark Theme cho ExtentReports HTML
│       │   └── ExtentTestNGListener.java                   # Tự động chụp ảnh màn hình Base64 khi Selenium test thất bại
│       ├── junit/                                          # [Y3] 18 kịch bản JUnit 5 kiểm thử Controller & API (TC_J01 -> TC_J18)
│       │   ├── HttpTestClient.java
│       │   ├── AuthControllerJUnitTest.java
│       │   ├── ShopAndApiControllerJUnitTest.java
│       │   └── AdminControllerJUnitTest.java
│       ├── pages/                                          # [Y4] Mô hình Page Object Model (POM)
│       │   ├── BasePage.java
│       │   ├── RegisterPage.java
│       │   ├── LoginPage.java
│       │   ├── AdminCategoriesPage.java
│       │   └── AdminProductsPage.java
│       └── selenium/                                       # [Y4] 10 kịch bản Selenium + TestNG kiểm thử UI (TC_S01 -> TC_S10)
│           ├── BaseSeleniumTest.java
│           ├── AuthSeleniumTest.java
│           ├── AdminCategoryCrudSeleniumTest.java
│           └── AdminProductCrudSeleniumTest.java
├── docs/testing-assignment/
│   ├── 01_RAG_Business_Rules_Context.md                    # Tri thức Business Rules trích xuất từ source code (RAG Context)
│   ├── 02_Test_Plan_va_Test_Cases_Y2.md                    # Test Plan + Đặc tả chi tiết 28 Test Cases (Y2 & Y3)
│   ├── 03_Prompt_RAG_AI_Draft_vs_Edited_Y2.md              # Hồ sơ Prompt RAG + Bản AI sinh v1.0 + Bản SV chỉnh sửa v2.0 (Y2)
│   ├── 04_Minh_Chung_Su_Dung_AI_5_Giai_Doan_Y6.md          # Minh chứng sử dụng AI đầy đủ 5 giai đoạn bắt buộc (Y6)
│   └── Test_Cases_Melody_Atelier.xlsx                      # File Excel Test Plan & 28 Test Cases chuẩn nộp LMS
└── BAO_CAO_ASSIGNMENT_KIEM_THU_AI.docx                     # Báo cáo tổng hợp Assignment Kiểm thử nâng cao cùng AI (Word)
```

---

## 2. Chạy ứng dụng Web MELODY • ATELIER (Y1)

```powershell
npm install
npm run db:reset
npm start
```
- Truy cập Showroom: http://localhost:3000
- Tài khoản Admin: `admin@gmail.com` / `admin123`
- Tài khoản Khách hàng: `nguyenvan.an@email.com` / `123456`

*(Lưu ý: Ngay cả khi bạn chưa chạy `npm start`, lớp `ServerLifecycleManager.java` trong bộ test sẽ tự động kiểm tra cổng `3000`, tự động nạp dữ liệu mẫu và khởi chạy `node src/app.js` trước khi chạy test!)*

---

## 3. Các lệnh chạy Kiểm thử Tự động với Maven (Y3, Y4, Y5)

| Mục đích thực thi | Lệnh Maven tương ứng |
|---|---|
| **Chạy toàn bộ 28 Test Cases (JUnit 5 + TestNG Selenium Headless)** | `mvn test` |
| **Chạy riêng nhóm `smoke` (15 Test Cases cốt lõi — Y5)** | `mvn test -Psmoke` |
| **Chạy riêng bộ JUnit 5 Controller Tests (Y3 — 18 TCs)** | `mvn test -Pjunit` |
| **Chạy riêng bộ Selenium WebDriver UI CRUD (Y4 — 10 TCs)** | `mvn test -Pselenium` |
| **Mở trình duyệt Chrome trực quan khi bảo vệ trước Giảng viên** | `mvn test -Pselenium -Dheadless=false` |

### Vị trí xuất Báo cáo Kiểm thử (Reports)
- **Extent Report HTML trực quan:** `target/extent-reports/Melody_Automation_Report.html`
- **TestNG & JUnit Surefire Reports:** `target/surefire-reports/index.html`

---

## 4. Đẩy Source Code lên GitHub & Kích hoạt GitHub Actions (Y5)

```powershell
git add .
git commit -m "feat(qa): complete JUnit 5, TestNG, Selenium POM, CI/CD & AI testing evidence (Y1-Y6)"
git branch -M main
git remote add origin https://github.com/<TEN_TAI_KHOAN_GITHUB>/<TEN_REPO>.git
git push -u origin main
```

Sau khi `git push`, vào tab **Actions** trên GitHub Repository:
1. Workflow **Melody Atelier — Automation Tests (JUnit 5 + TestNG + Selenium)** sẽ tự động kích hoạt.
2. Để chạy riêng nhóm `smoke` theo yêu cầu giảng viên khi vấn đáp: bấm **Run workflow** → chọn `smoke` → bấm **Run workflow**.
3. Sau khi job hoàn tất, kéo xuống mục **Artifacts** ở cuối trang Summary để tải gói `melody-automation-test-reports-<run_number>.zip` chứa `Melody_Automation_Report.html`.
