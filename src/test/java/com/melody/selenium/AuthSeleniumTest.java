package com.melody.selenium;

import com.melody.config.TestConfig;
import com.melody.pages.LoginPage;
import com.melody.pages.RegisterPage;
import org.openqa.selenium.By;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.testng.Assert;
import org.testng.annotations.Test;

import java.time.Duration;

/**
 * Y4 — Selenium WebDriver Automated UI Tests for Registration & Login (TC_S01 -> TC_S04).
 */
public class AuthSeleniumTest extends BaseSeleniumTest {

    @Test(groups = {"smoke", "regression", "auth"}, description = "TC_S01: Đăng ký thành viên mới hợp lệ trên giao diện /register")
    public void testRegisterNewCustomerSuccess() {
        String fullName = "Lê Hoàng Selenium";
        String email = "selenium.reg." + System.currentTimeMillis() + "@email.com";

        RegisterPage registerPage = new RegisterPage(driver).open();
        registerPage.submitRegistration(fullName, email, "0905123789", "User@123", "User@123");

        new WebDriverWait(driver, Duration.ofSeconds(TestConfig.EXPLICIT_WAIT_SECONDS))
                .until(ExpectedConditions.urlToBe(TestConfig.BASE_URL + "/"));

        // Verify authenticated profile displays newly registered account
        driver.get(TestConfig.BASE_URL + "/profile");
        String bodyText = driver.findElement(By.tagName("body")).getText();
        Assert.assertTrue(bodyText.contains(fullName), "Profile page must display newly registered full name");
        Assert.assertTrue(bodyText.contains(email), "Profile page must display newly registered email");
    }

    @Test(groups = {"regression", "auth"}, description = "TC_S02: Đăng ký sai mật khẩu xác nhận hiển thị cảnh báo lỗi")
    public void testRegisterMismatchedPasswordShowsError() {
        RegisterPage registerPage = new RegisterPage(driver).open();
        registerPage.submitRegistration(
                "Nguyễn Sai Mật Khẩu",
                "mismatch.ui." + System.currentTimeMillis() + "@email.com",
                "0905000111",
                "Pass@123",
                "Pass@999"
        );

        String err = registerPage.getErrorMessage();
        Assert.assertTrue(err.contains("Mật khẩu xác nhận không khớp"), "Expected mismatch error banner, got: " + err);
    }

    @Test(groups = {"regression", "auth"}, description = "TC_S03: Đăng nhập sai mật khẩu hiển thị banner lỗi trên /login")
    public void testLoginWrongPasswordShowsError() {
        LoginPage loginPage = new LoginPage(driver).open();
        loginPage.login(TestConfig.ADMIN_EMAIL, "WrongPassword999");

        String err = loginPage.getErrorMessage();
        Assert.assertTrue(err.contains("Email hoặc mật khẩu không chính xác"), "Expected invalid credentials banner, got: " + err);
    }

    @Test(groups = {"smoke", "regression", "auth"}, description = "TC_S04: Đăng nhập Admin hợp lệ chuyển hướng vào Command Center /admin")
    public void testAdminLoginRedirectsToDashboard() {
        loginAsAdminUI();
        Assert.assertTrue(driver.getCurrentUrl().contains("/admin"));
        String heading = driver.findElement(By.tagName("h1")).getText();
        Assert.assertTrue(heading.contains("Tổng quan vận hành"), "Admin dashboard h1 must render");
    }
}
