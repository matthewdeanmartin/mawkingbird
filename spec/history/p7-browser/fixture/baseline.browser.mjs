import { execFileSync } from "node:child_process";
import { test, expect } from "../../../ui/scripts/journey-fixture.mjs";

// Run against the same local production app and account as the journey suite.
test("sample the running Home client in Chromium", async ({
  browser,
  page,
  garden,
}) => {
  const session = await browser.newBrowserCDPSession();
  const start = performance.now();
  await page.goto("/home");
  await expect(
    page
      .locator("app-status-card")
      .filter({ hasText: "Morning field notes" })
      .first(),
  ).toBeVisible();
  const firstCardMs = Math.round(performance.now() - start);
  await new Promise((resolve) => setTimeout(resolve, 5000));
  const { processInfo } = await session.send("SystemInfo.getProcessInfo");
  const ids = processInfo.map((p) => p.id);
  expect(ids.every((id) => Number.isSafeInteger(id) && id > 0)).toBe(true);
  const bytes = execFileSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-Command",
      `(Get-Process -Id ${ids.join(",")} | Measure-Object WorkingSet64 -Sum).Sum`,
    ],
    { windowsHide: true },
  );
  const workingSetMiB = Math.round(Number(bytes.toString()) / 1048576);
  expect(workingSetMiB).toBeGreaterThan(0);
  // Signed-in Mastodon Home acknowledges the last read post in the mock.
  await expect
    .poll(() => garden.writes)
    .toEqual([
      expect.objectContaining({
        host: "social.example",
        path: "/api/v1/markers",
        body: { home: { last_read_id: "99" } },
      }),
    ]);
  console.log(
    JSON.stringify({ firstCardMs, workingSetMiB, processes: ids.length }),
  );
});
