import { useState } from "react";
import {
  BookMarked,
  ExternalLink,
  GitFork,
  Github,
  RefreshCw,
  Search,
  Star,
} from "lucide-react";
import { profile as identity } from "../../content/profile";
import type { GitHubError, Repository } from "../../integrations/github/model";
import { useGitHubMonitor } from "./useGitHubMonitor";
import "./monitor.css";
function Problem({ error, stale }: { error: GitHubError; stale: boolean }) {
  return (
    <p className="gh-issue" role="status">
      {error.message} {stale && "Cached data may be stale. "}
      {error.retryAt && (
        <>Retry after {new Date(error.retryAt).toLocaleTimeString()}.</>
      )}
    </p>
  );
}
function RepositoryRow({ item }: { item: Repository }) {
  return (
    <li className="gh-repo">
      <div className="gh-repo-title">
        <BookMarked size={16} aria-hidden="true" />
        {item.url ? (
          <a href={item.url} target="_blank" rel="noreferrer">
            {item.name}
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        ) : (
          <strong>{item.name}</strong>
        )}
      </div>
      {item.description && <p>{item.description}</p>}
      <div className="gh-meta">
        {item.language && <span>{item.language}</span>}
        {item.stars !== undefined && (
          <span>
            <Star size={13} aria-hidden="true" />
            {item.stars} stars
          </span>
        )}
        {item.forks !== undefined && (
          <span>
            <GitFork size={13} aria-hidden="true" />
            {item.forks} forks
          </span>
        )}
        {item.updated && (
          <time dateTime={item.updated}>
            Updated {new Date(item.updated).toLocaleDateString()}
          </time>
        )}
      </div>
    </li>
  );
}
export default function GitHubMonitor() {
  const { profile, pages, profileError, repoError, busy, blocked, load } =
    useGitHubMonitor();
  const [query, setQuery] = useState(""),
    [sort, setSort] = useState("updated");
  const byId = new Map(
    pages.flatMap((page) =>
      page.value.items.map((repo) => [repo.id, repo] as const),
    ),
  );
  const search = query.trim().toLowerCase();
  const items = Array.from(byId.values())
    .filter((repo) =>
      [repo.name, repo.description, repo.language].some((value) =>
        value?.toLowerCase().includes(search),
      ),
    )
    .sort((a, b) => {
      if (sort === "stars")
        return (
          (b.stars ?? -1) - (a.stars ?? -1) || a.name.localeCompare(b.name)
        );
      if (sort === "name") return a.name.localeCompare(b.name);
      return (
        (b.updated ? Date.parse(b.updated) : 0) -
          (a.updated ? Date.parse(a.updated) : 0) ||
        a.name.localeCompare(b.name)
      );
    });
  const data = profile?.value;
  const last = pages.at(-1);
  const stats = [
    ["Repositories", data?.repositories],
    ["Followers", data?.followers],
    ["Following", data?.following],
  ] as const;
  return (
    <article className="gh-monitor">
      <header className="gh-header">
        <div className="gh-avatar">
          {data?.avatar ? (
            <img src={data.avatar} width="48" height="48" alt="" />
          ) : (
            <Github size={26} aria-hidden="true" />
          )}
        </div>
        <div className="gh-account">
          <p>Public GitHub profile</p>
          <h2>
            <a href={identity.github} target="_blank" rel="noreferrer">
              {data?.login ?? identity.handle}
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </h2>
        </div>
        <button
          type="button"
          className="gh-refresh"
          disabled={busy || blocked}
          onClick={() => void load(true)}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Refresh
        </button>
      </header>
      {data && (
        <dl className="gh-stats">
          {stats.map(
            ([label, value]) =>
              value !== undefined && (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ),
          )}
        </dl>
      )}
      {profileError && <Problem error={profileError} stale={!!profile} />}
      <section className="gh-repositories" aria-label="Public repositories">
        <div className="gh-list-head">
          <h3>Public repositories</h3>
          {pages.length > 0 && <small>{byId.size} loaded</small>}
        </div>
        <div className="gh-toolbar">
          <label>
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search repositories"
              placeholder="Search loaded repositories"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Sort repositories"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="updated">Recently updated</option>
            <option value="name">Name A–Z</option>
            <option value="stars">Most stars</option>
          </select>
        </div>
        {repoError && <Problem error={repoError} stale={pages.length > 0} />}
        {busy && (
          <p role="status" className="gh-note">
            Loading GitHub data…
          </p>
        )}
        {pages.length > 0 &&
          (items.length ? (
            <ul>
              {items.map((item) => (
                <RepositoryRow key={item.id} item={item} />
              ))}
            </ul>
          ) : (
            <p className="gh-note">
              {byId.size
                ? "No loaded repositories match your search."
                : "No public repositories returned."}
            </p>
          ))}
        {last?.value.next && (
          <button
            type="button"
            className="gh-more"
            disabled={busy || blocked}
            onClick={() => void load(false, last.value.next)}
          >
            Load more repositories
          </button>
        )}
        {pages.length > 0 && (
          <p className="gh-note">
            {pages.some((page) => page.cached) ? "Cached · " : ""}Last checked{" "}
            {new Date(pages[0].time).toLocaleString()}
          </p>
        )}
      </section>
    </article>
  );
}
