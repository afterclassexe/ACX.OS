import { GitHubError, type PublicProfile, type RepositoryPage } from "./model";
function invalid(): never {
  throw new GitHubError(
    "invalid",
    "GitHub returned unexpected data. Try again later.",
  );
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return invalid();
  return value as Record<string, unknown>;
}
function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value : undefined;
}
function count(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;
}
function link(value: unknown, hosts: string[]) {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      hosts.includes(url.hostname)
    )
      return url.href;
  } catch {
    /* Optional link is unavailable. */
  }
}
export function publicProfile(input: unknown): PublicProfile {
  const raw = record(input);
  return {
    login: text(raw.login) ?? invalid(),
    avatar: link(raw.avatar_url, [
      "avatars.githubusercontent.com",
      "github.com",
    ]),
    repositories: count(raw.public_repos),
    followers: count(raw.followers),
    following: count(raw.following),
  };
}
export function repositoryPage(
  input: unknown,
  header: string | null,
): RepositoryPage {
  if (!Array.isArray(input)) return invalid();
  const items = input.map((item) => {
    const raw = record(item);
    const updated = text(raw.updated_at);
    return {
      id: count(raw.id) ?? invalid(),
      name: text(raw.name) ?? invalid(),
      url: link(raw.html_url, ["github.com"]),
      description: text(raw.description),
      language: text(raw.language),
      stars: count(raw.stargazers_count),
      forks: count(raw.forks_count),
      updated:
        updated && Number.isFinite(Date.parse(updated)) ? updated : undefined,
    };
  });
  const match = header?.match(/<([^>]+)>\s*;\s*rel="next"/i);
  return {
    items,
    next: match ? (link(match[1], ["api.github.com"]) ?? invalid()) : undefined,
  };
}
