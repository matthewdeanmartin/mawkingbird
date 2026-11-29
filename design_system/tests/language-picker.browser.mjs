import { createRequire } from "node:module";
const { test, expect } = createRequire(
  new URL("../../ui/package.json", import.meta.url),
)("@playwright/test");

for (const [width, height, direction, theme] of [
  [1280, 800, "ltr", "light"],
  [320, 480, "ltr", "light"],
  [380, 600, "rtl", "dark"],
]) {
  for (const story of ["all-languages", "footer"]) {
    test(`language picker ${story} ${width} ${direction}`, async ({
      page,
    }, info) => {
      await page.setViewportSize({ width, height });
      await page.goto(
        `/iframe.html?id=forms-language-picker--${story}&viewMode=story&globals=direction:${direction};theme:${theme}`,
      );
      const trigger = page.locator(".language-trigger").first();
      if (story === "footer") {
        await expect(trigger).toHaveCSS("font-size", "12px");
        await expect(trigger).toHaveCSS("font-weight", "400");
        await expect(trigger).toHaveCSS(
          "color",
          await page
            .locator("footer")
            .evaluate((el) => getComputedStyle(el).color),
        );
        expect((await trigger.boundingBox()).height).toBeLessThan(25);
        await trigger.hover();
        await expect(trigger).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      }
      await trigger.click();
      const panel = page.locator("[popover]:popover-open");
      await expect(panel).toBeVisible();
      const box = await panel.boundingBox();
      const anchor = await trigger.boundingBox();
      const expectedLeft = Math.max(
        8,
        Math.min(
          direction === "rtl" ? anchor.x + anchor.width - box.width : anchor.x,
          width - box.width - 8,
        ),
      );
      expect(Math.abs(box.x - expectedLeft)).toBeLessThanOrEqual(1);
      expect(box.height).toBeLessThanOrEqual(480);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      const search = panel.getByRole("searchbox");
      await expect(search).toBeFocused();
      await search.fill("Bahasa");
      await expect(
        panel.locator(".language-rows button:visible bdi"),
      ).toHaveText(["Bahasa Indonesia", "Bahasa Melayu"]);
      await search.press("ArrowDown");
      await expect(panel.locator("[data-value=id]")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(trigger).toContainText("Bahasa Melayu");
      await expect(trigger).toBeFocused();
      await trigger.click();
      await expect(search).toHaveValue("");
      await search.fill("zzzzzz");
      await expect(panel.getByRole("status")).toHaveText(
        "No matching languages",
      );
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await trigger.click();
      await page.screenshot({ path: info.outputPath("language-picker.png") });
    });
  }
}
