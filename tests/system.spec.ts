import { expect, test, type Page } from "@playwright/test";
async function open(page: Page, label: string) {
  await page.getByRole("button", { name: "Apps", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: label, exact: true })
    .click();
}
const account = "https://api.github.com/users/afterclassexe";
const repo = (id: number, name: string) => ({
  id,
  name,
  html_url: "https://github.com/afterclassexe/" + name,
  description: "Repository " + id,
  language: "TypeScript",
  stargazers_count: id,
  forks_count: 0,
  updated_at: "2026-01-01T12:00:00Z",
});
for (const [mode, width, height] of [
  ["desktop", 1366, 900],
  ["compact", 390, 844],
] as const) {
  test(
    mode + " settings persist, resolve motion, reset and isolate session state",
    async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await open(page, "System Settings");
      const settings = page.locator("[data-window=settings]");
      const root = page.locator("html");
      await settings.getByText("Glacier Blue", { exact: true }).click();
      await settings.getByText("Tidal Atlas", { exact: true }).click();
      await expect(root).toHaveAttribute("data-wallpaper", "tide");
      expect(
        await root.evaluate((el) =>
          getComputedStyle(el).getPropertyValue("--accent").trim(),
        ),
      ).toBe("#83a7ff");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(root).toHaveAttribute("data-motion", "reduce");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await expect(root).toHaveAttribute("data-motion", "system");
      await settings.getByRole("radio", { name: "Reduce motion" }).focus();
      await page.keyboard.press("Space");
      await expect(root).toHaveAttribute("data-motion", "reduce");
      await page.reload();
      await expect(root).toHaveAttribute("data-accent", "blue");
      await expect(root).toHaveAttribute("data-motion", "reduce");
      await expect(page.locator(".window-frame")).toHaveCount(0);
      expect(
        await page
          .locator(".scene")
          .evaluate((el) => getComputedStyle(el).backgroundImage),
      ).toContain("tidal-atlas.webp");
      await open(page, "System Settings");
      await open(page, "System Settings");
      await expect(settings).toHaveCount(1);
      await expect(
        settings.getByRole("radio", { name: "Tidal Atlas" }),
      ).toBeChecked();
      await page.screenshot({
        path: "docs/previews/settings-" + mode + ".png",
      });
      await settings.getByRole("button", { name: "Restore defaults" }).click();
      await expect(root).toHaveAttribute("data-accent", "orange");
      await expect(root).toHaveAttribute("data-wallpaper", "ridge");
      await expect(
        page.getByRole("status").filter({ hasText: "restored to defaults" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Dismiss notification" }).click();
    },
  );
  test(
    mode + " monitor handles public data and failed refresh inside its frame",
    async ({ page }) => {
      await page.setViewportSize({ width, height });
      let failure = false;
      await page.route(account + "**", (route) => {
        const url = new URL(route.request().url());
        if (failure)
          return route.fulfill({
            status: 503,
            json: { message: "Service unavailable" },
          });
        if (url.pathname.endsWith("/repos"))
          return route.fulfill({
            json: [
              repo(1, "alpha"),
              { ...repo(2, "beta"), description: "<b>literal text</b>" },
            ],
          });
        return route.fulfill({
          json: {
            login: "afterclassexe",
            html_url: "https://github.com/afterclassexe",
            public_repos: 2,
            followers: 1,
            following: 0,
          },
        });
      });
      await page.goto("/");
      await page
        .getByRole("navigation", { name: "Desktop shortcuts" })
        .getByRole("button", { name: "GitHub Monitor" })
        .click();
      const monitor = page.locator("[data-window=github]");
      await expect(monitor.getByText("alpha", { exact: true })).toBeVisible();
      await expect(monitor.getByText("<b>literal text</b>")).toBeVisible();
      await expect(
        monitor.locator("b").filter({ hasText: "literal text" }),
      ).toHaveCount(0);
      await monitor.getByLabel("Search repositories").fill("beta");
      await expect(monitor.getByText("alpha", { exact: true })).toBeHidden();
      await monitor.getByLabel("Search repositories").fill("");
      await page.screenshot({ path: "docs/previews/github-" + mode + ".png" });
      await open(page, "Terminal");
      const input = page.getByRole("textbox", { name: "Command", exact: true });
      await input.fill("open github");
      await input.press("Enter");
      await expect(monitor).toHaveAttribute("data-active", "true");
      await expect(monitor).toHaveCount(1);
      failure = true;
      await monitor
        .getByRole("button", { name: "Refresh", exact: true })
        .click();
      await expect(
        monitor.getByText(/stale|cached|out of date|previously/i).first(),
      ).toBeVisible();
      await expect(monitor.getByText("alpha", { exact: true })).toBeVisible();
      await open(page, "Project Explorer");
      await expect(
        page.getByRole("button", { name: "TaskFlow", exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    },
  );
}
test("pagination, sorting and cooldown preserve usable repositories", async ({
  page,
}) => {
  const next = account + "/repos?page=2";
  let limited = false;
  let calls = 0;
  await page.route(account + "**", (route) => {
    calls++;
    const url = new URL(route.request().url());
    if (limited)
      return route.fulfill({
        status: 429,
        headers: {
          "Access-Control-Expose-Headers": "Retry-After",
          "Retry-After": "60",
        },
        json: { message: "Rate limit exceeded" },
      });
    if (url.searchParams.has("page"))
      return route.fulfill({ json: [repo(8, "second")] });
    if (url.pathname.endsWith("repos"))
      return route.fulfill({
        headers: {
          "Access-Control-Expose-Headers": "Link",
          Link: "<" + next + '>; rel="next"',
        },
        json: [repo(1, "first")],
      });
    return route.fulfill({ json: { login: "afterclassexe" } });
  });
  await page.goto("/");
  await open(page, "GitHub Monitor");
  const monitor = page.locator("[data-window=github]");
  await monitor.getByRole("button", { name: "Load more repositories" }).click();
  await expect(monitor.getByText("second", { exact: true })).toBeVisible();
  await monitor.getByLabel("Sort repositories").selectOption("stars");
  await expect(monitor.locator(".gh-repo").first()).toContainText("second");
  await monitor.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "GitHub data refreshed." }),
  ).toBeVisible();
  limited = true;
  const before = calls;
  await monitor.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(
    monitor.getByText(/request limit reached/i).first(),
  ).toBeVisible();
  await expect(
    monitor.getByRole("button", { name: "Refresh", exact: true }),
  ).toBeDisabled();
  await expect(monitor.getByText("first", { exact: true })).toBeVisible();
  expect(calls - before).toBe(1);
});
test("system utilities fit their minimum floating sizes", async ({ page }) => {
  await page.route(account + "**", (route) =>
    route.fulfill({
      json: route.request().url().includes("/repos?")
        ? []
        : { login: "afterclassexe" },
    }),
  );
  await page.goto("/");
  for (const [name, id] of [
    ["System Settings", "settings"],
    ["GitHub Monitor", "github"],
  ]) {
    await open(page, name);
    const frame = page.locator('[data-window="' + id + '"]');
    await frame.getByRole("button", { name: "Move or resize " + name }).click();
    const form = frame.getByRole("form");
    await form.getByLabel("width", { exact: true }).fill("1");
    await form.getByLabel("height", { exact: true }).fill("1");
    await form.getByRole("button", { name: "Apply" }).click();
    expect(
      await frame
        .locator(".frame-content")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await expect(
      frame.getByRole("button", { name: "Close " + name }),
    ).toBeInViewport();
    await frame.getByRole("button", { name: "Close " + name }).click();
  }
});
