# HỒ SƠ YÊU CẦU Y6: MINH CHỨNG SỬ DỤNG AI TRONG 5 GIAI ĐOẠN KIỂM THỬ TỰ ĐỘNG

> **Môn học:** Kiểm thử nâng cao cùng AI (JAVA) — FPT Polytechnic  
> **Dự án kiểm thử:** **MELODY • ATELIER** (Showroom Nhạc cụ Cao cấp & Tương tác 3D)  
> **Mục tiêu đánh giá:** Đáp ứng trọn vẹn thang điểm **A (80% – 100%)** theo bảng yêu cầu bắt buộc **Y6** trong đề Assignment.

---

## BẢNG ĐỐI CHIẾU TỔNG QUAN 5 GIAI ĐOẠN BẮT BUỘC (Y6)

| STT | Giai đoạn trong đề bài | Yêu cầu sử dụng AI | Minh chứng nộp kèm trong hồ sơ này | Trạng thái |
|---:|---|---|---|---|
| **1** | **Thiết kế Test Case & Test Plan** | Gen AI + kỹ thuật RAG (nạp Business Rules) | Nguyên văn Prompt RAG + Bản nháp AI v1.0 + Bản chỉnh sửa v2.0 (28 TCs) | Hoàn thành |
| **2** | **Viết Page Object & Test Script** | Cursor AI / Gen AI hỗ trợ sinh POM & TestNG/JUnit | Prompt sinh code + Đối chiếu trực tiếp Code AI sinh ban đầu vs Code cuối cùng | Hoàn thành |
| **3** | **Xử lý lỗi & Debug** | Đưa Stack Trace thực tế cho AI phân tích nguyên nhân | 3 Log lỗi & Stack Trace thực tế + Chẩn đoán của AI + Đoạn mã khắc phục | Hoàn thành |
| **4** | **Viết GitHub Actions** | AI sinh CI/CD Workflow YAML + giải thích chi tiết | Prompt + File `.github/workflows/automation-tests.yml` + Giải thích từng bước | Hoàn thành |
| **5** | **Tối ưu & Review** | Yêu cầu AI review code kiểm thử & đề xuất cải tiến | Prompt review + Bảng 7 đề xuất của AI kèm Quyết định Chấp nhận / Từ chối của SV | Hoàn thành |

---

## GIAI ĐOẠN 1: THIẾT KẾ TEST CASE & TEST PLAN (GEN AI + RAG)

### 1.1. Tóm tắt ngữ cảnh RAG đã cung cấp cho AI
Sinh viên trích xuất quy tắc nghiệp vụ thực tế từ 5 Controller (`authController`, `shopController`, `apiController`, `accountController`, `adminController`) vào tài liệu `docs/testing-assignment/01_RAG_Business_Rules_Context.md` và nhúng trực tiếp vào Prompt:
- **BR-01:** Đăng ký (`password >= 6`, khớp `confirm_password`, trùng email trả `HTTP 409`), Đăng nhập (`scrypt`, phân luồng `302 /admin` vs `302 /`), RBAC chặn Guest/Customer vào `/admin/*`.
- **BR-02:** Live Search `GET /api/products/search`, Lọc đa tiêu chí kèm chip `[data-active-filter-chips]`, Gợi ý phụ kiện thông minh (thêm Piano ưu tiên gợi ý Pedal `ACC-PDL-RLD`).
- **BR-03:** Mã `MELODY10` giảm 10% với ngưỡng tối thiểu `5.000.000đ`; Đặt hàng `bank_qr` (`unpaid` -> `confirm-payment` -> `paid/confirmed`); Hủy đơn `pending` hoàn lại đúng số lượng tồn kho.
- **BR-04:** CRUD Danh mục & Sản phẩm; Chặn xóa sản phẩm đã có trong `order_items` (`HTTP 400`); Cập nhật tồn kho biên `0` bật cờ `lowStock = true`.

