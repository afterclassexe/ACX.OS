import desktopPreview from "./assets/acx-os.webp";
export interface Project {
  id: string;
  name: string;
  description: string;
  technologies: readonly string[];
  decisions?: readonly string[];
  screenshot?: { src: string; alt: string };
  repository?: string;
  demo?: string;
}
export const projects: readonly Project[] = [
  {
    id: "acx-os",
    name: "ACX.OS",
    description:
      "An interactive personal developer portfolio presented as a browser-based desktop operating system.",
    technologies: ["React", "TypeScript", "Vite", "Tailwind CSS", "Zustand"],
    decisions: [
      "A pure window engine handles movement, resizing and stacking. Desktop and compact views share one running session.",
      "A typed registry loads each application on demand. Reopening an app brings its existing window forward.",
    ],
    screenshot: {
      src: desktopPreview,
      alt: "Copper Ridge desktop with the ACX.OS status bar, shortcuts and application dock.",
    },
  },
  {
    id: "taskflow",
    name: "TaskFlow",
    description: "A project management practice application.",
    technologies: [
      "React",
      "TypeScript",
      "Node.js",
      "Express",
      "PostgreSQL",
      "Prisma",
    ],
  },
];
