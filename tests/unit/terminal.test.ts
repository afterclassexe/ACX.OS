import { describe, expect, it } from "vitest";
import { profile } from "../../src/content/profile";
import {
  completeCommand,
  parseCommand,
  runCommand,
} from "../../src/apps/terminal/commands";

const apps = [
  { id: "about", label: "About.exe" },
  { id: "projects", label: "Project Explorer" },
  { id: "skills", label: "Skill Registry" },
  { id: "contact", label: "Contact" },
] as const;
const run = (line: string, history: string[] = []) =>
  runCommand(line, { apps, history });
describe("portfolio terminal", () => {
  it("parses whitespace and command case", () => {
    expect(parseCommand("  OpEn  ProJects  ")).toEqual({
      name: "open",
      args: ["ProJects"],
    });
    expect(run("  OpEn  ProJects  ").launch).toBe("projects");
    expect(run("  ").text).toBe("");
  });
  it.each(["about", "projects", "skills", "contact"])(
    "opens the registered %s app",
    (id) => {
      expect(run(id).launch).toBe(id);
      expect(run("open " + id).launch).toBe(id);
    },
  );
  it("uses actual available apps for dispatch and listing", () => {
    expect(run("ls").text).toContain("Project Explorer");
    expect(run("ls").text).not.toContain("resume");
    expect(run("open resume").launch).toBeUndefined();
    expect(runCommand("projects", { apps: [], history: [] }).text).toContain(
      "Unavailable application",
    );
  });
  it.each(["open", "open about extra", "projects && ls", "github argument"])(
    "rejects invalid arguments to %s",
    (line) => {
      expect(run(line).text).toMatch(/^Usage:/);
      expect(run(line).launch).toBeUndefined();
    },
  );
  it.each(["constructor", "__proto__", "toString", "<img>", "projects;whoami"])(
    "treats unregistered input %s as text",
    (line) => {
      expect(run(line).text).toContain("Unknown command");
      expect(run(line).launch).toBeUndefined();
    },
  );
  it("gets identity, profile and signature from reviewed content", () => {
    expect(run("whoami").text).toContain(profile.identity);
    expect(run("github").profileLink).toBe(true);
    expect(run("afterclass").text).toContain(profile.quote);
  });
  it("lists previous commands, including clear, in input order", () => {
    expect(run("clear").clear).toBe(true);
    expect(run("history", ["whoami", "clear"]).text).toBe(
      "1  whoami\n2  clear",
    );
    expect(run("history").text).toBe("No earlier commands.");
  });
  it("documents every command", () => {
    expect(
      run("help")
        .text.split("\n")
        .map((line) => line.trim().split(/\s+/)[0]),
    ).toEqual([
      "help",
      "whoami",
      "about",
      "ls",
      "projects",
      "skills",
      "github",
      "contact",
      "open",
      "clear",
      "history",
      "afterclass",
    ]);
  });
  it("completes unique command and app prefixes", () => {
    expect(completeCommand("wh", apps)).toBe("whoami");
    expect(completeCommand("open pr", apps)).toBe("open projects");
    expect(completeCommand("h", apps)).toBeUndefined();
    expect(completeCommand("whoami", apps)).toBeUndefined();
    expect(completeCommand("open res", apps)).toBeUndefined();
  });
});
