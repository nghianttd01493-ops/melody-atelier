package com.melody.selenium;

import com.melody.pages.AdminCategoriesPage;
import org.testng.Assert;
import org.testng.annotations.BeforeClass;
import org.testng.annotations.Test;

/**
 * Y4 — Selenium WebDriver Automated UI CRUD Tests on /admin/categories (TC_S05 -> TC_S08).
 * Maps 1-to-1 to Create, Read, Update, and Delete test cases via Page Object Model.
 */
public class AdminCategoryCrudSeleniumTest extends BaseSeleniumTest {
    private String slug;
    private String initialName;
    private String updatedName;

    @BeforeClass(alwaysRun = true)
    public void initTestData() {
        String suffix = String.valueOf(System.currentTimeMillis() % 100000);
        this.slug = "synth-analog-" + suffix;
        this.initialName = "Synthesizer Analog " + suffix;
        this.updatedName = "Modular Synth Pro " + suffix;
    }

    @Test(groups = {"smoke", "regression", "crud"}, description = "TC_S05 [CREATE]: Thêm mới Danh mục nhạc cụ qua Modal trên /admin/categories")
    public void testCreateCategoryUI() {
        loginAsAdminUI();
        AdminCategoriesPage categoriesPage = new AdminCategoriesPage(driver).open();
        categoriesPage.createCategory(initialName, slug, "fas fa-sliders");
        Assert.assertTrue(categoriesPage.isCategoryDisplayed(slug), "Newly created category slug must render immediately");
    }

    @Test(dependsOnMethods = "testCreateCategoryUI", groups = {"smoke", "regression", "crud"}, description = "TC_S06 [READ]: Tra cứu và xác minh dữ liệu Danh mục vừa tạo được lưu bền vững")
    public void testReadCreatedCategoryUI() {
        loginAsAdminUI();
        AdminCategoriesPage categoriesPage = new AdminCategoriesPage(driver).open();
        Assert.assertTrue(categoriesPage.isCategoryDisplayed(slug), "Category slug must persist across sessions");
        Assert.assertEquals(categoriesPage.getCategoryNameBySlug(slug), initialName);
    }

    @Test(dependsOnMethods = "testReadCreatedCategoryUI", groups = {"smoke", "regression", "crud"}, description = "TC_S07 [UPDATE]: Cập nhật tên Danh mục qua Modal chỉnh sửa trên /admin/categories")
    public void testUpdateCategoryNameUI() {
        loginAsAdminUI();
        AdminCategoriesPage categoriesPage = new AdminCategoriesPage(driver).open();
        categoriesPage.updateCategoryNameBySlug(slug, updatedName);
        Assert.assertEquals(categoriesPage.getCategoryNameBySlug(slug), updatedName, "Updated category name must persist in table");
    }

    @Test(dependsOnMethods = "testUpdateCategoryNameUI", groups = {"smoke", "regression", "crud"}, description = "TC_S08 [DELETE]: Xóa Danh mục và chấp nhận hộp thoại xác nhận Alert trên /admin/categories")
    public void testDeleteCategoryWithConfirmAlertUI() {
        loginAsAdminUI();
        AdminCategoriesPage categoriesPage = new AdminCategoriesPage(driver).open();
        categoriesPage.deleteCategoryBySlug(slug);
        Assert.assertFalse(categoriesPage.isCategoryDisplayed(slug), "Deleted category row must be removed from DOM and DB");
    }
}
