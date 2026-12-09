import { useState } from "react";
import { Braces, ChevronRight } from "lucide-react";
import { categories } from "../../content/skills";
import "../portfolio.css";
export default function SkillRegistry() {
  const [category, setCategory] = useState(categories[0]);
  return (
    <div className="folio">
      <div className="folio-path">
        <Braces size={16} />
        Toolkit <ChevronRight size={13} />
        {category.name}
      </div>
      <div className="folio-layout">
        <nav className="folio-nav" aria-label="Toolkit categories">
          {(["Project practice", "Workflow tools"] as const).map((group) => (
            <div key={group}>
              <p className="folio-label">{group}</p>
              {categories
                .filter((item) => item.context === group)
                .map((item) => (
                  <button
                    key={item.id}
                    aria-pressed={item.id === category.id}
                    onClick={() => setCategory(item)}
                  >
                    {item.name}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <section className="folio-detail" aria-label="Category details">
          <h2>{category.name}</h2>
          <p className="summary">
            {category.context === "Project practice"
              ? "Technologies explored through portfolio projects."
              : "Tools available in the ACX development workflow."}
          </p>
          <dl className="tool-list">
            {category.entries.map((entry) => (
              <div key={entry.name}>
                <dt>{entry.name}</dt>
                <dd>{entry.detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
