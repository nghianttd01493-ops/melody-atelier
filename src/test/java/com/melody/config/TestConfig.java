package com.melody.config;

public final class TestConfig {
    private TestConfig() {}

    public static final String BASE_URL = System.getProperty("baseUrl", "http://localhost:3000").replaceAll("/+$", "");
    public static final boolean HEADLESS = Boolean.parseBoolean(System.getProperty("headless", "true"));
    public static final boolean OFFLINE_CDN = Boolean.parseBoolean(System.getProperty("offlineCdn", "false"));
    public static final int EXPLICIT_WAIT_SECONDS = 12;

    // Seeded accounts in database/seeds/seed.js
    public static final String ADMIN_EMAIL = "admin@gmail.com";
    public static final String ADMIN_PASSWORD = "admin123";

    public static final String CUSTOMER_EMAIL = "nguyenvan.an@email.com";
    public static final String CUSTOMER_PASSWORD = "123456";
}
