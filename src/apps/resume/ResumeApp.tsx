import { resume, type ResumeDocument } from "../../content/resume";
import "../portfolio.css";
export function ResumeView({ document: pdf }: { document: ResumeDocument }) {
  return (
    <article className="resume-view">
      <nav aria-label="Document actions">
        <a href={pdf.url} target="_blank" rel="noreferrer">
          Open PDF in new tab
        </a>
        <a href={pdf.url} download={pdf.filename}>
          Download PDF
        </a>
      </nav>
      <object data={pdf.url} type="application/pdf" aria-label={pdf.title}>
        <p>Use the open or download link above to read this document.</p>
      </object>
    </article>
  );
}
export default function ResumeApp() {
  return resume ? <ResumeView document={resume} /> : null;
}
