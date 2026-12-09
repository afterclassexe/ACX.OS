import { expect, test, type Page } from "@playwright/test";
async function launch(page: Page, name: string) {
  await page.getByRole("button", { name: "Apps", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name, exact: true })
    .click();
}
for (const [view, width, height] of [
  ["desktop", 1440, 900],
  ["compact", 390, 844],
] as const) {
  test(view + " visitor journey through real apps", async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await launch(page, "Terminal");
    const terminal = page.locator("[data-window=terminal]"),
      input = terminal.getByRole("textbox", { name: "Command", exact: true });
    await input.fill("projects");
    await input.press("Enter");
    const explorer = page.getByRole("region", {
      name: "Project Explorer",
      exact: true,
    });
    await expect(
      explorer.getByRole("heading", { name: "ACX.OS" }),
    ).toBeVisible();
    await page.screenshot({ path: "docs/previews/projects-" + view + ".png" });
    const task = explorer.getByRole("button", { name: "TaskFlow" });
    await task.focus();
    await task.press("Enter");
    await expect(
      explorer.getByRole("heading", { name: "TaskFlow" }),
    ).toBeVisible();
    await explorer
      .getByRole("button", { name: "Minimize Project Explorer" })
      .click();
    await expect(explorer).toBeHidden();
    await input.fill("skills");
    await input.press("Enter");
    const skills = page.locator("[data-window=skills]");
    await skills
      .getByRole("button", { name: "Agent Skills", exact: true })
      .click();
    await expect(skills.getByText("Codex Slides")).toBeVisible();
    await page.screenshot({ path: "docs/previews/skills-" + view + ".png" });
    await page
      .getByRole("button", { name: "Project Explorer, minimized" })
      .click();
    await expect(task).toHaveAttribute("aria-pressed", "true");
    await launch(page, "Project Explorer");
    await expect(page.locator("[data-window=projects]")).toHaveCount(1);
    await launch(page, "Contact");
    const contact = page.locator("[data-window=contact]");
    await expect(contact.getByRole("link")).toHaveAttribute(
      "href",
      "https://github.com/afterclassexe",
    );
    await page.screenshot({ path: "docs/previews/contact-" + view + ".png" });
    await launch(page, "Terminal");
    await input.fill("whoami");
    await input.press("Enter");
    await expect(terminal.getByRole("log")).toContainText("ACX");
    await page.screenshot({ path: "docs/previews/terminal-" + view + ".png" });
    await expect(page.locator(".window-frame")).toHaveCount(4);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
test("terminal text, keyboard history, draft lifetime, unavailable apps", async ({
  page,
}) => {
  await page.goto("/");
  await launch(page, "Terminal");
  const terminal = page.locator("[data-window=terminal]");
  const input = terminal.getByRole("textbox", { name: "Command", exact: true });
  const literal = "<b>literal-input</b>";
  await input.fill(literal);
  await input.press("Enter");
  await expect(terminal.getByRole("log")).toContainText(literal);
  await expect(
    terminal.locator("b").filter({ hasText: "literal-input" }),
  ).toHaveCount(0);
  await input.fill("open resume");
  await input.press("Enter");
  await expect(page.locator(".window-frame")).toHaveCount(1);
  await input.fill("unfinished");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("open resume");
  await input.press("ArrowDown");
  await expect(input).toHaveValue("unfinished");
  await terminal.getByRole("button", { name: "Minimize Terminal" }).click();
  await page.getByRole("button", { name: "Terminal, minimized" }).click();
  await expect(input).toHaveValue("unfinished");
  await terminal.getByRole("button", { name: "Close Terminal" }).click();
  await launch(page, "Terminal");
  await expect(input).toHaveValue("");
  await expect(terminal.getByRole("log")).not.toContainText(literal);
});
test("portfolio apps fit their minimum floating window sizes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto("/");
  for (const [name, id] of [
    ["Project Explorer", "projects"],
    ["Skill Registry", "skills"],
    ["Contact", "contact"],
    ["Terminal", "terminal"],
  ]) {
    await launch(page, name);
    const frame = page.locator('[data-window="' + id + '"]');
    const content = frame.locator(".frame-content");
    await expect(
      content.locator("article,.folio,.terminal-app").first(),
    ).toBeVisible();
    await frame.getByRole("button", { name: "Move or resize " + name }).click();
    const form = frame.getByRole("form");
    await form.getByLabel("width", { exact: true }).fill("1");
    await form.getByLabel("height", { exact: true }).fill("1");
    await form.getByRole("button", { name: "Apply" }).click();
    expect(
      await content.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await expect(
      frame.getByRole("button", { name: "Close " + name }),
    ).toBeInViewport();
    await frame.getByRole("button", { name: "Close " + name }).click();
  }
});
