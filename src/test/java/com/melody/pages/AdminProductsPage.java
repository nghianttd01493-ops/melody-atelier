package com.melody.pages;

import com.melody.config.TestConfig;
import org.openqa.selenium.By;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;

import java.util.List;

/**
 * Page Object for Admin Product Management (/admin/products, /add, /edit/:id) — Full UI CRUD.
 */
public class AdminProductsPage extends BasePage {
    private static final By ADD_PRODUCT_LINK = By.cssSelector("a[href='/admin/products/add']");
    private static final By SEARCH_INPUT = By.cssSelector("form[action='/admin/products'] input[name='q']");
    private static final By FILTER_BTN = By.cssSelector("form[action='/admin/products'] button[type='submit']");

    // Product Form locators
    private static final By NAME_INPUT = By.cssSelector("input[name='name']");
    private static final By SKU_INPUT = By.cssSelector("input[name='sku']");
    private static final By PRICE_INPUT = By.cssSelector("input[name='price']");
    private static final By DESC_TEXTAREA = By.cssSelector("textarea[name='description']");
    private static final By CATEGORY_SELECT = By.cssSelector("select[name='category_id']");
    private static final By BRAND_SELECT = By.cssSelector("select[name='brand_id']");
    private static final By STOCK_INPUT = By.cssSelector("input[name='stock']");
    private static final By SAVE_PRODUCT_BTN = By.cssSelector("form[action*='/admin/products/'] button[type='submit']");

    public AdminProductsPage(WebDriver driver) {
        super(driver);
    }

    public AdminProductsPage openList() {
        driver.get(TestConfig.BASE_URL + "/admin/products");
        waitVisible(ADD_PRODUCT_LINK);
        return this;
    }

    public void createProduct(String name, String sku, String price, String categoryId, String brandId, String stock, String description) {
        openList();
        click(ADD_PRODUCT_LINK);
        waitVisible(NAME_INPUT);

        type(NAME_INPUT, name);
        type(SKU_INPUT, sku);
        type(PRICE_INPUT, price);
        type(DESC_TEXTAREA, description);
        selectByValue(CATEGORY_SELECT, categoryId);
        selectByValue(BRAND_SELECT, brandId);
        type(STOCK_INPUT, stock);

        click(SAVE_PRODUCT_BTN);
        waitVisible(ADD_PRODUCT_LINK);
    }

    public void searchByKeyword(String keyword) {
        openList();
        type(SEARCH_INPUT, keyword);
        click(FILTER_BTN);
        waitVisible(ADD_PRODUCT_LINK);
    }

    public boolean isSkuDisplayed(String sku) {
        List<WebElement> rows = driver.findElements(rowBySkuLocator(sku.toUpperCase()));
        return !rows.isEmpty() && rows.get(0).isDisplayed();
    }

    public String getFormattedPriceBySku(String sku) {
        WebElement row = waitVisible(rowBySkuLocator(sku.toUpperCase()));
        return row.findElements(By.tagName("td")).get(4).getText().trim();
    }

    public void editProductPriceAndStock(String sku, String newName, String newPrice, String newStock) {
        WebElement row = waitVisible(rowBySkuLocator(sku.toUpperCase()));
        WebElement editLink = row.findElement(By.cssSelector("a[href*='/admin/products/edit/']"));
        ((JavascriptExecutor) driver).executeScript("arguments[0].click();", editLink);

        waitVisible(NAME_INPUT);
        type(NAME_INPUT, newName);
        type(PRICE_INPUT, newPrice);
        type(STOCK_INPUT, newStock);
        click(SAVE_PRODUCT_BTN);
        waitVisible(ADD_PRODUCT_LINK);
    }

    public void deleteProductBySku(String sku) {
        By locator = rowBySkuLocator(sku.toUpperCase());
        WebElement row = waitVisible(locator);
        WebElement deleteBtn = row.findElement(By.cssSelector("button.delete-btn"));
        ((JavascriptExecutor) driver).executeScript("arguments[0].click();", deleteBtn);

        acceptConfirmAlert();
        wait.until(ExpectedConditions.invisibilityOfElementLocated(locator));
    }

    private By rowBySkuLocator(String skuUpper) {
        return By.xpath("//table[contains(@class,'data-table')]//tbody//tr[.//td[normalize-space()='" + skuUpper + "']]");
    }
}
