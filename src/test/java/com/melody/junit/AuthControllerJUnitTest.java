package com.melody.junit;

import com.melody.config.ServerLifecycleManager;
import com.melody.config.TestConfig;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.net.http.HttpResponse;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Y3 — JUnit 5 Integration Tests for authController.js (TC_J01 -> TC_J07).
 * Techniques applied: Equivalence Partitioning (EP), Boundary Value Analysis (BVA), Decision Table (DT).
 */
@DisplayName("Y3 — JUnit 5: AuthController Tests (Login & Register)")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class AuthControllerJUnitTest {

    @BeforeAll
    static void setUpServer() {
        ServerLifecycleManager.ensureServerRunning();
    }

    @Test
    @Order(1)
    @Tag("smoke")
    @Tag("regression")
    @DisplayName("TC_J01 [EP/DT]: Đăng nhập Admin hợp lệ chuyển hướng /admin")
    void testAdminLoginSuccess() throws Exception {
        HttpTestClient client = new HttpTestClient();
        HttpResponse<String> res = client.postForm("/login", Map.of(
                "email", TestConfig.ADMIN_EMAIL,
                "password", TestConfig.ADMIN_PASSWORD
        ));

        assertEquals(302, res.statusCode(), "Valid Admin login must return HTTP 302");
        assertEquals("/admin", res.headers().firstValue("location").orElse(""));

        HttpResponse<String> dashboard = client.get("/admin");
        assertEquals(200, dashboard.statusCode());
        assertTrue(dashboard.body().contains("Tổng quan vận hành"), "Admin dashboard heading should render");
    }

    @Test
    @Order(2)
    @Tag("smoke")
    @Tag("regression")
    @DisplayName("TC_J02 [EP/DT]: Đăng nhập Customer hợp lệ chuyển hướng Trang chủ /")
    void testCustomerLoginSuccess() throws Exception {
        HttpTestClient client = new HttpTestClient();
        HttpResponse<String> res = client.postForm("/login", Map.of(
                "email", TestConfig.CUSTOMER_EMAIL,
                "password", TestConfig.CUSTOMER_PASSWORD
        ));

        assertEquals(302, res.statusCode());
        assertEquals("/", res.headers().firstValue("location").orElse(""));

        HttpResponse<String> profile = client.get("/profile");
        assertEquals(200, profile.statusCode());
        assertTrue(profile.body().contains("Nguyễn Văn An"));
    }

    @ParameterizedTest(name = "TC_J03 [{index}]: email={0}, password={1} -> HTTP 401")
    @Order(3)
    @Tag("regression")
    @CsvSource({
            "admin@gmail.com, wrongpass123",
            "unknown.user@email.com, 123456",
            "nguyenvan.an@email.com, 000000"
    })
    @DisplayName("TC_J03 [EP Negative]: Đăng nhập sai thông tin trả về HTTP 401")
    void testLoginInvalidCredentials(String email, String password) throws Exception {
        HttpTestClient client = new HttpTestClient();
        HttpResponse<String> res = client.postForm("/login", Map.of(
                "email", email,
                "password", password
        ));

        assertEquals(401, res.statusCode());
        assertTrue(res.body().contains("Email hoặc mật khẩu không chính xác"));
    }

    @Test
    @Order(4)
    @Tag("smoke")
    @Tag("regression")
    @DisplayName("TC_J04 [BVA Min=6]: Đăng ký hợp lệ với mật khẩu đúng biên 6 ký tự")
    void testRegisterValidAtMinBoundary() throws Exception {
        HttpTestClient client = new HttpTestClient();
        String uniqueEmail = "junit.user." + System.currentTimeMillis() + "@email.com";

        HttpResponse<String> res = client.postForm("/register", Map.of(
                "name", "JUnit Test Member",
                "email", uniqueEmail,
                "phone", "0905111222",
                "password", "123456",
                "confirm_password", "123456"
        ));

        assertEquals(302, res.statusCode());
        assertEquals("/", res.headers().firstValue("location").orElse(""));
    }

    @Test
    @Order(5)
    @Tag("regression")
    @DisplayName("TC_J05 [BVA Min-1=5]: Đăng ký thất bại khi mật khẩu 5 ký tự (< 6)")
    void testRegisterPasswordBelowMinBoundary() throws Exception {
        HttpTestClient client = new HttpTestClient();
        HttpResponse<String> res = client.postForm("/register", Map.of(
                "name", "Short Pass User",
                "email", "short." + System.currentTimeMillis() + "@email.com",
                "phone", "0905111223",
                "password", "12345",
                "confirm_password", "12345"
        ));

        assertEquals(400, res.statusCode());
        assertTrue(res.body().contains("ít nhất 6 ký tự"));
    }

    @Test
    @Order(6)
    @Tag("regression")
    @DisplayName("TC_J06 [EP Negative]: Đăng ký thất bại khi confirm_password không khớp")
    void testRegisterMismatchedConfirmPassword() throws Exception {
        HttpTestClient client = new HttpTestClient();
        HttpResponse<String> res = client.postForm("/register", Map.of(
                "name", "Mismatch User",
                "email", "mismatch." + System.currentTimeMillis() + "@email.com",
                "password", "abcdef12",
                "confirm_password", "abcdef99"
        ));

        assertEquals(400, res.statusCode());
        assertTrue(res.body().contains("Mật khẩu xác nhận không khớp"));
    }

    @Test
    @Order(7)
    @Tag("regression")
    @DisplayName("TC_J07 [EP Unique]: Đăng ký thất bại khi trùng email đã tồn tại (HTTP 409)")
    void testRegisterDuplicateEmail() throws Exception {
        HttpTestClient client = new HttpTestClient();
        HttpResponse<String> res = client.postForm("/register", Map.of(
                "name", "Duplicate User",
                "email", TestConfig.CUSTOMER_EMAIL,
                "password", "123456",
                "confirm_password", "123456"
        ));

        assertEquals(409, res.statusCode());
        assertTrue(res.body().contains("Email này đã được sử dụng"));
    }
}