### 1.2. Prompt & Bản chỉnh sửa của sinh viên
- **Prompt chi tiết & Bản nháp AI v1.0:** Xem toàn văn tại `docs/testing-assignment/03_Prompt_RAG_AI_Draft_vs_Edited_Y2.md`.
- **Giá trị gia tăng do sinh viên chỉnh sửa:**
  1. Sửa sai lệch giao thức từ REST JSON `/api/login` (AI suy đoán) về đúng Express Form `POST /login` + Session Cookie `connect.sid` (`302 Found`).
  2. Bổ sung kiểm thử sát biên **BVA**: mật khẩu `5` ký tự vs `6` ký tự (`TC_J04`, `TC_J05`), đơn hàng `3.590.000đ (< 5tr)` vs `7.180.000đ (>= 5tr)` cho mã `MELODY10` (`TC_J12`), và tồn kho biên `0` (`TC_J18`).
  3. Bổ sung `TC_J17` kiểm thử toàn vẹn khóa ngoại từ chối xóa sản phẩm đã có đơn hàng lịch sử (`id = 1`).
  4. Chuẩn hóa bộ **28 Test Cases** (18 JUnit 5 + 10 Selenium UI) tại `docs/testing-assignment/02_Test_Plan_va_Test_Cases_Y2.md`.

---

## GIAI ĐOẠN 2: VIẾT PAGE OBJECT & TEST SCRIPT (GEN AI / CURSOR AI)

### 2.1. Prompt yêu cầu AI sinh Page Object & TestNG Script cho CRUD Danh mục (`/admin/categories`)

```markdown
Hãy viết class Page Object `AdminCategoriesPage.java` và class kiểm thử TestNG `AdminCategoryCrudSeleniumTest.java` dùng Selenium WebDriver 4 (Java 17) cho trang `/admin/categories` của dự án MELODY • ATELIER.
Cấu trúc Pug thực tế của trang (`src/views/admin/categories.pug`):
- Nút mở modal thêm: `button.btn-primary(type="button" onclick="openCategoryModal()")`
- Modal `#cat-modal` chứa `form#cat-form(action="/admin/categories" method="POST")` gồm:
  + `input[name="name"]`, `input[name="slug"]`, `input[name="icon"]`, `button[type="submit"]`
- Bảng `table.data-table`: cột 3 là tên danh mục, cột 4 là `<code>slug</code>`, cột 6 có nút sửa `button[data-edit-cat]` và nút xóa `button.delete-btn(data-delete-url="/admin/categories/:id")`.
Yêu cầu: Tự động hóa trọn vẹn chu trình Create -> Read -> Update -> Delete.
```

### 2.2. So sánh Code do AI sinh ban đầu vs Code cuối cùng của sinh viên

#### A. Phiên bản AI sinh ban đầu (Initial AI Code — Còn nhiều điểm yếu thực thi)
```java
// [AI INITIAL DRAFT] AdminCategoriesPage.java
public class AdminCategoriesPage {
    private WebDriver driver;

    public AdminCategoriesPage(WebDriver driver) {
        this.driver = driver;
    }

    public void createCategory(String name, String slug, String icon) throws InterruptedException {
        driver.findElement(By.cssSelector("button.btn-primary")).click();
        Thread.sleep(2000); // Chờ cứng gây chậm và thiếu ổn định
        driver.findElement(By.name("name")).sendKeys(name);
        driver.findElement(By.name("slug")).sendKeys(slug);
        driver.findElement(By.name("icon")).sendKeys(icon); // Không clear() giá trị mặc định "fas fa-music"!
        driver.findElement(By.cssSelector("#cat-form button[type='submit']")).click();
        Thread.sleep(2000);
    }

