package com.melody.junit;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.melody.config.ServerLifecycleManager;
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
 * Y3 — JUnit 5 Integration Tests for shopController.js, apiController.js & accountController.js (TC_J08 -> TC_J14).
 */
@DisplayName("Y3 — JUnit 5: Shop, Cart, Voucher & VietQR Checkout Controller Tests")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class ShopAndApiControllerJUnitTest {

    @BeforeAll
    static void setUpServer() {
        ServerLifecycleManager.ensureServerRunning();
    }

    private HttpTestClient createFreshCustomerSession() throws Exception {
        HttpTestClient client = new HttpTestClient();
        String email = "buyer." + System.nanoTime() + "@email.com";
        HttpResponse<String> reg = client.postForm("/register", Map.of(
                "name", "Khách Kiểm Thử JUnit",
                "email", email,
                "phone", "0912888999",
                "password", "123456",
                "confirm_password", "123456"
        ));
        assertEquals(302, reg.statusCode());
        return client;
    }

    @Test
    @Order(1)
    @Tag("smoke")
    @Tag("regression")
    @DisplayName("TC_J08 [EP]: Live Search với từ khóa 'Gibson' trả về đúng SKU GBS-LP50S")
    void testLiveSearchValidKeyword() throws Exception {
        HttpTestClient guest = new HttpTestClient();
        HttpResponse<String> res = guest.getJson("/api/products/search?q=Gibson&limit=6");

        assertEquals(200, res.statusCode());
        JsonObject body = HttpTestClient.parseJson(res);
        assertTrue(body.get("ok").getAsBoolean());
        assertTrue(body.get("total").getAsInt() >= 1);

        JsonArray items = body.getAsJsonArray("items");
        boolean foundLesPaul = false;
        for (int i = 0; i < items.size(); i++) {
            if ("GBS-LP50S".equals(items.get(i).getAsJsonObject().get("sku").getAsString())) {
                foundLesPaul = true;
                break;
            }
        }
        assertTrue(foundLesPaul, "Live search must contain Gibson Les Paul Standard 50s (GBS-LP50S)");
    }

    @Test
    @Order(2)
    @Tag("regression")
    @DisplayName("TC_J09 [BVA Empty]: Live Search với từ khóa rỗng trả về danh sách trống an toàn")
    void testLiveSearchEmptyKeyword() throws Exception {
        HttpTestClient guest = new HttpTestClient();
        HttpResponse<String> res = guest.getJson("/api/products/search?q=");

        assertEquals(200, res.statusCode());
        JsonObject body = HttpTestClient.parseJson(res);
        assertTrue(body.get("ok").getAsBoolean());
        assertEquals(0, body.get("total").getAsInt());
        assertEquals(0, body.getAsJsonArray("items").size());
    }

    @Test
    @Order(3)
    @Tag("regression")
    @DisplayName("TC_J10 [DT]: Bộ lọc kết hợp Thương hiệu + Giá tối thiểu hiển thị Active Filter Chips")
    void testMultiCriteriaFilterAndChips() throws Exception {
        HttpTestClient guest = new HttpTestClient();
        HttpResponse<String> res = guest.get("/products?brand=2&min_price=10000000&sort=price_desc");

        assertEquals(200, res.statusCode());
        assertTrue(res.body().contains("Fender Player Stratocaster"));
        assertTrue(res.body().contains("data-active-filter-chips"));
    }

    @Test
    @Order(4)
    @Tag("smoke")
    @Tag("regression")
    @DisplayName("TC_J11 [DT Cross-sell]: Thêm Piano vào giỏ ưu tiên gợi ý Pedal Roland DP-10 (ACC-PDL-RLD)")
    void testCartCrossSellForPiano() throws Exception {
        HttpTestClient customer = createFreshCustomerSession();
        HttpResponse<String> res = customer.postJson("/api/cart/items", Map.of(
                "productId", 3,
                "quantity", 1
        ));

        assertEquals(200, res.statusCode());
        JsonObject body = HttpTestClient.parseJson(res);
        assertTrue(body.get("ok").getAsBoolean());
        JsonArray suggestions = body.getAsJsonArray("suggestions");
        assertTrue(suggestions.size() > 0);
        assertEquals("ACC-PDL-RLD", suggestions.get(0).getAsJsonObject().get("sku").getAsString());
    }

    @Test
    @Order(5)
    @Tag("regression")
    @DisplayName("TC_J12 [BVA Voucher]: Mã MELODY10 từ chối đơn < 5tr (HTTP 400) và giảm 10% khi >= 5tr")
    void testVoucherMinOrderBoundary() throws Exception {
        HttpTestClient customer = createFreshCustomerSession();

        // 1x Yamaha F310 = 3,590,000đ (< 5,000,000đ min_order_value)
        customer.postJson("/api/cart/items", Map.of("productId", 1, "quantity", 1));
        HttpResponse<String> belowMin = customer.postJson("/api/cart/voucher", Map.of("code", "MELODY10"));
        assertEquals(400, belowMin.statusCode());

        // Update to 2x Yamaha F310 = 7,180,000đ (>= 5,000,000đ)
        customer.patchJson("/api/cart/items/1", Map.of("quantity", 2));
        HttpResponse<String> aboveMin = customer.postJson("/api/cart/voucher", Map.of("code", "MELODY10"));
        assertEquals(200, aboveMin.statusCode());

        JsonObject json = HttpTestClient.parseJson(aboveMin);
        assertEquals(718000, json.get("discount").getAsInt());
    }

    @Test
    @Order(6)
    @Tag("smoke")
    @Tag("regression")
    @DisplayName("TC_J13 [ST VietQR]: Đặt đơn bank_qr trừ kho và xác nhận thanh toán chuyển sang paid/confirmed")
    void testVietQrCheckoutAndConfirmPayment() throws Exception {
        HttpTestClient customerA = createFreshCustomerSession();
        customerA.postJson("/api/cart/items", Map.of("productId", 8, "quantity", 1)); // Casio CT-S300 (stock=30)

        HttpResponse<String> checkoutQr = customerA.postForm("/checkout", Map.of(
                "recipient_name", "Nguyễn Kiểm Thử QR",
                "recipient_phone", "0905888777",
                "shipping_address", "12 Nguyễn Văn Linh, Đà Nẵng",
                "payment_method", "bank_qr",
                "note", "JUnit VietQR test"
        ));
        assertEquals(302, checkoutQr.statusCode());
        String locQr = checkoutQr.headers().firstValue("location").orElse("");
        assertTrue(locQr.startsWith("/order-success?order="));
        String qrOrderId = locQr.split("order=")[1];

        HttpResponse<String> confirmRes = customerA.postJson("/orders/" + qrOrderId + "/confirm-payment", Map.of());
        assertEquals(200, confirmRes.statusCode());
        JsonObject confirmJson = HttpTestClient.parseJson(confirmRes);
        assertEquals("paid", confirmJson.get("payment_status").getAsString());
        assertEquals("confirmed", confirmJson.get("status").getAsString());
    }

    @Test
    @Order(7)
    @Tag("smoke")
    @Tag("regression")
    @DisplayName("TC_J14 [ST Cancel]: Khách hủy đơn COD ở trạng thái pending hoàn lại đúng số lượng tồn kho")
    void testCancelPendingOrderRestoresInventory() throws Exception {
        HttpTestClient customerB = createFreshCustomerSession();
        HttpResponse<String> beforeAdd = customerB.postJson("/api/cart/items", Map.of("productId", 4, "quantity", 2));
        int stockBeforeCheckout = HttpTestClient.parseJson(beforeAdd)
                .getAsJsonArray("items").get(0).getAsJsonObject().get("stock").getAsInt();

        HttpResponse<String> checkoutCod = customerB.postForm("/checkout", Map.of(
                "recipient_name", "Nguyễn Kiểm Thử Hủy",
                "recipient_phone", "0905666555",
                "shipping_address", "88 Lê Duẩn, Đà Nẵng",
                "payment_method", "cod"
        ));
        assertEquals(302, checkoutCod.statusCode());
        String codOrderId = checkoutCod.headers().firstValue("location").orElse("").split("order=")[1];

        // Verify stock decreased by 2
        HttpResponse<String> checkDecreased = customerB.getJson("/api/products/search?q=YMH-PSRE373");
        int stockAfterCheckout = HttpTestClient.parseJson(checkDecreased)
                .getAsJsonArray("items").get(0).getAsJsonObject().get("stock").getAsInt();
        assertEquals(stockBeforeCheckout - 2, stockAfterCheckout);

        // Cancel pending order -> stock must restore by +2
        HttpResponse<String> cancelRes = customerB.postForm("/orders/" + codOrderId + "/cancel", Map.of());
        assertEquals(302, cancelRes.statusCode());

        HttpResponse<String> checkRestored = customerB.getJson("/api/products/search?q=YMH-PSRE373");
        int stockAfterCancel = HttpTestClient.parseJson(checkRestored)
                .getAsJsonArray("items").get(0).getAsJsonObject().get("stock").getAsInt();
        assertEquals(stockBeforeCheckout, stockAfterCancel, "Cancelling pending order must restore inventory");
    }
}
