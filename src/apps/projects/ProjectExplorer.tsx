import { useState } from "react";
import { Folder, FolderOpen, ChevronRight, ArrowUpRight } from "lucide-react";
import { projects, type Project } from "../../content/projects";
import "../portfolio.css";
export function ProjectCollection({ items }: { items: readonly Project[] }) {
  const [selected, setSelected] = useState(items[0]?.id);
  const current = items.find((p) => p.id === selected) ?? items[0];
  if (!current)
    return (
      <p className="folio-empty">No featured projects are available yet.</p>
    );
  return (
    <div className="folio">
      <div className="folio-path">
        <FolderOpen size={15} />
        Portfolio <ChevronRight size={13} /> Projects
      </div>
      <div className="folio-layout">
        <nav className="folio-nav" aria-label="Featured projects">
          <p className="folio-label">Featured projects</p>
          {items.map((p) => (
            <button
              key={p.id}
              aria-pressed={p.id === current.id}
              onClick={() => setSelected(p.id)}
            >
              <Folder size={16} />
              {p.name}
            </button>
          ))}
        </nav>
        <article className="folio-detail" aria-label={current.name}>
          <h2>{current.name}</h2>
          <p className="summary">{current.description}</p>
          {current.screenshot && (
            <img
              className="project-image"
              src={current.screenshot.src}
              alt={current.screenshot.alt}
            />
          )}
          {current.technologies.length > 0 && (
            <section>
              <h3>Technology stack</h3>
              <ul className="tech-list">
                {current.technologies.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </section>
          )}
          {Boolean(current.decisions?.length) && (
            <section>
              <h3>Development decisions</h3>
              <ul className="decisions">
                {current.decisions?.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </section>
          )}
          {current.repository && (
            <a
              className="project-link"
              href={current.repository}
              target="_blank"
              rel="noreferrer"
            >
              View repository <ArrowUpRight size={15} />
            </a>
          )}
          {current.demo && (
            <a
              className="project-link"
              href={current.demo}
              target="_blank"
              rel="noreferrer"
            >
              Open live demo <ArrowUpRight size={15} />
            </a>
          )}
        </article>
      </div>
    </div>
  );
}
export default function ProjectExplorer() {
  return <ProjectCollection items={projects} />;
}
