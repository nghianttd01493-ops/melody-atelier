package com.melody.config;

import com.aventstack.extentreports.ExtentReports;
import com.aventstack.extentreports.reporter.ExtentSparkReporter;
import com.aventstack.extentreports.reporter.configuration.Theme;

import java.io.File;

public final class ExtentReportManager {
    private static ExtentReports extent;
    public static final String REPORT_PATH = "target/extent-reports/Melody_Automation_Report.html";

    private ExtentReportManager() {}

    public static synchronized ExtentReports getInstance() {
        if (extent == null) {
            File outFile = new File(REPORT_PATH);
            File parent = outFile.getParentFile();
            if (parent != null && !parent.exists()) {
                parent.mkdirs();
            }

            ExtentSparkReporter spark = new ExtentSparkReporter(outFile);
            spark.config().setTheme(Theme.DARK);
            spark.config().setDocumentTitle("MELODY • ATELIER — Automation Test Report");
            spark.config().setReportName("FPT Polytechnic — Kiểm thử nâng cao cùng AI (JUnit 5 + TestNG + Selenium)");
            spark.config().setEncoding("UTF-8");
            spark.config().setTimeStampFormat("dd/MM/yyyy HH:mm:ss");

            extent = new ExtentReports();
            extent.attachReporter(spark);
            extent.setSystemInfo("Project", "MELODY • ATELIER Luxury Musical Instrument Showroom");
            extent.setSystemInfo("Base URL", TestConfig.BASE_URL);
            extent.setSystemInfo("Headless Mode", String.valueOf(TestConfig.HEADLESS));
            extent.setSystemInfo("Java Version", System.getProperty("java.version"));
            extent.setSystemInfo("OS", System.getProperty("os.name"));
        }
        return extent;
    }

    public static synchronized void flush() {
        if (extent != null) {
            extent.flush();
        }
    }
}
