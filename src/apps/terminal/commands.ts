import { profile } from "../../content/profile";
import type { AppId } from "../../registry/apps";

type App = { id: AppId; label: string };
type Context = { apps: readonly App[]; history: readonly string[] };
export interface Reply {
  text: string;
  launch?: AppId;
  clear?: true;
  profileLink?: true;
}
interface Command {
  summary: string;
  usage?: string;
  run: (context: Context, args: string[]) => Reply;
}

function openApp(id: string, apps: readonly App[]): Reply {
  const app = apps.find((entry) => entry.id === id);
  return app
    ? { text: `Opening ${app.label}.`, launch: app.id }
    : {
        text: `Unavailable application: ${id}. Use ls to list available apps.`,
      };
}

const commands: Record<string, Command> = {
  help: {
    summary: "List commands",
    run: () => ({
      text: Object.entries(commands)
        .map(([name, command]) => `${name.padEnd(11)}${command.summary}`)
        .join("\n"),
    }),
  },
  whoami: {
    summary: "Show developer identity",
    run: () => ({
      text: `${profile.name} (@${profile.handle})\n${profile.identity}`,
    }),
  },
  about: {
    summary: "Open About.exe",
    run: ({ apps }) => openApp("about", apps),
  },
  ls: {
    summary: "List available apps",
    run: ({ apps }) => ({
      text: apps.map((app) => `${app.id.padEnd(11)}${app.label}`).join("\n"),
    }),
  },
  projects: {
    summary: "Open Project Explorer",
    run: ({ apps }) => openApp("projects", apps),
  },
  skills: {
    summary: "Open Skill Registry",
    run: ({ apps }) => openApp("skills", apps),
  },
  github: {
    summary: "Show GitHub profile link",
    run: () => ({ text: `@${profile.handle} on GitHub`, profileLink: true }),
  },
  contact: {
    summary: "Open Contact",
    run: ({ apps }) => openApp("contact", apps),
  },
  open: {
    summary: "Open an app by ID",
    usage: "open <app-id>",
    run: ({ apps }, args) => openApp(args[0].toLowerCase(), apps),
  },
  clear: {
    summary: "Clear output; keep history",
    run: () => ({ text: "", clear: true }),
  },
  history: {
    summary: "List earlier commands",
    run: ({ history }) => ({
      text: history.length
        ? history.map((line, i) => `${i + 1}  ${line}`).join("\n")
        : "No earlier commands.",
    }),
  },
  afterclass: {
    summary: "Read ACX’s signature",
    run: () => ({ text: `“${profile.quote}”\n— ${profile.name}` }),
  },
};

export function parseCommand(line: string) {
  const [name, ...args] = line.trim().split(/\s+/);
  return { name: name.toLowerCase(), args };
}

export function runCommand(line: string, context: Context): Reply {
  const { name, args } = parseCommand(line);
  if (!name) return { text: "" };
  if (!Object.hasOwn(commands, name))
    return { text: `Unknown command: ${name}. Type help for commands.` };
  const command: Command = commands[name];
  const requiredArgs = name === "open" ? 1 : 0;
  if (args.length !== requiredArgs)
    return { text: `Usage: ${command.usage ?? name}` };
  return command.run(context, args);
}

export function completeCommand(
  line: string,
  apps: readonly App[],
): string | undefined {
  const text = line.trimStart().toLowerCase();
  if (!text) return;
  const candidates = text.startsWith("open ")
    ? apps.map((app) => "open " + app.id)
    : Object.keys(commands);
  const matches = candidates.filter((value) => value.startsWith(text));
  if (matches.length === 1 && matches[0] !== text) return matches[0];
}
