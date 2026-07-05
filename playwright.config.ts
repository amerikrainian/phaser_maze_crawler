import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: 'e2e',
    timeout: 60_000,
    fullyParallel: true,
    use: {
        baseURL: 'http://localhost:8080',
    },
    webServer: {
        command: 'npm run dev',
        url: 'http://localhost:8080',
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
    },
    projects: [
        {
            name: 'desktop',
            use: {
                ...devices['Desktop Chrome'],
                viewport: { width: 1280, height: 800 },
            },
        },
        {
            name: 'mobile',
            // Chromium-based touch device; the game should show touch controls.
            use: { ...devices['Pixel 5'] },
        },
    ],
});
