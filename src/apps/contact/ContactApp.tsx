import { ArrowUpRight, Github } from "lucide-react";
import { profile } from "../../content/profile";
import { contacts } from "../../content/contact";
import "../portfolio.css";
export default function ContactApp() {
  return (
    <article className="contact-page">
      <p className="folio-label">Developer contact</p>
      <h2>
        {profile.name}
        <span>.</span>
      </h2>
      <p className="contact-identity">{profile.identity}</p>
      <p>Find my code and projects on GitHub.</p>
      <ul>
        {contacts.map((link) => (
          <li key={link.url}>
            <a
              href={link.url}
              target="_blank"
              rel="noreferrer"
              aria-label={
                "Open " + link.account + " on " + link.label + " in a new tab"
              }
            >
              <Github size={22} />
              <span>
                {link.label}
                <small>@{link.account}</small>
              </span>
              <ArrowUpRight size={18} />
            </a>
          </li>
        ))}
      </ul>
    </article>
  );
}