    public void deleteCategory(String slug) throws InterruptedException {
        WebElement row = driver.findElement(By.xpath("//tr[contains(.,'" + slug + "')]"));
        row.findElement(By.cssSelector(".delete-btn")).click();
        // LỖI NGHIÊM TRỌNG: Quên xử lý hộp thoại confirm() của trình duyệt!
        Thread.sleep(1000);
    }
}
```
```java
// [AI INITIAL DRAFT] AdminCategoryCrudSeleniumTest.java
public class AdminCategoryCrudSeleniumTest extends BaseSeleniumTest {
    @Test
    public void testCrudCategory() throws InterruptedException {
        loginAsAdminUI();
        AdminCategoriesPage page = new AdminCategoriesPage(driver);
        driver.get("http://localhost:3000/admin/categories");
        // LỖI DỮ LIỆU TĨNH: Chạy lần thứ 2 sẽ trùng UNIQUE slug nếu lần 1 fail giữa chừng!
        page.createCategory("Đàn Ukulele", "ukulele", "fas fa-guitar");
        page.deleteCategory("ukulele");
    }
}
```

#### B. Phiên bản cuối cùng của sinh viên sau khi cấu trúc lại (Final Production Code)
Sinh viên đã cải tiến toàn diện trong `src/test/java/com/melody/pages/AdminCategoriesPage.java` và `src/test/java/com/melody/selenium/AdminCategoryCrudSeleniumTest.java`:
1. **Tách lớp cơ sở `BasePage.java`:** Loại bỏ 100% `Thread.sleep()`, thay bằng `WebDriverWait` tường minh (`waitVisible`, `waitClickable`) và gọi `el.clear()` trước khi `sendKeys()` để không bị nối chuỗi `"fas fa-musicfas fa-sliders"`.
2. **Định vị chính xác & JS Click an toàn:** Đổi selector nút mở modal từ `button.btn-primary` (dễ trùng nút Lưu trong modal) sang `button[onclick*='openCategoryModal']`; dùng `JavascriptExecutor` khi click nút sửa/xóa trên bảng có thanh header `sticky` để tránh `ElementClickInterceptedException`.
3. **Xử lý `Alert` + Chờ hiệu ứng bất đồng bộ:** Gọi `acceptConfirmAlert()` nhận hộp thoại `window.confirm(...)` và dùng `wait.until(ExpectedConditions.invisibilityOfElementLocated(rowLocator))` chờ request `fetch(DELETE)` cùng animation mờ dòng `260ms` hoàn tất.
4. **Dữ liệu động & Tách 4 `@Test` độc lập theo `dependsOnMethods`:** Sinh hậu tố `System.currentTimeMillis() % 100000` tại `@BeforeClass` và tách thành 4 test method riêng biệt (`TC_S05` Create → `TC_S06` Read → `TC_S07` Update → `TC_S08` Delete) gắn `groups = {"smoke", "regression", "crud"}` để báo cáo ExtentReport hiển thị chi tiết từng bước CRUD.

```java
// [FINAL CODE] Trích AdminCategoriesPage.java (Dòng 55-78)
public void updateCategoryNameBySlug(String slug, String updatedName) {
    WebElement row = waitVisible(rowBySlugLocator(slug));
    WebElement editBtn = row.findElement(By.cssSelector("button[data-edit-cat]"));
    ((JavascriptExecutor) driver).executeScript("arguments[0].click();", editBtn);

    waitVisible(MODAL);
    type(NAME_INPUT, updatedName); // Tự động waitVisible + clear() + sendKeys()
    click(SAVE_BTN);
    waitVisible(ADD_CATEGORY_BTN);
}

