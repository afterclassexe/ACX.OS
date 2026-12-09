import { test, expect, type Locator, type Page } from "@playwright/test";
async function box(el: Locator) {
  const rect = await el.boundingBox();
  if (!rect) throw Error("Expected visible element");
  return rect;
}
async function openFixture(page: Page) {
  await page.getByRole("button", { name: "Launcher", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Window fixture" })
    .click();
}
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto("/?fixtures=1");
  await page.getByRole("button", { name: "Meet ACX" }).click();
});
test("single instances, stacking, draft continuity and keyboard handoff", async ({
  page,
}) => {
  const about = page.getByRole("region", { name: "About.exe" });
  await openFixture(page);
  const fixture = page.getByRole("region", { name: "Window fixture" });
  await expect(page.locator(".window-frame")).toHaveCount(2);
  const input = fixture.getByRole("textbox");
  await input.fill("after class");
  await about.locator(".drag-handle").click({ position: { x: 14, y: 16 } });
  await expect(about).toHaveAttribute("data-active", "true");
  expect(
    Number(await about.evaluate((el) => getComputedStyle(el).zIndex)),
  ).toBeGreaterThan(
    Number(await fixture.evaluate((el) => getComputedStyle(el).zIndex)),
  );
  await openFixture(page);
  await expect(page.locator(".window-frame")).toHaveCount(2);
  await fixture
    .getByRole("button", { name: "Minimize Window fixture" })
    .focus();
  await page.keyboard.press("Enter");
  await expect(fixture).toBeHidden();
  await expect(about.locator("h2").first()).toBeFocused();
  await page.getByRole("button", { name: "Window fixture, minimized" }).click();
  const floating = await box(fixture);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(about).toBeHidden();
  await expect(input).toHaveValue("after class");
  await page.getByRole("button", { name: "About.exe, running" }).click();
  await expect(fixture).toBeHidden();
  await page.getByRole("button", { name: "Window fixture, running" }).click();
  await expect(input).toHaveValue("after class");
  await page.setViewportSize({ width: 1280, height: 860 });
  await expect.poll(() => box(fixture)).toEqual(floating);
  await fixture.getByRole("button", { name: "Close Window fixture" }).click();
  await expect(about.locator("h2").first()).toBeFocused();
  await openFixture(page);
  await expect(input).toHaveValue("");
});
test("captured drag, cancel, lost capture, resize and workspace limits", async ({
  page,
}) => {
  const frame = page.locator('[data-window="about"]'),
    handle = frame.locator(".drag-handle"),
    workspace = await box(page.locator(".workspace"));
  async function start(el: Locator) {
    const r = await box(el);
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down();
  }
  const before = await box(frame);
  await handle.evaluate((el) =>
    el.addEventListener("gotpointercapture", (event) =>
      el.setAttribute(
        "data-pointer",
        String((event as PointerEvent).pointerId),
      ),
    ),
  );
  for (const kind of ["cancel", "lost"]) {
    await start(handle);
    await page.mouse.move(40, 100);
    await expect.poll(async () => (await box(frame)).x).not.toBe(before.x);
    await handle.evaluate((el, kind) => {
      const id = Number(el.getAttribute("data-pointer"));
      if (!el.hasPointerCapture(id)) throw Error("Expected capture");
      if (kind === "cancel")
        el.dispatchEvent(
          new PointerEvent("pointercancel", { bubbles: true, pointerId: id }),
        );
      else el.releasePointerCapture(id);
    }, kind);
    await page.mouse.move(50, 100);
    await page.mouse.up();
    await expect.poll(() => box(frame)).toEqual(before);
  }
  await start(handle);
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await expect.poll(async () => (await box(frame)).y).toBe(workspace.y);
  expect((await box(frame)).x).toBe(workspace.x);
  await start(frame.locator(".resize-handle"));
  await page.mouse.move(1, 1);
  await page.mouse.up();
  await expect(frame).toHaveCSS("width", "340px");
  await expect(frame).toHaveCSS("height", "240px");
  await start(frame.locator(".resize-handle"));
  await page.mouse.move(1260, 820);
  await page.mouse.up();
  expect((await box(frame)).width).toBeGreaterThan(1100);
  await page.setViewportSize({ width: 880, height: 660 });
  await expect(frame).toHaveCSS("width", "880px");
  const area = await box(page.locator(".workspace"));
  expect((await box(frame)).height).toBeLessThanOrEqual(area.height);
});
test("geometry controls, maximize and restore by keyboard", async ({
  page,
}) => {
  const frame = page.locator('[data-window="about"]');
  await frame.getByRole("button", { name: "Move or resize About.exe" }).focus();
  await page.keyboard.press("Enter");
  const form = frame.getByRole("form");
  await form.getByLabel("x", { exact: true }).fill("40");
  await form.getByLabel("width", { exact: true }).fill("530");
  await form.getByRole("button", { name: "Apply" }).focus();
  await page.keyboard.press("Enter");
  await expect(frame).toHaveCSS("left", "40px");
  await expect(frame).toHaveCSS("width", "530px");
  const before = await box(frame);
  await frame.getByRole("button", { name: "Maximize About.exe" }).click();
  await expect
    .poll(() => box(frame))
    .toEqual(await box(page.locator(".workspace")));
  await frame.getByRole("button", { name: "Minimize About.exe" }).click();
  await page.getByRole("button", { name: "About.exe, minimized" }).click();
  await expect(frame).toHaveAttribute("data-maximized", "true");
  await frame.getByRole("button", { name: "Restore About.exe size" }).click();
  await expect.poll(() => box(frame)).toEqual(before);
  await frame.getByRole("button", { name: "Close About.exe" }).click();
  await expect(
    page.getByRole("button", { name: "About.exe, closed" }),
  ).toBeFocused();
});
