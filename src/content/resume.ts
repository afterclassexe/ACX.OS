export interface ResumeDocument {
  title: string;
  url: string;
  filename: string;
}
export function resumeFromAsset(url?: string): ResumeDocument | null {
  return url ? { title: "Resume.pdf", filename: "ACX-resume.pdf", url } : null;
}
const assets = import.meta.glob<string>("./assets/resume.pdf", {
  eager: true,
  query: "?url",
  import: "default",
});
export const resume = resumeFromAsset(assets["./assets/resume.pdf"]);
