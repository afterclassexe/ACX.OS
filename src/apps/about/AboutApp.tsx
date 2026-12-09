import { ArrowUpRight } from "lucide-react";
import { profile } from "../../content/profile";
export default function AboutApp() {
  return (
    <article className="profile">
      <p className="eyebrow">Developer profile</p>
      <h2>
        {profile.name}
        <span>.</span>
      </h2>
      <p className="profile-id">@{profile.handle}</p>
      <p>{profile.identity}</p>
      <h3>{profile.philosophy}</h3>
      <blockquote>{profile.quote}</blockquote>
      <a
        className="profile-link"
        href={profile.github}
        target="_blank"
        rel="noreferrer"
      >
        GitHub profile <ArrowUpRight size={16} />
      </a>
    </article>
  );
}
