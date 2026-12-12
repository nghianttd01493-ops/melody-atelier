package com.melody.pages;

import com.melody.config.TestConfig;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

/**
 * Page Object for Authentication Login (/login).
 */
public class LoginPage extends BasePage {
    private static final By EMAIL_INPUT = By.cssSelector("form[action='/login'] input[name='email']");
    private static final By PASSWORD_INPUT = By.cssSelector("form[action='/login'] input[name='password']");
    private static final By SUBMIT_BUTTON = By.cssSelector("form[action='/login'] button[type='submit']");
    private static final By ERROR_BANNER = By.xpath("//form[@action='/login']/preceding-sibling::div[contains(@class,'text-rose-300')]");

    public LoginPage(WebDriver driver) {
        super(driver);
    }

    public LoginPage open() {
        driver.get(TestConfig.BASE_URL + "/login");
        waitVisible(EMAIL_INPUT);
        return this;
    }

    public void login(String email, String password) {
        type(EMAIL_INPUT, email);
        type(PASSWORD_INPUT, password);
        click(SUBMIT_BUTTON);
    }

    public String getErrorMessage() {
        return waitVisible(ERROR_BANNER).getText().trim();
    }
}
