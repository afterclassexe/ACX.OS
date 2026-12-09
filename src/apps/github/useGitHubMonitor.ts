import { useEffect, useRef, useState } from "react";
import { githubData } from "../../integrations/github/client";
import {
  failure,
  type GitHubData,
  type GitHubError,
  type PublicProfile,
  type RepositoryPage,
  type Result,
} from "../../integrations/github/model";
import { notify } from "../../notifications/store";
import { useDesktopStore } from "../../state/desktopStore";
import { activeId } from "../../windows/engine";
export function useGitHubMonitor(source: GitHubData = githubData) {
  const visible = useDesktopStore(
    (s) =>
      !!s.session.windows.github &&
      !s.session.windows.github.minimized &&
      (!s.compact || activeId(s.session) === "github"),
  );
  const [profile, setProfile] = useState<Result<PublicProfile>>();
  const [pages, setPages] = useState<Result<RepositoryPage>[]>([]);
  const [profileError, setProfileError] = useState<GitHubError>();
  const [repoError, setRepoError] = useState<GitHubError>();
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  async function load(force: boolean, next?: string) {
    controller.current?.abort();
    const job = new AbortController();
    controller.current = job;
    const options = { force, signal: job.signal };
    setBusy(true);
    let success = true;
    if (!next) {
      try {
        const result = await source.profile(options);
        if (job.signal.aborted) return;
        setProfile(result);
        setProfileError(result.warning);
        success = !result.warning;
      } catch (error) {
        if (job.signal.aborted) return;
        setProfileError(failure(error));
        success = false;
      }
    }
    try {
      const result = await source.repositories(options, next);
      if (job.signal.aborted) return;
      setPages((prev) =>
        next
          ? [...prev, result]
          : prev[0]?.value === result.value
            ? [result, ...prev.slice(1)]
            : [result],
      );
      setRepoError(result.warning);
      success = success && !result.warning;
    } catch (error) {
      if (job.signal.aborted) return;
      setRepoError(failure(error));
      success = false;
    }
    if (job.signal.aborted) return;
    setBusy(false);
    if (force && success) notify("GitHub data refreshed.");
  }
  useEffect(() => {
    if (visible) void load(false);
    return () => controller.current?.abort();
  }, [visible, source]);
  const retryAt = Math.max(profileError?.retryAt ?? 0, repoError?.retryAt ?? 0);
  const [, tick] = useState(0);
  const wait = retryAt - Date.now();
  useEffect(() => {
    if (visible && wait > 0) {
      const timer = window.setTimeout(
        () => tick((n) => n + 1),
        Math.min(wait + 20, 2_147_483_647),
      );
      return () => clearTimeout(timer);
    }
  }, [visible, retryAt, wait]);
  return {
    profile,
    pages,
    profileError,
    repoError,
    busy,
    blocked: wait > 0,
    load,
  };
}
