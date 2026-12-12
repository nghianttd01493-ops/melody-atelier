package com.melody.junit;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.melody.config.ServerLifecycleManager;
import com.melody.config.TestConfig;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

import java.net.http.HttpResponse;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Y3 — JUnit 5 Integration Tests for adminController.js & RBAC Middlewares (TC_J15 -> TC_J18).
 */
@DisplayName("Y3 — JUnit 5: AdminController & RBAC Protection Tests")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class AdminControllerJUnitTest {

    @BeforeAll
    static void setUpServer() {
        ServerLifecycleManager.ensureServerRunning();
    }

    private HttpTestClient loginAsAdmin() throws Exception {
        HttpTestClient admin = new HttpTestClient();
        HttpResponse<String> res = admin.postForm("/login", Map.of(
                "email", TestConfig.ADMIN_EMAIL,
                "password", TestConfig.ADMIN_PASSWORD
        ));
        assertEquals(302, res.statusCode());
        return admin;
    }

    @Test
    @Order(1)
    @Tag("smoke")
    @Tag("regression")
    @DisplayName("TC_J15 [DT RBAC]: Chặn Guest và Customer truy cập trái phép khu vực /admin")
    void testAdminRbacProtection() throws Exception {
        // 1. Guest -> redirected to /login?next=%2Fadmin&admin=1
        HttpTestClient guest = new HttpTestClient();
        HttpResponse<String> guestRes = guest.get("/admin");
        assertEquals(302, guestRes.statusCode());
        assertTrue(guestRes.headers().firstValue("location").orElse("").contains("/login"));

        // 2. Customer -> blocked and redirected to /
        HttpTestClient customer = new HttpTestClient();
        customer.postForm("/login", Map.of(
                "email", TestConfig.CUSTOMER_EMAIL,
                "password", TestConfig.CUSTOMER_PASSWORD
        ));
        HttpResponse<String> custRes = customer.get("/admin");
        assertEquals(302, custRes.statusCode());
        assertEquals("/", custRes.headers().firstValue("location").orElse(""));
    }

    @Test
    @Order(2)
    @Tag("smoke")
    @Tag("regression")
    @DisplayName("TC_J16 [CRUD]: Admin tạo mới, cập nhật giá và xóa sản phẩm thành công")
    void testAdminProductCrudLifecycle() throws Exception {
        HttpTestClient admin = loginAsAdmin();
        String sku = "JUNIT-GTR-" + (System.currentTimeMillis() % 100000);

        // 1. Create product
        HttpResponse<String> createRes = admin.postForm("/admin/products/add", Map.of(
                "name", "Martin OM-28 JUnit Edition",
                "sku", sku,
                "price", "68500000",
                "description", "Sản phẩm tạo tự động bởi JUnit 5",
                "category_id", "1",
                "brand_id", "7",
                "model_type", "acoustic",
                "stock", "7",
                "status", "active"
        ));
        assertEquals(302, createRes.statusCode());

        // Locate newly created product ID via search API
        HttpResponse<String> searchRes = admin.getJson("/api/products/search?q=" + sku);
        JsonArray items = HttpTestClient.parseJson(searchRes).getAsJsonArray("items");
        assertEquals(1, items.size());
        int productId = items.get(0).getAsJsonObject().get("id").getAsInt();

        // 2. Update product
        HttpResponse<String> editRes = admin.postForm("/admin/products/edit/" + productId, Map.of(
                "name", "Martin OM-28 Custom Updated",
                "sku", sku,
                "price", "71000000",
                "description", "Đã cập nhật giá bán",
                "category_id", "1",
                "brand_id", "7",
                "model_type", "acoustic",
                "stock", "9",
                "status", "active"
        ));
        assertEquals(302, editRes.statusCode());

        // 3. Delete product
        HttpResponse<String> delRes = admin.deleteJson("/admin/products/" + productId);
        assertEquals(200, delRes.statusCode());
        assertTrue(HttpTestClient.parseJson(delRes).get("ok").getAsBoolean());
    }

    @Test
    @Order(3)
    @Tag("regression")
    @DisplayName("TC_J17 [FK Restrict]: Từ chối xóa sản phẩm đã phát sinh đơn hàng lịch sử (HTTP 400)")
    void testCannotDeleteOrderedProduct() throws Exception {
        HttpTestClient admin = loginAsAdmin();
        // Product id=1 (Yamaha F310) belongs to seeded order #1001
        HttpResponse<String> delRes = admin.deleteJson("/admin/products/1");
        assertEquals(400, delRes.statusCode());
        assertFalse(HttpTestClient.parseJson(delRes).get("ok").getAsBoolean());
    }

    @Test
    @Order(4)
    @Tag("regression")
    @DisplayName("TC_J18 [BVA Inventory]: Cập nhật tồn kho tại biên 0 bật cờ lowStock và > 5 tắt cờ lowStock")
    void testInlineInventoryZeroBoundarySync() throws Exception {
        HttpTestClient admin = loginAsAdmin();
        String sku = "JUNIT-INV-" + (System.currentTimeMillis() % 100000);

        admin.postForm("/admin/products/add", Map.of(
                "name", "Taylor Inventory Boundary Guitar",
                "sku", sku,
                "price", "32000000",
                "description", "Kiểm thử biên tồn kho = 0",
                "category_id", "1",
                "brand_id", "6",
                "model_type", "acoustic",
                "stock", "10",
                "status", "active"
        ));

        HttpResponse<String> searchRes = admin.getJson("/api/products/search?q=" + sku);
        int productId = HttpTestClient.parseJson(searchRes)
                .getAsJsonArray("items").get(0).getAsJsonObject().get("id").getAsInt();

        // Boundary qty = 0 -> lowStock = true
        HttpResponse<String> zeroPatch = admin.patchJson("/admin/inventory/" + productId, Map.of("quantity", 0));
        assertEquals(200, zeroPatch.statusCode());
        JsonObject zeroJson = HttpTestClient.parseJson(zeroPatch);
        assertEquals(0, zeroJson.get("quantity").getAsInt());
        assertTrue(zeroJson.get("lowStock").getAsBoolean());

        // Restore stock = 12 (> 5) -> lowStock = false
        HttpResponse<String> restockPatch = admin.patchJson("/admin/inventory/" + productId, Map.of("quantity", 12));
        assertEquals(200, restockPatch.statusCode());
        JsonObject restockJson = HttpTestClient.parseJson(restockPatch);
        assertEquals(12, restockJson.get("quantity").getAsInt());
        assertFalse(restockJson.get("lowStock").getAsBoolean());

        // Cleanup temporary product
        admin.deleteJson("/admin/products/" + productId);
    }
}
