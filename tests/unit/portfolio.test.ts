import { describe, it, expect, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ProjectCollection } from "../../src/apps/projects/ProjectExplorer";
import { ResumeView } from "../../src/apps/resume/ResumeApp";
import { resumeFromAsset } from "../../src/content/resume";
import { projects } from "../../src/content/projects";
import { apps, runnableApps } from "../../src/registry/apps";
describe("portfolio content and registry", () => {
  it("publishes the seven available apps without a document or development fixture", () => {
    expect(runnableApps.map((a) => a.id).sort()).toEqual([
      "about",
      "contact",
      "github",
      "projects",
      "settings",
      "skills",
      "terminal",
    ]);
    expect(apps.some((app) => app.id === "resume")).toBe(false);
  });
  it("renders an empty collection", () => {
    expect(
      renderToStaticMarkup(createElement(ProjectCollection, { items: [] })),
    ).toContain("No featured projects");
  });
  it("omits unsupplied project details and actions", () => {
    const html = renderToStaticMarkup(
      createElement(ProjectCollection, {
        items: projects.filter((p) => p.id === "taskflow"),
      }),
    );
    expect(html).toContain("Prisma");
    for (const absent of ["Development decisions", "<img", "<a "])
      expect(html).not.toContain(absent);
  });
  it("renders screenshot and external actions when supplied", () => {
    const html = renderToStaticMarkup(
      createElement(ProjectCollection, {
        items: [
          {
            ...projects[0],
            repository: "https://example.org/repo",
            demo: "https://example.org/demo",
          },
        ],
      }),
    );
    for (const value of ["<img", "View repository", "Open live demo"])
      expect(html).toContain(value);
  });
  it("supports PDF fallback, direct open and download for a supplied asset", () => {
    expect(resumeFromAsset(undefined)).toBeNull();
    const pdf = resumeFromAsset("/test-document.pdf")!;
    const html = renderToStaticMarkup(
      createElement(ResumeView, { document: pdf }),
    );
    for (const value of [
      "<object",
      'type="application/pdf"',
      'href="/test-document.pdf"',
      'download="ACX-resume.pdf"',
      "Use the open or download link",
    ])
      expect(html).toContain(value);
  });
  it("registers Resume when the build supplies a PDF", async () => {
    vi.resetModules();
    vi.doMock("../../src/content/resume", () => ({
      resume: resumeFromAsset("/test-document.pdf"),
    }));
    try {
      const registry = await import("../../src/registry/apps");
      expect(registry.runnableApps.some((app) => app.id === "resume")).toBe(
        true,
      );
    } finally {
      vi.doUnmock("../../src/content/resume");
      vi.resetModules();
    }
  });
});
