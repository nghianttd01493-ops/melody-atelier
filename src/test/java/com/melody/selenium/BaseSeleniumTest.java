package com.melody.selenium;

import com.melody.config.ServerLifecycleManager;
import com.melody.config.TestConfig;
import com.melody.pages.LoginPage;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.testng.annotations.AfterMethod;
import org.testng.annotations.BeforeMethod;
import org.testng.annotations.BeforeSuite;

import java.time.Duration;

/**
 * Base TestNG Selenium class configuring Chrome WebDriver (Selenium 4 Manager)
 * and automatic Node.js server startup.
 */
public abstract class BaseSeleniumTest {
    protected WebDriver driver;

    @BeforeSuite(alwaysRun = true)
    public void ensureBackendReady() {
        ServerLifecycleManager.ensureServerRunning();
    }

    @BeforeMethod(alwaysRun = true)
    public void setUpDriver() {
        ChromeOptions options = new ChromeOptions();
        options.addArguments("--window-size=1440,920");
        options.addArguments("--disable-notifications");
        options.addArguments("--remote-allow-origins=*");

        if (TestConfig.HEADLESS) {
            options.addArguments("--headless=new");
            options.addArguments("--no-sandbox");
            options.addArguments("--disable-dev-shm-usage");
            options.addArguments("--disable-gpu");
        }
        if (TestConfig.OFFLINE_CDN) {
            options.addArguments("--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1");
        }

        driver = new ChromeDriver(options);
        driver.manage().timeouts().pageLoadTimeout(Duration.ofSeconds(25));
    }

    @AfterMethod(alwaysRun = true)
    public void tearDownDriver() {
        if (driver != null) {
            driver.quit();
        }
    }

    protected void loginAsAdminUI() {
        LoginPage loginPage = new LoginPage(driver).open();
        loginPage.login(TestConfig.ADMIN_EMAIL, TestConfig.ADMIN_PASSWORD);
        new WebDriverWait(driver, Duration.ofSeconds(TestConfig.EXPLICIT_WAIT_SECONDS))
                .until(ExpectedConditions.urlContains("/admin"));
    }
}
