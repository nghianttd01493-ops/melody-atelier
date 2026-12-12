package com.melody.config;

import java.io.File;
import java.net.HttpURLConnection;
import java.net.URI;
import java.util.concurrent.TimeUnit;

/**
 * Ensures the Node.js Express server (src/app.js) and clean SQLite database are running
 * before JUnit 5 or TestNG Selenium suites execute. If http://localhost:3000 is already
 * reachable (e.g., started by GitHub Actions or developer terminal), reuses it cleanly.
 */
public final class ServerLifecycleManager {
    private static Process serverProcess;
    private static boolean initialized = false;

    private ServerLifecycleManager() {}

    public static synchronized void ensureServerRunning() {
        if (initialized && isServerReachable()) {
            return;
        }

        File projectRoot = new File(System.getProperty("user.dir"));
        boolean isWindows = System.getProperty("os.name", "").toLowerCase().contains("win");
        String nodeCmd = isWindows ? "node.exe" : "node";

        if (!isServerReachable()) {
            resetDatabase(projectRoot, nodeCmd);
            try {
                ProcessBuilder pb = new ProcessBuilder(nodeCmd, "src/app.js");
                pb.directory(projectRoot);
                pb.redirectErrorStream(true);
                pb.redirectOutput(ProcessBuilder.Redirect.INHERIT);
                serverProcess = pb.start();

                Runtime.getRuntime().addShutdownHook(new Thread(() -> {
                    if (serverProcess != null && serverProcess.isAlive()) {
                        serverProcess.destroy();
                    }
                }));

                waitForServerReady(20_000);
            } catch (Exception e) {
                throw new IllegalStateException("Failed to start Node.js server (src/app.js): " + e.getMessage(), e);
            }
        }
        initialized = true;
    }

    public static synchronized void resetDatabase() {
        File projectRoot = new File(System.getProperty("user.dir"));
        boolean isWindows = System.getProperty("os.name", "").toLowerCase().contains("win");
        resetDatabase(projectRoot, isWindows ? "node.exe" : "node");
    }

    private static void resetDatabase(File projectRoot, String nodeCmd) {
        try {
            ProcessBuilder seedPb = new ProcessBuilder(nodeCmd, "database/seeds/seed.js", "--reset");
            seedPb.directory(projectRoot);
            seedPb.redirectErrorStream(true);
            Process p = seedPb.start();
            p.waitFor(15, TimeUnit.SECONDS);
        } catch (Exception ignored) {
            // Non-fatal if externally managed
        }
    }

    public static boolean isServerReachable() {
        try {
            HttpURLConnection conn = (HttpURLConnection) URI.create(TestConfig.BASE_URL + "/login").toURL().openConnection();
            conn.setConnectTimeout(1500);
            conn.setReadTimeout(1500);
            conn.setInstanceFollowRedirects(false);
            int code = conn.getResponseCode();
            conn.disconnect();
            return code >= 200 && code < 500;
        } catch (Exception e) {
            return false;
        }
    }

    private static void waitForServerReady(long timeoutMs) throws InterruptedException {
        long deadline = System.currentTimeMillis() + timeoutMs;
        while (System.currentTimeMillis() < deadline) {
            if (isServerReachable()) {
                return;
            }
            Thread.sleep(350);
        }
        throw new IllegalStateException("Timed out waiting for Melody Atelier server at " + TestConfig.BASE_URL);
    }
}
