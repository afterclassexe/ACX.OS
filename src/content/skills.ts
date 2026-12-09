export interface ToolkitCategory {
  id: string;
  name: string;
  context: "Project practice" | "Workflow tools";
  entries: readonly { name: string; detail: string }[];
}
export const categories: readonly ToolkitCategory[] = [
  {
    id: "languages",
    name: "Languages",
    context: "Project practice",
    entries: [{ name: "TypeScript", detail: "TaskFlow and ACX.OS" }],
  },
  {
    id: "frontend",
    name: "Frontend",
    context: "Project practice",
    entries: [
      { name: "React", detail: "Application interfaces" },
      { name: "Tailwind CSS", detail: "ACX.OS styling" },
      { name: "Zustand", detail: "ACX.OS desktop state" },
    ],
  },
  {
    id: "backend",
    name: "Backend",
    context: "Project practice",
    entries: [
      { name: "Node.js", detail: "TaskFlow runtime" },
      { name: "Express", detail: "TaskFlow server framework" },
    ],
  },
  {
    id: "tools",
    name: "Databases & tools",
    context: "Project practice",
    entries: [
      { name: "PostgreSQL", detail: "TaskFlow database" },
      { name: "Prisma", detail: "TaskFlow data access" },
      { name: "Vite", detail: "ACX.OS build tool" },
      { name: "Vitest", detail: "Window engine tests" },
      { name: "Playwright", detail: "Browser interaction tests" },
    ],
  },
  {
    id: "skills",
    name: "Agent Skills",
    context: "Workflow tools",
    entries: [
      { name: "frontend-design", detail: "Frontend" },
      { name: "transitions-dev", detail: "Frontend" },
      { name: "transitions-polish", detail: "Frontend" },
      { name: "architecture-patterns", detail: "Backend and architecture" },
      { name: "api-design-principles", detail: "Backend and architecture" },
      {
        name: "auth-implementation-patterns",
        detail: "Backend and architecture",
      },
      { name: "Codex Slides", detail: "Presentation" },
    ],
  },
  {
    id: "agents",
    name: "Custom AI agents",
    context: "Workflow tools",
    entries: [
      {
        name: "frontend-developer",
        detail: "Specialized frontend engineering agent",
      },
    ],
  },
];
