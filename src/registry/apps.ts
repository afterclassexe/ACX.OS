import { resume } from "../content/resume";
import {
  BookUser,
  Braces,
  FileText,
  FolderOpen,
  Github,
  Mail,
  Settings2,
  Terminal,
  SquarePen,
  type LucideIcon,
} from "lucide-react";
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { Size } from "../windows/geometry";
export type AppId =
  | "about"
  | "projects"
  | "skills"
  | "contact"
  | "resume"
  | "terminal"
  | "github"
  | "settings"
  | "scratch";
interface Entry {
  id: AppId;
  label: string;
  icon: LucideIcon;
  group: "Portfolio" | "Workspace";
}
export interface RunningApp extends Entry {
  component: LazyExoticComponent<ComponentType>;
  defaultSize: Size;
  minSize: Size;
}
type AppDefinition = Entry | RunningApp;
export function isRunnable(app: AppDefinition): app is RunningApp {
  return "component" in app;
}
export const apps: AppDefinition[] = [
  {
    id: "about",
    label: "About.exe",
    icon: BookUser,
    group: "Portfolio",
    component: lazy(() => import("../apps/about/AboutApp")),
    defaultSize: { width: 690, height: 480 },
    minSize: { width: 340, height: 240 },
  },
  {
    id: "projects",
    label: "Project Explorer",
    icon: FolderOpen,
    group: "Portfolio",
    component: lazy(() => import("../apps/projects/ProjectExplorer")),
    defaultSize: { width: 810, height: 560 },
    minSize: { width: 340, height: 260 },
  },
  {
    id: "skills",
    label: "Skill Registry",
    icon: Braces,
    group: "Portfolio",
    component: lazy(() => import("../apps/skills/SkillRegistry")),
    defaultSize: { width: 700, height: 490 },
    minSize: { width: 340, height: 260 },
  },
  {
    id: "contact",
    label: "Contact",
    icon: Mail,
    group: "Portfolio",
    component: lazy(() => import("../apps/contact/ContactApp")),
    defaultSize: { width: 490, height: 355 },
    minSize: { width: 320, height: 240 },
  },
  {
    id: "terminal",
    label: "Terminal",
    icon: Terminal,
    group: "Workspace",
    component: lazy(() => import("../apps/terminal/TerminalApp")),
    defaultSize: { width: 700, height: 450 },
    minSize: { width: 340, height: 240 },
  },
  {
    id: "github",
    label: "GitHub Monitor",
    icon: Github,
    group: "Workspace",
    component: lazy(() => import("../apps/github/GitHubMonitor")),
    defaultSize: { width: 760, height: 550 },
    minSize: { width: 340, height: 260 },
  },
  {
    id: "settings",
    label: "System Settings",
    icon: Settings2,
    component: lazy(() => import("../apps/settings/SystemSettings")),
    defaultSize: { width: 640, height: 520 },
    minSize: { width: 320, height: 260 },
    group: "Workspace",
  },
];
if (
  import.meta.env.DEV &&
  typeof location !== "undefined" &&
  new URLSearchParams(location.search).get("fixtures") === "1"
) {
  apps.push({
    id: "scratch",
    label: "Window fixture",
    icon: SquarePen,
    group: "Workspace",
    component: lazy(() => import("../dev/WindowFixture")),
    defaultSize: { width: 420, height: 320 },
    minSize: { width: 280, height: 190 },
  });
}
if (resume)
  apps.push({
    id: "resume",
    label: resume.title,
    icon: FileText,
    group: "Portfolio",
    component: lazy(() => import("../apps/resume/ResumeApp")),
    defaultSize: { width: 730, height: 610 },
    minSize: { width: 320, height: 260 },
  });
export const runnableApps = apps.filter(isRunnable);