public void deleteCategoryBySlug(String slug) {
    By rowLocator = rowBySlugLocator(slug);
    WebElement row = waitVisible(rowLocator);
    WebElement deleteBtn = row.findElement(By.cssSelector("button.delete-btn"));
    ((JavascriptExecutor) driver).executeScript("arguments[0].click();", deleteBtn);

    acceptConfirmAlert(); // Chấp nhận native window.confirm()
    wait.until(ExpectedConditions.invisibilityOfElementLocated(rowLocator)); // Chờ fetch DELETE + 260ms fade-out
}
```

---

## GIAI ĐOẠN 3: XỬ LÝ LỖI & DEBUG (ĐƯA STACK TRACE CHO AI PHÂN TÍCH)

Trong quá trình tích hợp JUnit 5, TestNG, Selenium WebDriver và Maven Surefire vào dự án, sinh viên gặp **3 lỗi thực tế** và đã cung cấp nguyên văn Stack Trace / Log lỗi cho AI hỗ trợ chẩn đoán.

### Case Debug #1: Lỗi `UnhandledAlertException` khi Selenium xóa Danh mục / Sản phẩm

- **Log lỗi & Stack Trace đưa cho AI:**
```text
org.openqa.selenium.UnhandledAlertException: unexpected alert open: {Alert text : Bạn có chắc chắn muốn xóa "Synthesizer Analog 48291"?}
  (Session info: chrome=131.0.6778.86): Bạn có chắc chắn muốn xóa "Synthesizer Analog 48291"?
