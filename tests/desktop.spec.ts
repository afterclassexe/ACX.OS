import { test, expect } from "@playwright/test";
for (const [label, width, height] of [
  ["desktop", 1440, 900],
  ["tablet", 820, 1180],
  ["compact", 390, 844],
] as const) {
  test(label + " workspace and application lifecycle", async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(
      page.getByRole("heading", { name: "Built After Class." }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Meet ACX" }),
    ).toBeInViewport();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(
      page.getByRole("button", { name: "Skip startup" }),
    ).toHaveCount(0);
    await page.screenshot({ path: "docs/previews/" + label + ".png" });
    await page.keyboard.press("Tab");
    const trigger = page.getByRole("button", { name: "Apps", exact: true });
    await expect(trigger).toBeFocused();
    expect(
      await trigger.evaluate((el) => getComputedStyle(el).outlineStyle),
    ).toBe("solid");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await page.getByRole("button", { name: "Launcher", exact: true }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "About.exe" })
      .click();
    const frame = page.getByRole("region", { name: "About.exe" });
    await expect(frame).toBeVisible();
    await expect(
      frame.getByRole("link", { name: "GitHub profile" }),
    ).toHaveAttribute("href", "https://github.com/afterclassexe");
    if (label === "desktop")
      await page.screenshot({ path: "docs/previews/about.png" });
    if (width > 760) {
      await page.getByRole("button", { name: "Maximize About.exe" }).click();
      await expect(frame).toHaveAttribute("data-maximized", "true");
    }
    await page.getByRole("button", { name: "Minimize About.exe" }).click();
    await expect(frame).toBeHidden();
    await page.getByRole("button", { name: "About.exe, minimized" }).click();
    await expect(frame).toBeVisible();
    await page.setViewportSize({ width: 375, height: 740 });
    await expect(frame).toHaveCSS("width", "375px");
    await page.getByRole("button", { name: "Close About.exe" }).click();
    await expect(frame).toBeHidden();
    await expect(page.getByText("0 apps open")).toHaveCount(1);
  });
}
