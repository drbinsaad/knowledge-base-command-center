import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/layout",
  testMatch: "**/*.spec.ts",
  outputDir: "output/playwright/test-results",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI
    ? [["line"], ["html", { open: "never", outputFolder: "output/playwright/report" }]]
    : "line",
  use: {
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "off",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", testMatch: /(?:production-view|touch-drag|library-gallery|library-cover-privacy|tab-navigation|css-accessibility|phone-floating-layout|recovery|recovery-real|setup-real|note-opening|new-tab-buttons|index-manager-layout|export-portfolio-layout|whats-new-geometry|library-windows-layout|note-form-footers-layout|t45-organizer-layout|t46-wording-screens|t47-rtl-paths|t48-action-rows|t49-busy-close|t50-no-note-row|t57-iphone-duo)\.spec\.ts/u, use: { browserName: "webkit" } },
  ],
});