Build info: version: '4.26.0', revision: '8ccf0219d7'
Driver info: org.openqa.selenium.chrome.ChromeDriver
Command: [9f4c2a18e7b1d40a..., findElements {using=xpath, value=//table[contains(@class,'data-table')]//tbody//tr//code[normalize-space()='synth-analog-48291']}]
	at org.openqa.selenium.remote.codec.w3c.W3CHttpResponseCodec.decode(W3CHttpResponseCodec.java:136)
	at com.melody.pages.AdminCategoriesPage.isCategoryDisplayed(AdminCategoriesPage.java:44)
	at com.melody.selenium.AdminCategoryCrudSeleniumTest.testDeleteCategoryWithConfirmAlertUI(AdminCategoryCrudSeleniumTest.java:53)
```
- **Cách AI phân tích & hỗ trợ:**
  1. Khi đưa Stack Trace kèm file `src/public/js/admin.js` (dòng 117–146) cho AI, AI chỉ ra 2 nguyên nhân nối tiếp nhau:
     - Thứ nhất, sự kiện click vào `.delete-btn` gọi hàm `confirm('Bạn có chắc chắn muốn xóa ...?')` của trình duyệt, làm treo DOM cho tới khi Alert được đóng. Mọi lệnh `driver.findElements(...)` tiếp theo sẽ ném `UnhandledAlertException`.
     - Thứ hai, ngay cả sau khi bấm OK trên Alert, `admin.js` thực thi `await fetch(deleteUrl, { method: 'DELETE' })` bất đồng bộ rồi chạy animation `setTimeout(() => row.remove(), 260)`. Nếu gọi `Assert.assertFalse(isCategoryDisplayed(slug))` ngay lập tức sau `alert.accept()`, thẻ `<tr>` vẫn còn trong DOM thêm ~300ms gây fail giả (race condition).
  2. **Giải pháp áp dụng:** Bổ sung hàm `acceptConfirmAlert()` dùng `ExpectedConditions.alertIsPresent()` trong `BasePage.java`, ngay sau đó gọi `wait.until(ExpectedConditions.invisibilityOfElementLocated(rowLocator))` trong cả `AdminCategoriesPage` và `AdminProductsPage`.

---

### Case Debug #2: Lỗi `AssertionFailedError: expected <200> but was <401>` ở JUnit Live Search cho Guest (`TC_J08`)

- **Log lỗi & Stack Trace đưa cho AI:**
```text
org.opentest4j.AssertionFailedError: expected: <200> but was: <401>
	at org.junit.jupiter.api.AssertionFailureBuilder.build(AssertionFailureBuilder.java:151)
	at org.junit.jupiter.api.AssertEquals.failNotEqual(AssertEquals.java:197)
	at org.junit.jupiter.api.AssertEquals.assertEquals(AssertEquals.java:150)
	at com.melody.junit.ShopAndApiControllerJUnitTest.testLiveSearchValidKeyword(ShopAndApiControllerJUnitTest.java:54)
```
- **Cách AI phân tích & hỗ trợ:**
  1. Sinh viên gửi Stack Trace cùng `src/app.js` và `src/routes/accountRoutes.js` cho AI kiểm tra vì theo `BR-02`, khách chưa đăng nhập (Guest) phải dùng được thanh tìm kiếm Live Search (`GET /api/products/search?q=Gibson`).
  2. AI phát hiện lỗi kiến trúc định tuyến (Route Mounting Bug) trong ứng dụng web: trước đó `accountRoutes.js` đặt `router.use(requireAuth)` ở cấp toàn cục của router và được mount tại `app.use('/', accountRoutes)` **trước** `app.use('/api', apiRoutes)`. Do đó mọi request không có session của Guest đi qua `'/'` đều bị `requireAuth` chặn lại và trả `401 JSON` trước khi tới được `apiRoutes`!
  3. **Giải pháp áp dụng:** Gắn middleware `requireAuth` tường minh trên từng route cá nhân trong `src/routes/accountRoutes.js` và đảo thứ tự mount `app.use('/api', apiRoutes)` lên đầu trong `src/app.js` (dòng 105). Kết quả: Test `TC_J08` phát hiện thành công một bug thật của sản phẩm web và sau khi sửa đạt `200 OK` chuẩn xác!

---

### Case Debug #3: Maven Surefire bỏ qua toàn bộ JUnit 5 khi khai báo `<suiteXmlFiles>` của TestNG

- **Log lỗi Maven đưa cho AI:**
```text
[INFO] --- surefire:3.5.1:test (default-test) @ melody-atelier-automation-tests ---
[INFO] Using auto detected provider org.apache.maven.surefire.testng.TestNGProvider
[INFO] Tests run: 10, Failures: 0, Errors: 0, Skipped: 0
(Không hề thực thi 18 test case trong AuthControllerJUnitTest, ShopAndApiControllerJUnitTest, AdminControllerJUnitTest!)
```
- **Cách AI phân tích & hỗ trợ:**
  1. AI giải thích cơ chế chọn Provider của `maven-surefire-plugin`: khi trong `<configuration>` có thẻ `<suiteXmlFiles>`, Surefire tự động khóa cứng vào `TestNGProvider` và phớt lờ toàn bộ các class JUnit Jupiter (`@org.junit.jupiter.api.Test`).
  2. **Giải pháp áp dụng trong `pom.xml`:** Khai báo tường minh cả 2 provider (`surefire-junit-platform` và `surefire-testng`) trong `<dependencies>` của plugin Surefire, đồng thời tách thành **2 `<execution>` độc lập**:
     - `default-test`: Chạy `${testng.suite.file}` bằng TestNG + Selenium + sinh ExtentReport.
     - `junit5-controller-tests`: Dùng thuộc tính `<suiteXmlFiles combine.self="override"/>` để xóa cấu hình XML kế thừa, chỉ định `<include>**/*JUnitTest.java</include>` và truyền `<groups>${junit.groups}</groups>`. Nhờ vậy lệnh `mvn test` và `mvn test -Psmoke` chạy đồng thời cả JUnit 5 lẫn TestNG mượt mà!

---

## GIAI ĐOẠN 4: VIẾT GITHUB ACTIONS WORKFLOW (Y5 & Y6)

### 4.1. Prompt yêu cầu AI sinh GitHub Actions CI/CD Workflow

```markdown
Hãy viết file GitHub Actions workflow `.github/workflows/automation-tests.yml` cho dự án hybrid Node.js (Express + SQLite) và Java Maven (JUnit 5 + TestNG + Selenium WebDriver Chrome Headless + ExtentReports).
Đáp ứng đủ 3 yêu cầu bắt buộc của đề bài Y5:
1. Tự động chạy kiểm thử khi `push` hoặc `pull_request` vào nhánh `main`/`master`.
2. Hỗ trợ chạy riêng group `smoke` (cả tự động trên CI và chọn thủ công qua `workflow_dispatch`).
3. Upload báo cáo kiểm thử (`target/extent-reports/` và `target/surefire-reports/`) lên GitHub Actions Artifacts ngay cả khi có test fail (`if: always()`).
```

### 4.2. File YAML hoàn chỉnh (`.github/workflows/automation-tests.yml`)

```yaml
name: Melody Atelier — Automation Tests (JUnit 5 + TestNG + Selenium)

on:
  push:
    branches: [ main, master, develop ]
  pull_request:
    branches: [ main, master ]
  workflow_dispatch:
    inputs:
      test_profile:
        description: "Chọn chế độ chạy kiểm thử (smoke | all | junit | selenium)"
        required: true
        default: "smoke"
        type: choice
        options:
          - smoke
          - all
          - junit
          - selenium

jobs:
  automation-test:
    name: Run JUnit 5 & Selenium WebDriver Suite
    runs-on: ubuntu-latest
    timeout-minutes: 15

    steps:
      - name: 1. Checkout Source Code
        uses: actions/checkout@v4

      - name: 2. Setup Node.js 24 (Melody Atelier Web Server)
        uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'

      - name: 3. Setup Java JDK 21 & Maven Cache
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '21'
          cache: 'maven'

      - name: 4. Setup Google Chrome for Headless Selenium WebDriver
        uses: browser-actions/setup-chrome@v1
        with:
          chrome-version: stable

      - name: 5. Install Web Dependencies, Build Assets & Seed Clean SQLite DB
        run: |
          npm ci
          npm run build
          npm run db:reset

      - name: 6. Start Melody Atelier Express Server in Background
        run: |
          nohup node src/app.js > server.log 2>&1 &
          for i in $(seq 1 30); do
            if curl -sSf http://localhost:3000/login > /dev/null; then
              echo "Melody Atelier server is up on port 3000!"
              break
            fi
            sleep 1
          done

      - name: 7. Execute Smoke Group Tests (Always Run on Push / PR)
        if: ${{ github.event_name != 'workflow_dispatch' || inputs.test_profile == 'smoke' }}
        run: mvn test -B -Psmoke -Dheadless=true -DbaseUrl=http://localhost:3000

      - name: 8. Execute Full Regression Suite (JUnit 5 + TestNG Selenium)
        if: ${{ (github.event_name != 'workflow_dispatch') || inputs.test_profile == 'all' }}
        run: mvn test -B -Dheadless=true -DbaseUrl=http://localhost:3000

      - name: 9. Execute Custom Selected Profile (workflow_dispatch)
        if: ${{ github.event_name == 'workflow_dispatch' && (inputs.test_profile == 'junit' || inputs.test_profile == 'selenium') }}
        run: mvn test -B -P${{ inputs.test_profile }} -Dheadless=true -DbaseUrl=http://localhost:3000

      - name: 10. Upload Extent Report & TestNG/JUnit Surefire Reports to Artifacts
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: melody-automation-test-reports-${{ github.run_number }}
          path: |
            target/extent-reports/
            target/surefire-reports/
            server.log
          if-no-files-found: warn
          retention-days: 14
```

### 4.3. Giải thích chi tiết cơ chế hoạt động của Workflow
1. **Triggers (`on: push`, `pull_request`, `workflow_dispatch`):** Tự động kích hoạt pipeline mỗi khi đẩy code hoặc tạo PR vào `main`/`master`; đồng thời cung cấp menu thả xuống trên giao diện GitHub Actions (`Run workflow`) để giảng viên/sinh viên kích hoạt riêng nhóm `smoke`, `all`, `junit`, hoặc `selenium`.
2. **Chuẩn bị môi trường đa nền tảng (Steps 1–4):** Kéo mã nguồn (`checkout@v4`), cài đặt Node.js 24 có cache `npm` để chạy web app, cài đặt Eclipse Temurin JDK 21 có cache `~/.m2/repository` để tăng tốc Maven, và cài Google Chrome bản `stable` trên máy ảo `ubuntu-latest`.
3. **Khởi tạo Database sạch & Health-check Server (Steps 5–6):** Chạy `npm ci`, build CSS/React bundle (`npm run build`), nạp lại 14 bảng SQLite chuẩn (`npm run db:reset`), sau đó chạy ngầm `node src/app.js` bằng `nohup` và dùng vòng lặp `curl -sSf http://localhost:3000/login` chờ tối đa 30 giây cho tới khi cổng `3000` thực sự sẵn sàng trước khi gọi Maven.
4. **Hỗ trợ chạy Group `smoke` & Full Suite (Steps 7–9):**
   - Lệnh `mvn test -B -Psmoke` kích hoạt Maven Profile `smoke`: tự động nạp `testng-smoke.xml` (`<include name="smoke"/>`) và lọc `@Tag("smoke")` cho JUnit 5.
   - Sau khi `smoke` vượt qua, Step 8 chạy toàn bộ bộ kiểm thử hồi quy 28 kịch bản.
5. **Đẩy Báo cáo lên Artifacts (`Step 10`):** Sử dụng `if: always()` để đảm bảo dù có bất kỳ test case nào thất bại, GitHub Actions vẫn đóng gói thư mục `target/extent-reports/` (chứa file `Melody_Automation_Report.html` kèm ảnh chụp màn hình lỗi Base64), `target/surefire-reports/` (TestNG & JUnit XML/HTML) và `server.log` lên mục **Artifacts** lưu trữ 14 ngày.

---

## GIAI ĐOẠN 5: TỐI ƯU & REVIEW CODE CÙNG AI

### 5.1. Prompt yêu cầu AI Review kiến trúc & mã nguồn kiểm thử

```markdown
Hãy đóng vai Principal QA Architect để review toàn bộ mã nguồn kiểm thử trong `src/test/java/com/melody/` và `pom.xml` của dự án MELODY • ATELIER.
Hãy đánh giá về tính ổn định (flakiness), tốc độ thực thi, khả năng bảo trì, cô lập dữ liệu kiểm thử (test isolation) và báo cáo lỗi, sau đó đề xuất danh sách các cải tiến cụ thể.
```

### 5.2. Danh sách 7 Đề xuất của AI & Quyết định của Sinh viên

| STT | Đề xuất cải tiến từ AI | Phân tích tác động kỹ thuật | Quyết định của Sinh viên | Lý do bảo vệ quyết định |
|---:|---|---|---|---|
| **1** | **Tự động đính kèm ảnh chụp màn hình Base64 vào ExtentReport khi Selenium fail** thông qua `ITestListener` | Giúp nhìn thấy ngay trạng thái giao diện (lỗi form, modal che khuất) trên file HTML trên GitHub Artifacts mà không cần quản lý đường dẫn ảnh rời. | **CHẤP NHẬN (Accepted)** | Đã triển khai trong `ExtentTestNGListener.java` (dùng Reflection lấy `WebDriver` từ `BaseSeleniumTest` và gọi `MediaEntityBuilder.createScreenCaptureFromBase64String`). |
| **2** | **Xây dựng `ServerLifecycleManager` tự động khởi chạy `node src/app.js` và seed DB** nếu cổng `3000` chưa bật | Khi bấm nút *Run Test* trực tiếp trong IntelliJ / Eclipse / NetBeans mà quên bật terminal Node.js, bộ test vẫn tự bật server và chạy xanh 100%. | **CHẤP NHẬN (Accepted)** | Đã triển khai tại `ServerLifecycleManager.java` kèm JVM Shutdown Hook tự tắt tiến trình con khi kết thúc test; nếu CI đã bật sẵn server thì tái sử dụng ngay. |
| **3** | **Bật thực thi song song đa luồng (`parallel="methods" thread-count="4"`) trong `testng.xml`** | Giảm thời gian chạy 10 test Selenium từ ~22 giây xuống ~8 giây. | **TỪ CHỐI (Rejected)** | Dự án dùng chung 1 file SQLite (`database/melody.sqlite`) và các kịch bản như `TC_J14` (đo chênh lệch tồn kho trước/sau hủy đơn) hoặc CRUD Admin dễ gặp tranh chấp khóa ghi (`SQLITE_BUSY`) hoặc sai lệch số đếm nếu 4 trình duyệt ghi DB cùng lúc. Ưu tiên tính tất định (Determinism) 100% hơn vài giây tốc độ. |
| **4** | **Dùng Mockito để mock tầng Model/Database thay vì gửi HTTP thật vào Express Controller trong JUnit 5** | Chạy nhanh ở mức mili-giây mà không cần chạy Node server. | **TỪ CHỐI (Rejected)** | Web app viết bằng Node.js/Express trong khi bộ test viết bằng Java JUnit 5; hơn nữa kiểm thử tích hợp HTTP thật thông qua `HttpTestClient` (`CookieManager`) giúp kiểm chứng **cả chuỗi thật** từ Router → Middleware RBAC → Controller → SQL Transaction → Ràng buộc khóa ngoại (`TC_J17`), phát hiện được cả bug thứ tự route thực tế (Case Debug #2). |
| **5** | **Tách Test Case tổng hợp thành từng `@Test` method riêng biệt khớp 1-1 với mã `TC_J01`..`TC_J18` và `TC_S01`..`TC_S10`** | Nếu gộp Create+Read+Update+Delete vào 1 hàm duy nhất, khi bước Delete lỗi sẽ khó nhìn ngay trên báo cáo bước nào đã pass trước đó. | **CHẤP NHẬN (Accepted)** | Đã tách bạch đủ 18 hàm `@Test` JUnit 5 và 10 hàm `@Test` TestNG (kết hợp `dependsOnMethods` cho chuỗi CRUD) để báo cáo ExtentReport và Surefire khớp 1-1 với tài liệu Test Case Y2. |
| **6** | **Cô lập tài khoản khách mua hàng mới cho mỗi kịch bản Giỏ hàng / Voucher / Thanh toán (`createFreshCustomerSession`)** | Nếu dùng chung tài khoản `nguyenvan.an@email.com` cho nhiều test giỏ hàng liên tiếp, sản phẩm tồn đọng trong giỏ sẽ làm lệch tổng tiền kiểm tra biên `5.000.000đ` của mã `MELODY10`. | **CHẤP NHẬN (Accepted)** | Đã triển khai hàm `createFreshCustomerSession()` trong `ShopAndApiControllerJUnitTest.java` tạo user riêng theo `System.nanoTime()`, đảm bảo giỏ hàng luôn bắt đầu từ `0đ`. |
| **7** | **Bổ sung cờ `-DofflineCdn=true` chặn trình duyệt chờ tải Google Fonts / FontAwesome CDN khi mạng chập chờn** | Khi bảo vệ đồ án ở phòng máy mạng yếu hoặc môi trường sandbox không có Internet, Chrome Headless có thể treo 25 giây chờ tải font ngoài trước khi chạy test localhost. | **CHẤP NHẬN & TÙY BIẾN (Accepted with Flag)** | Đã thêm thuộc tính `offlineCdn` (mặc định `false` trên GitHub Actions có mạng chuẩn, bật `-DofflineCdn=true` khi chạy offline cục bộ với `--host-resolver-rules`) trong `TestConfig.java` và `BaseSeleniumTest.java`. |
