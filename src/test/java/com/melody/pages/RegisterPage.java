package com.melody.pages;

import com.melody.config.TestConfig;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;

/**
 * Page Object for Customer Registration (/register).
 */
public class RegisterPage extends BasePage {
    private static final By NAME_INPUT = By.cssSelector("form[action='/register'] input[name='name']");
    private static final By EMAIL_INPUT = By.cssSelector("form[action='/register'] input[name='email']");
    private static final By PHONE_INPUT = By.cssSelector("form[action='/register'] input[name='phone']");
    private static final By PASSWORD_INPUT = By.cssSelector("form[action='/register'] input[name='password']");
    private static final By CONFIRM_PASSWORD_INPUT = By.cssSelector("form[action='/register'] input[name='confirm_password']");
    private static final By TERMS_CHECKBOX = By.cssSelector("form[action='/register'] input[type='checkbox']");
    private static final By SUBMIT_BUTTON = By.cssSelector("form[action='/register'] button[type='submit']");
    private static final By ERROR_BANNER = By.xpath("//form[@action='/register']/preceding-sibling::div[contains(@class,'text-rose-300')]");

    public RegisterPage(WebDriver driver) {
        super(driver);
    }

    public RegisterPage open() {
        driver.get(TestConfig.BASE_URL + "/register");
        waitVisible(NAME_INPUT);
        return this;
    }

    public void submitRegistration(String fullName, String email, String phone, String password, String confirmPassword) {
        type(NAME_INPUT, fullName);
        type(EMAIL_INPUT, email);
        type(PHONE_INPUT, phone);
        type(PASSWORD_INPUT, password);
        type(CONFIRM_PASSWORD_INPUT, confirmPassword);

        WebElement terms = waitVisible(TERMS_CHECKBOX);
        if (!terms.isSelected()) {
            click(TERMS_CHECKBOX);
        }
        click(SUBMIT_BUTTON);
    }

    public String getErrorMessage() {
        return waitVisible(ERROR_BANNER).getText().trim();
    }
}
