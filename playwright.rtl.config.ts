import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig(base, {
  testMatch: "**/rtl-layout.spec.ts",
  testIgnore: [],
  outputDir: ".expo/test-results-rtl",
  workers: 1,
  projects: [
    { name: "rtl-arabic-context", use: { locale: "ar-SA" } },
    { name: "rtl-hebrew-context", use: { locale: "he-IL" } },
  ],
});
