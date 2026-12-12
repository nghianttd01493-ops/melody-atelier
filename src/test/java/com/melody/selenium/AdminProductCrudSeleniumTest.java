package com.melody.selenium;

import com.melody.pages.AdminProductsPage;
import org.testng.Assert;
import org.testng.annotations.BeforeClass;
import org.testng.annotations.Test;

/**
 * Y4 — Selenium WebDriver Automated UI CRUD Tests on /admin/products (TC_S09 -> TC_S10).
 * Tests Create + Search/Read (TC_S09) and Update + Delete (TC_S10) for musical instruments.
 */
public class AdminProductCrudSeleniumTest extends BaseSeleniumTest {
    private String sku;
    private String initialName;
    private String updatedName;

    @BeforeClass(alwaysRun = true)
    public void initProductData() {
        String suffix = String.valueOf(System.currentTimeMillis() % 100000);
        this.sku = "SEL-LP-" + suffix;
        this.initialName = "Gibson Custom Shop " + suffix;
        this.updatedName = "Gibson Murphy Lab " + suffix;
    }

    @Test(groups = {"smoke", "regression", "crud"}, description = "TC_S09 [CREATE + READ]: Thêm mới Sản phẩm tại /admin/products/add và lọc kiểm tra theo mã SKU")
    public void testCreateAndSearchProductUI() {
        loginAsAdminUI();
        AdminProductsPage productsPage = new AdminProductsPage(driver);

        productsPage.createProduct(
                initialName,
                sku,
                "89000000",
                "1", // Guitar
                "3", // Gibson
                "4",
                "Đàn kiểm thử tự động bằng Selenium WebDriver"
        );

        productsPage.searchByKeyword(sku);
        Assert.assertTrue(productsPage.isSkuDisplayed(sku), "Created SKU must appear in filtered product table");
        Assert.assertEquals(productsPage.getFormattedPriceBySku(sku), "89.000.000đ");
    }

    @Test(dependsOnMethods = "testCreateAndSearchProductUI", groups = {"smoke", "regression", "crud"}, description = "TC_S10 [UPDATE + DELETE]: Cập nhật giá bán/tồn kho Sản phẩm và Xóa khỏi danh sách")
    public void testUpdateAndDeleteProductUI() {
        loginAsAdminUI();
        AdminProductsPage productsPage = new AdminProductsPage(driver);

        productsPage.searchByKeyword(sku);
        productsPage.editProductPriceAndStock(sku, updatedName, "92500000", "8");

        productsPage.searchByKeyword(sku);
        Assert.assertEquals(productsPage.getFormattedPriceBySku(sku), "92.500.000đ", "Updated price must persist");

        productsPage.deleteProductBySku(sku);
        Assert.assertFalse(productsPage.isSkuDisplayed(sku), "Deleted product row must disappear from table");
    }
}
