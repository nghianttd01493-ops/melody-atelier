package com.melody.pages;

import com.melody.config.TestConfig;
import org.openqa.selenium.By;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;

import java.util.List;

/**
 * Page Object for Admin Category Management (/admin/categories) — Full UI CRUD.
 */
public class AdminCategoriesPage extends BasePage {
    private static final By ADD_CATEGORY_BTN = By.cssSelector("button[onclick*='openCategoryModal']");
    private static final By MODAL = By.id("cat-modal");
    private static final By NAME_INPUT = By.cssSelector("#cat-form input[name='name']");
    private static final By SLUG_INPUT = By.cssSelector("#cat-form input[name='slug']");
    private static final By ICON_INPUT = By.cssSelector("#cat-form input[name='icon']");
    private static final By SAVE_BTN = By.cssSelector("#cat-form button[type='submit']");

    public AdminCategoriesPage(WebDriver driver) {
        super(driver);
    }

    public AdminCategoriesPage open() {
        driver.get(TestConfig.BASE_URL + "/admin/categories");
        waitVisible(ADD_CATEGORY_BTN);
        return this;
    }

    public void createCategory(String name, String slug, String icon) {
        click(ADD_CATEGORY_BTN);
        waitVisible(MODAL);
        type(NAME_INPUT, name);
        type(SLUG_INPUT, slug);
        type(ICON_INPUT, icon);
        click(SAVE_BTN);
        waitVisible(ADD_CATEGORY_BTN);
    }

    public boolean isCategoryDisplayed(String slug) {
        List<WebElement> codes = driver.findElements(By.xpath(
                "//table[contains(@class,'data-table')]//tbody//tr//code[normalize-space()='" + slug + "']"
        ));
        return !codes.isEmpty() && codes.get(0).isDisplayed();
    }

    public String getCategoryNameBySlug(String slug) {
        WebElement row = waitVisible(rowBySlugLocator(slug));
        return row.findElements(By.tagName("td")).get(2).getText().trim();
    }

    public void updateCategoryNameBySlug(String slug, String updatedName) {
        WebElement row = waitVisible(rowBySlugLocator(slug));
        WebElement editBtn = row.findElement(By.cssSelector("button[data-edit-cat]"));
        ((JavascriptExecutor) driver).executeScript("arguments[0].click();", editBtn);

        waitVisible(MODAL);
        type(NAME_INPUT, updatedName);
        click(SAVE_BTN);
        waitVisible(ADD_CATEGORY_BTN);
    }

    public void deleteCategoryBySlug(String slug) {
        By rowLocator = rowBySlugLocator(slug);
        WebElement row = waitVisible(rowLocator);
        WebElement deleteBtn = row.findElement(By.cssSelector("button.delete-btn"));
        ((JavascriptExecutor) driver).executeScript("arguments[0].click();", deleteBtn);

        acceptConfirmAlert();
        wait.until(ExpectedConditions.invisibilityOfElementLocated(rowLocator));
    }

    private By rowBySlugLocator(String slug) {
        return By.xpath("//table[contains(@class,'data-table')]//tbody//tr[.//code[normalize-space()='" + slug + "']]");
    }
}
