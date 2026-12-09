import { expect, test, type Page } from "@playwright/test";

async function setup(page: Page, compact = false) {
  await page.setViewportSize({ width: compact ? 390 : 1280, height: 800 });
  await page.addInitScript(() =>
    sessionStorage.setItem("acx.os.boot-seen", "1"),
  );
  await page.goto("/?fixtures=1");
  // Stretch these specific effects so assertions can inspect and interrupt them deterministically.
  await page.addStyleTag({
    content:
      ".window-surface,.window-exit-shell{--duration-spatial:5000ms;--duration-enter:5000ms;--duration-exit:5000ms}",
  });
}
test("engine commits close and minimize while their inert motion shells are visible", async ({
  page,
}) => {
  await setup(page);
  const launch = page.getByRole("button", { name: "Meet ACX" });
  await launch.evaluate((el: HTMLButtonElement) => el.click());
  const frame = page.locator('[data-window="about"]'),
    plane = frame.locator(".window-surface");
  await expect
    .poll(() => plane.evaluate((el) => el.getAnimations().length))
    .toBe(1);
  const minimize = frame.getByRole("button", { name: "Minimize About.exe" });
  await minimize.evaluate((el: HTMLButtonElement) => el.click());
  await expect(frame).toBeHidden();
  const ghost = page.locator(".window-exit-shell");
  await expect(ghost).toHaveAttribute("aria-hidden", "true");
  expect(
    await ghost.evaluate(
      (el) =>
        (el as HTMLElement).inert &&
        el.querySelectorAll("button,input,a").length === 0,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "About.exe, minimized" })
    .evaluate((el: HTMLButtonElement) => el.click());
  await expect(ghost).toHaveCount(0);
  await expect(frame).toBeVisible();
  await frame
    .getByRole("button", { name: "Close About.exe" })
    .evaluate((el: HTMLButtonElement) => el.click());
  await expect(frame).toHaveCount(0);
  await expect(ghost).toHaveCount(1);
  await launch.evaluate((el: HTMLButtonElement) => el.click());
  await expect(frame).toHaveCount(1);
  await expect(ghost).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => plane.evaluate((el) => el.getAnimations().length))
    .toBe(0);
  await frame.getByRole("button", { name: "Close About.exe" }).click();
  await expect(ghost).toHaveCount(0);
});

test("maximize and restore animate the surface while direct gestures cancel its transform", async ({
  page,
}) => {
  await setup(page);
  await page
    .getByRole("button", { name: "Meet ACX" })
    .evaluate((el: HTMLButtonElement) => el.click());
  const frame = page.locator('[data-window="about"]'),
    plane = frame.locator(".window-surface");
  const start = await frame.boundingBox();
  const area = await page.locator(".workspace").boundingBox();
  await frame
    .getByRole("button", { name: "Maximize About.exe" })
    .evaluate((el: HTMLButtonElement) => el.click());
  expect(await frame.boundingBox()).toEqual(area);
  await frame
    .getByRole("button", { name: "Restore About.exe size" })
    .evaluate((el: HTMLButtonElement) => el.click());
  expect(await frame.boundingBox()).toEqual(start);
  expect(await plane.evaluate((el) => el.getAnimations().length)).toBe(1);
  await plane.evaluate((el) => el.getAnimations()[0].pause());
  const handle = await frame.locator(".drag-handle").boundingBox();
  if (!handle || !start) throw Error("Expected a visible title handle");
  const x = Math.round(handle.x + handle.width / 2),
    y = Math.round(handle.y + handle.height / 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect
    .poll(() => plane.evaluate((el) => el.getAnimations().length))
    .toBe(0);
  await page.mouse.move(x + 16, y + 12);
  await expect
    .poll(() => frame.boundingBox())
    .toEqual({ ...start, x: start.x + 16, y: start.y + 12 });
  await page.mouse.up();
  await frame
    .getByRole("button", { name: "Maximize About.exe" })
    .evaluate((el: HTMLButtonElement) => el.click());
  await page.setViewportSize({ width: 390, height: 780 });
  await expect(frame).toHaveCSS("width", "390px");
  await expect
    .poll(() => plane.evaluate((el) => el.getAnimations().length))
    .toBe(0);
});

test("compact switching preserves a draft and cancels obsolete window motion", async ({
  page,
}) => {
  await setup(page, true);
  await page.getByRole("button", { name: "Apps", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Window fixture" })
    .click();
  const fixture = page.locator('[data-window="scratch"]');
  const input = fixture.getByRole("textbox");
  await input.fill("kept while switching");
  await page
    .getByRole("button", { name: "About.exe, closed" })
    .evaluate((el: HTMLButtonElement) => el.click());
  await expect(fixture).toBeHidden();
  await page
    .getByRole("button", { name: "Window fixture, running" })
    .evaluate((el: HTMLButtonElement) => el.click());
  await expect(input).toHaveValue("kept while switching");
  expect(
    await fixture
      .locator(".window-surface")
      .evaluate((el) => el.getAnimations().length),
  ).toBe(1);
  await expect(page.locator('[data-window="about"]')).toBeHidden();
  await expect(page.locator(".window-exit-shell")).toHaveCount(0);
});

test("window reversals retain the painted rectangle and opacity at each handoff", async ({
  page,
}) => {
  await setup(page);
  const launch = page.getByRole("button", { name: "Meet ACX" });
  const frame = page.locator('[data-window="about"]');
  const plane = frame.locator(".window-surface");
  const ghost = page.locator(".window-exit-shell");
  const click = (el: import("@playwright/test").Locator) =>
    el.evaluate((node: HTMLElement) => node.click());
  const sample = (surface: import("@playwright/test").Locator, time: number) =>
    surface.evaluate((element, time) => {
      const effect = element
        .getAnimations()
        .find((a) =>
          (a.effect as KeyframeEffect)
            .getKeyframes()
            .some((frame) => frame.transform !== undefined),
        );
      if (!effect) throw Error("Expected a window transform animation");
      effect.pause();
      effect.currentTime = time;
      const { x, y, width, height } = element.getBoundingClientRect();
      return [x, y, width, height, Number(getComputedStyle(element).opacity)];
    }, time);
  async function reverse(
    from: typeof plane,
    button: typeof launch,
    to: typeof plane,
  ) {
    const before = await sample(from, 800);
    await click(button);
    const after = await sample(to, 0);
    after.forEach((value, i) => expect(value).toBeCloseTo(before[i], 1));
  }
  await click(launch);
  await reverse(
    plane,
    frame.getByRole("button", { name: "Maximize About.exe" }),
    plane,
  );
  await reverse(
    plane,
    frame.getByRole("button", { name: "Restore About.exe size" }),
    plane,
  );
  await reverse(
    plane,
    frame.getByRole("button", { name: "Maximize About.exe" }),
    plane,
  );
  for (let index = 0; index < 2; index++) {
    await reverse(
      plane,
      frame.getByRole("button", { name: "Minimize About.exe" }),
      ghost,
    );
    await reverse(
      ghost,
      page.getByRole("button", { name: "About.exe, minimized" }),
      plane,
    );
    await expect(ghost).toHaveCount(0);
  }
  await reverse(
    plane,
    frame.getByRole("button", { name: "Close About.exe" }),
    ghost,
  );
  await reverse(ghost, launch, plane);
  await expect(frame).toHaveAttribute("data-maximized", "false");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(plane).toHaveCSS("transform", "none");
  expect(await plane.boundingBox()).toEqual(await frame.boundingBox());
  await expect(ghost).toHaveCount(0);
});
