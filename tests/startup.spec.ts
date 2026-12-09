import { expect, test, type Page } from "@playwright/test";

const startup = (page: Page) =>
  page.getByRole("dialog", { name: "ACX.OS startup" });

for (const [device, width, height] of [
  ["desktop", 1440, 900],
  ["tablet", 820, 1180],
  ["mobile", 390, 844],
] as const) {
  test(
    device + " startup covers the viewport while the desktop initializes",
    async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const intro = startup(page);
      await expect(intro).toBeVisible();
      expect(await intro.boundingBox()).toEqual({ x: 0, y: 0, width, height });
      expect(
        await intro.evaluate((el) => {
          const points = [
            [1, 1],
            [innerWidth - 2, 1],
            [1, innerHeight - 2],
            [innerWidth - 2, innerHeight - 2],
            [innerWidth / 2, innerHeight / 2],
          ];
          return points.every(([x, y]) =>
            el.contains(document.elementFromPoint(x, y)),
          );
        }),
      ).toBe(true);
      await expect(
        intro.getByText("Built After Class.", { exact: true }),
      ).toBeVisible();
      await expect(page.locator(".statusbar, .scene, .dock")).toHaveCount(3);
      expect(
        await intro.evaluate((el) => {
          document.querySelector<HTMLElement>(".launch-link")!.focus();
          return el.matches(":modal") && el.contains(document.activeElement);
        }),
      ).toBe(true);
      expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
      await expect(intro).toHaveCount(0);
      await page.getByRole("button", { name: "Meet ACX" }).click();
      await expect(
        page.getByRole("region", { name: "About.exe" }),
      ).toBeVisible();
    },
  );
}

test("one intro per tab, including an opener-created tab with saved preferences", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await startup(page).getByRole("button", { name: "Skip startup" }).click();
  await page.evaluate(() => {
    localStorage.setItem(
      "acx.os.preferences",
      JSON.stringify({
        version: 1,
        values: { wallpaper: "orbit", accent: "jade", motion: "system" },
      }),
    );
  });
  await page.reload();
  await expect(page.getByRole("button", { name: "Meet ACX" })).toBeVisible();
  await expect(startup(page)).toHaveCount(0);
  const popupReady = page.waitForEvent("popup");
  await page.evaluate(() => {
    window.open("/", "_blank");
  });
  const popup = await popupReady;
  await expect(startup(popup)).toBeVisible();
  await expect(popup.locator("html")).toHaveAttribute("data-accent", "jade");
  await expect(popup.locator(".scene")).toHaveCSS(
    "background-image",
    /lunar-trace/,
  );
  await popup.keyboard.press("Escape");
  await expect(startup(popup)).toHaveCount(0);
  await expect(popup.locator(".scene")).toHaveCSS(
    "background-image",
    /lunar-trace/,
  );
  await popup.reload();
  await expect(popup.getByRole("button", { name: "Meet ACX" })).toBeVisible();
  await expect(startup(popup)).toHaveCount(0);
  const independent = await context.newPage();
  await independent.goto("/");
  await expect(startup(independent)).toBeVisible();
});

test("keyboard Skip removes the entire modal and its effects before opening applications", async ({
  page,
}) => {
  await page.goto("/");
  const intro = startup(page);
  const skip = intro.getByRole("button", { name: "Skip startup" });
  await expect(skip).toBeVisible();
  const effects = await intro.evaluateHandle((el) =>
    el.getAnimations({ subtree: true }),
  );
  await skip.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".boot-signature")).toHaveCount(0);
  expect(
    await effects.evaluate((list) =>
      list.every((a) => a.playState === "idle" || a.playState === "finished"),
    ),
  ).toBe(true);
  await expect(
    page.getByRole("button", { name: "Apps", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("dialog").getByRole("button", { name: "System Settings" }),
  ).toBeVisible();
});

test("device reduction interrupts an active intro and keeps the desktop interactive", async ({
  page,
}) => {
  await page.goto("/");
  await expect(startup(page)).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".boot-signature")).toHaveCount(0);
  await page.getByRole("button", { name: "Meet ACX" }).click();
  await expect(page.getByRole("region", { name: "About.exe" })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(startup(page)).toHaveCount(0);
});
