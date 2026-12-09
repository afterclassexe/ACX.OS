import { profile } from "../../content/profile";
import { ResourceCache } from "./cache";
import {
  GitHubError,
  type PublicProfile,
  type RepositoryPage,
  type GitHubData,
} from "./model";
import { publicProfile, repositoryPage } from "./normalize";
const origin = "https://api.github.com";
const user = origin + "/users/" + encodeURIComponent(profile.handle);
const repos = user + "/repos?per_page=30&sort=updated";
function retryAfter(value: string | null, now: number) {
  if (!value) return 0;
  const seconds = Number(value);
  return Number.isFinite(seconds)
    ? now + Math.max(0, seconds) * 1000
    : Date.parse(value) || 0;
}
export function createGitHubData(
  request: typeof fetch = fetch,
  now: () => number = Date.now,
): GitHubData {
  const profiles = new ResourceCache<PublicProfile>(now),
    pages = new ResourceCache<RepositoryPage>(now);
  let cooldown: GitHubError | undefined;
  async function read(url: string, signal: AbortSignal) {
    if (cooldown?.retryAt && now() < cooldown.retryAt) throw cooldown;
    const response = await request(url, {
      signal,
      credentials: "omit",
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2026-03-10",
      },
    });
    const headers = response.headers;
    const reset =
      headers.get("x-ratelimit-remaining") === "0"
        ? Number(headers.get("x-ratelimit-reset")) * 1000
        : 0;
    const retry = retryAfter(headers.get("retry-after"), now());
    const body: unknown = await response.json().catch(() => undefined);
    signal.throwIfAborted();
    const rateLimited =
      response.status === 429 ||
      (response.status === 403 &&
        (headers.get("x-ratelimit-remaining") === "0" ||
          retry > 0 ||
          /rate limit/i.test(
            String(
              body && typeof body === "object" && "message" in body
                ? body.message
                : "",
            ),
          )));
    if (rateLimited || reset > now()) {
      const deadline = Math.max(retry, reset);
      cooldown = new GitHubError(
        "rate",
        "GitHub request limit reached.",
        deadline > now() ? deadline : now() + 60_000,
      );
      if (rateLimited) throw cooldown;
    }
    if (!response.ok) {
      const error = new GitHubError(
        "unavailable",
        response.status === 404
          ? "This public GitHub resource is unavailable."
          : "GitHub could not serve this request.",
        retry > now() ? retry : undefined,
      );
      if (error.retryAt) cooldown = error;
      throw error;
    }
    return { body, headers };
  }
  return {
    profile: (options) =>
      profiles.read(
        user,
        async (signal) => publicProfile((await read(user, signal)).body),
        options,
      ),
    repositories: (options, next) => {
      const url = next ?? repos;
      const validated = new URL(url);
      if (
        validated.origin !== origin ||
        validated.username ||
        validated.password
      )
        return Promise.reject(
          new GitHubError("invalid", "GitHub returned an invalid page link."),
        );
      return pages.read(
        url,
        async (signal) => {
          const { body, headers } = await read(url, signal);
          return repositoryPage(body, headers.get("Link"));
        },
        options,
      );
    },
  };
}
export const githubData = createGitHubData();
