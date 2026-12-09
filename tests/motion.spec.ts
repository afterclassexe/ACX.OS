import { expect, test, type Page } from "@playwright/test";
async function open(page: Page, name: string) {
  await page.getByRole("button", { name: "Apps", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name, exact: true })
    .click();
}
test("startup skips immediately, returns focus and is seen once per tab", async ({
  page,
}) => {
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Skip startup" });
  await skip.focus();
  await skip.press("Enter");
  await expect(skip).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Apps", exact: true }),
  ).toBeFocused();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Built After Class." }),
  ).toBeVisible();
  await expect(skip).toHaveCount(0);
});
test("device and stored reduced motion bypass startup on first render", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  await expect(page.getByRole("button", { name: "Skip startup" })).toHaveCount(
    0,
  );
  await page.evaluate(() => {
    sessionStorage.clear();
    localStorage.setItem(
      "acx.os.preferences",
      JSON.stringify({ version: 1, values: { motion: "reduce" } }),
    );
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  await expect(page.getByRole("button", { name: "Skip startup" })).toHaveCount(
    0,
  );
});
for (const width of [1280, 390])
  test(
    "launcher cancels departing visual on rapid reopen at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const apps = page.getByRole("button", { name: "Apps", exact: true });
      await apps.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(apps).toBeFocused();
      await apps.press("Enter");
      await expect(dialog).toBeVisible();
      await expect(page.locator(".exit-surface")).toHaveCount(0);
      await page.mouse.click(5, 5);
      await expect(dialog).toHaveCount(0);
    },
  );
test("reduced motion interrupts a wallpaper fade and notification dismissal is immediately semantic", async ({
  page,
}) => {
  await page.goto("/");
  await open(page, "System Settings");
  await page.addStyleTag({
    content: ":root{--duration-spatial:10000ms;--duration-exit:10000ms}",
  });
  await page.getByText("Tidal Atlas", { exact: true }).click();
  await expect
    .poll(() =>
      page
        .locator(".wallpaper-trail")
        .evaluate((el) => el.getAnimations().length),
    )
    .toBe(1);
  await page.getByRole("radio", { name: "Reduce motion" }).check();
  await expect(page.locator(".wallpaper-trail")).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  await page.getByRole("radio", { name: "Follow system" }).check();
  await page.getByRole("button", { name: "Restore defaults" }).click();
  const dismiss = page.getByRole("button", { name: "Dismiss notification" });
  await dismiss.click();
  await expect(dismiss).toHaveCount(0);
  await expect(page.locator(".system-notice.exit-surface[inert]")).toHaveCount(
    1,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".exit-surface")).toHaveCount(0);
});
test("accent feedback interpolates on change and starts settled on reload", async ({
  page,
}) => {
  await page.goto("/");
  await open(page, "System Settings");
  await page.addStyleTag({ content: ":root{--duration-exit:5000ms}" });
  await page.getByText("Glacier Blue", { exact: true }).click();
  const dot = page.locator(".workspace-name i");
  await expect
    .poll(() =>
      dot.evaluate((el) =>
        el
          .getAnimations()
          .some(
            (a) =>
              a instanceof CSSTransition &&
              a.transitionProperty === "background-color",
          ),
      ),
    )
    .toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  expect(await dot.evaluate((el) => el.getAnimations().length)).toBe(0);
  await expect(dot).toHaveCSS("background-color", "rgb(131, 167, 255)");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-accent", "blue");
  await expect(dot).toHaveCSS("background-color", "rgb(131, 167, 255)");
  expect(await dot.evaluate((el) => el.getAnimations().length)).toBe(0);
});
