import { expect, test, type Page, type Locator } from "@playwright/test";

async function setup(page: Page) {
  await page.addInitScript(() =>
    sessionStorage.setItem("acx.os.boot-seen", "1"),
  );
  await page.goto("/");
  await page.addStyleTag({
    content:
      ":root{--duration-enter:5000ms;--duration-exit:5000ms;--duration-spatial:5000ms}",
  });
}
async function pose(el: Locator, time: number) {
  return el.evaluate(async (node, time) => {
    const animation = node
      .getAnimations()
      .find((a) =>
        (a.effect as KeyframeEffect)
          .getKeyframes()
          .some((f) => f.opacity !== undefined),
      )!;
    await animation.ready;
    animation.pause();
    animation.currentTime = time;
    return Number(getComputedStyle(node).opacity);
  }, time);
}
test("launcher hands its painted opacity across both interruptions and restores keyboard focus", async ({
  page,
}) => {
  await setup(page);
  const apps = page.getByRole("button", { name: "Apps", exact: true }),
    dialog = page.getByRole("dialog");
  await apps.focus();
  await apps.press("Enter");
  const entering = await pose(dialog, 750);
  await page.keyboard.press("Escape");
  const ghost = page.locator(".app-launcher.exit-surface");
  expect(await pose(ghost, 0)).toBeCloseTo(entering, 2);
  const leaving = await pose(ghost, 750);
  await apps.press("Enter");
  expect(await pose(dialog, 0)).toBeCloseTo(leaving, 2);
  await expect(ghost).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(dialog).toHaveCSS("transform", "none");
  await page.keyboard.press("Escape");
  await expect(apps).toBeFocused();
});
test("a superseded wallpaper decode cannot expose its artwork or overwrite the latest blend", async ({
  page,
}) => {
  await setup(page);
  await page.getByRole("button", { name: "Apps", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "System Settings" })
    .click();
  await page.evaluate(() => {
    const releases = new Map<string, () => void>();
    Object.assign(window, { releases });
    HTMLImageElement.prototype.decode = function () {
      return new Promise((resolve) =>
        releases.set(new URL(this.src).pathname, resolve),
      );
    };
  });
  const select = (name: string) =>
    page.getByText(name, { exact: true }).last().click();
  const release = (name: string) =>
    page.evaluate(
      (name) =>
        (
          window as unknown as { releases: Map<string, () => void> }
        ).releases.get("/wallpapers/" + name + ".webp")!(),
      name,
    );
  const scene = page.locator(".scene"),
    trail = page.locator(".wallpaper-trail");
  await select("Tidal Atlas");
  await select("Lunar Trace");
  await release("tidal-atlas");
  await expect(scene).toHaveCSS("background-image", /copper-ridge/);
  await expect(trail).toBeHidden();
  await release("lunar-trace");
  await expect(scene).toHaveCSS("background-image", /lunar-trace/);
  const alpha = await pose(trail, 1000);
  await select("Tidal Atlas");
  await release("tidal-atlas");
  await expect(scene).toHaveCSS("background-image", /tidal-atlas/);
  expect(await trail.locator("div").count()).toBe(2);
  expect(
    await trail
      .locator("div")
      .last()
      .evaluate((el) => Number(getComputedStyle(el).opacity)),
  ).toBeCloseTo(1 - alpha, 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(trail).toBeHidden();
  await expect(trail.locator("div")).toHaveCount(0);
});
test("replacing and repeating a notice updates one live region without replaying its entrance", async ({
  page,
}) => {
  await setup(page);
  async function notify(message: string) {
    await page.evaluate(async (message) => {
      const modulePath = "/src/notifications/store.ts";
      const { notify } = await import(modulePath);
      notify(message);
    }, message);
  }
  const notice = page.locator("aside.system-notice");
  await notify("First status");
  const opacity = await pose(notice, 800);
  await notify("Second status");
  const status = notice.getByRole("status");
  await expect(status).toHaveText("Second status");
  expect(
    await notice.evaluate((el) => Number(getComputedStyle(el).opacity)),
  ).toBeCloseTo(opacity, 2);
  const prior = await status.locator("span").elementHandle();
  await notify("Second status");
  await expect.poll(() => prior!.evaluate((el) => el.isConnected)).toBe(false);
  const dismiss = notice.getByRole("button");
  await dismiss.focus();
  await dismiss.press("Enter");
  await expect(page.locator(".system-notice.exit-surface")).toHaveAttribute(
    "inert",
    "",
  );
  await notify("Latest status");
  await expect(status).toHaveText("Latest status");
  await expect(page.locator(".system-notice.exit-surface")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(notice).toHaveCSS("opacity", "1");
});
test("an in-flight startup respects device reduction and Escape leaves the desktop ready", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("dialog", { name: "ACX.OS startup" }),
  ).toHaveCount(0);
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    page.getByRole("dialog", { name: "ACX.OS startup" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Meet ACX" }).click();
  await expect(page.locator('[data-window="about"]')).toBeVisible();
});

test.describe("touch navigation", () => {
  test.use({ hasTouch: true });
  for (const width of [820, 390])
    test(
      "tap, dismiss, and switch applications at " + width,
      async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/");
        const trigger = page.getByRole("button", { name: "Apps", exact: true });
        await trigger.tap();
        const dialog = page.getByRole("dialog");
        await dialog.getByRole("button", { name: "Close launcher" }).tap();
        await expect(trigger).toBeFocused();
        await trigger.tap();
        await dialog.getByRole("button", { name: "System Settings" }).tap();
        const settings = page.locator('[data-window="settings"]');
        await expect(settings).toBeVisible();
        await settings.getByText("Glacier Blue", { exact: true }).tap();
        await settings.getByText("Sea Glass", { exact: true }).tap();
        await expect(page.locator("html")).toHaveAttribute(
          "data-accent",
          "jade",
        );
        await page.getByRole("button", { name: "About.exe, closed" }).tap();
        await expect(page.locator('[data-window="about"]')).toBeVisible();
        if (width < 760) await expect(settings).toBeHidden();
      },
    );
});
