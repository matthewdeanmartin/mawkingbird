import journeys from "../../../ui/scripts/journeys-playwright.config.mjs";
import { artifactDir } from "../../../ui/scripts/artifacts.mjs";

export default {
  ...journeys,
  testDir: import.meta.dirname,
  testMatch: "baseline.browser.mjs",
  outputDir: artifactDir("p7", "baseline"),
};
