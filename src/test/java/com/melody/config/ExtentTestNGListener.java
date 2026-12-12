package com.melody.config;

import com.aventstack.extentreports.ExtentTest;
import com.aventstack.extentreports.MediaEntityBuilder;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;
import org.testng.ITestContext;
import org.testng.ITestListener;
import org.testng.ITestResult;

import java.lang.reflect.Field;

public class ExtentTestNGListener implements ITestListener {
    private static final ThreadLocal<ExtentTest> CURRENT_TEST = new ThreadLocal<>();

    @Override
    public void onTestStart(ITestResult result) {
        String testName = result.getMethod().getMethodName();
        String desc = result.getMethod().getDescription();
        ExtentTest test = ExtentReportManager.getInstance().createTest(
                desc != null && !desc.isBlank() ? testName + " — " + desc : testName
        );
        for (String group : result.getMethod().getGroups()) {
            test.assignCategory(group);
        }
        test.assignCategory(result.getTestClass().getRealClass().getSimpleName());
        CURRENT_TEST.set(test);
    }

    @Override
    public void onTestSuccess(ITestResult result) {
        ExtentTest test = CURRENT_TEST.get();
        if (test != null) {
            test.pass("Test passed successfully.");
        }
    }

    @Override
    public void onTestFailure(ITestResult result) {
        ExtentTest test = CURRENT_TEST.get();
        if (test == null) return;

        WebDriver driver = extractDriver(result.getInstance());
        if (driver instanceof TakesScreenshot ts) {
            try {
                String base64 = ts.getScreenshotAs(OutputType.BASE64);
                test.fail(result.getThrowable(),
                        MediaEntityBuilder.createScreenCaptureFromBase64String(base64, "Failure Screenshot").build());
                return;
            } catch (Exception ignored) {
                // Fallback to text Throwable log below
            }
        }
        test.fail(result.getThrowable());
    }

    @Override
    public void onTestSkipped(ITestResult result) {
        ExtentTest test = CURRENT_TEST.get();
        if (test != null) {
            test.skip("Test skipped: " + (result.getThrowable() != null ? result.getThrowable().getMessage() : ""));
        }
    }

    @Override
    public void onFinish(ITestContext context) {
        ExtentReportManager.flush();
    }

    private WebDriver extractDriver(Object testInstance) {
        if (testInstance == null) return null;
        Class<?> cls = testInstance.getClass();
        while (cls != null) {
            try {
                Field f = cls.getDeclaredField("driver");
                f.setAccessible(true);
                Object val = f.get(testInstance);
                if (val instanceof WebDriver wd) return wd;
            } catch (NoSuchFieldException ignored) {
                cls = cls.getSuperclass();
            } catch (Exception e) {
                return null;
            }
        }
        return null;
    }
}
