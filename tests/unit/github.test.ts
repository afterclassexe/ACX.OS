import { describe, expect, it, vi } from "vitest";
import { createGitHubData } from "../../src/integrations/github/client";
import { FRESH_MS } from "../../src/integrations/github/cache";
import {
  repositoryPage,
  publicProfile,
} from "../../src/integrations/github/normalize";
const signal = () => new AbortController().signal;
const body = (data: unknown, status = 200, headers?: HeadersInit) =>
  new Response(JSON.stringify(data), { status, headers });
const profile = {
  login: "afterclassexe",
  followers: 0,
  public_repos: 2,
  avatar_url: "https://avatars.githubusercontent.com/u/123",
};
const repo = {
  id: 2,
  name: "Sample",
  html_url: "https://github.com/afterclassexe/Sample",
  description: "<b>repo</b>",
  language: "TypeScript",
  stargazers_count: 0,
  forks_count: 2,
  updated_at: "2026-01-01T01:00:00Z",
};
const next =
  "https://api.github.com/users/afterclassexe/repos?per_page=30&sort=updated&page=2";
describe("public GitHub data", () => {
  it("normalizes available fields and keeps optional or invalid values absent", () => {
    expect(publicProfile(profile)).toMatchObject({
      login: "afterclassexe",
      followers: 0,
      repositories: 2,
      following: undefined,
      avatar: profile.avatar_url,
    });
    expect(repositoryPage([repo], null).items[0]).toMatchObject({
      description: "<b>repo</b>",
      stars: 0,
      forks: 2,
      updated: repo.updated_at,
    });
    expect(
      repositoryPage(
        [
          {
            id: 1,
            name: "Minimal",
            html_url: "javascript:example",
            updated_at: "bad",
            stargazers_count: -1,
          },
        ],
        null,
      ).items[0],
    ).toMatchObject({
      url: undefined,
      stars: undefined,
      updated: undefined,
      language: undefined,
    });
  });
  it("distinguishes valid empty collections from malformed payloads", () => {
    expect(repositoryPage([], null).items).toEqual([]);
    for (const input of [{}, [null], [{ id: 1 }]])
      expect(() => repositoryPage(input, null)).toThrow("unexpected");
    expect(() => publicProfile({})).toThrow("unexpected");
  });
  it("uses public requests and shares concurrent work with separate consumers", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(body(profile));
    const api = createGitHubData(request);
    const [a, b] = await Promise.all([
      api.profile({ signal: signal() }),
      api.profile({ signal: signal() }),
    ]);
    expect(a).toEqual(b);
    expect(request).toHaveBeenCalledTimes(1);
    const options = request.mock.calls[0][1];
    expect(options?.credentials).toBe("omit");
    expect(new Headers(options?.headers).has("authorization")).toBe(false);
  });
  it("caches for five minutes and allows an explicit refresh", async () => {
    let time = 100;
    const request = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => body(profile));
    const api = createGitHubData(request, () => time);
    await api.profile({ signal: signal() });
    time += FRESH_MS - 1;
    expect((await api.profile({ signal: signal() })).cached).toBe(true);
    time += 1;
    expect((await api.profile({ signal: signal() })).cached).toBe(false);
    await api.profile({ signal: signal(), force: true });
    expect(request).toHaveBeenCalledTimes(3);
  });
  it("follows next on demand and rejects external page links", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        body([repo], 200, { Link: "<" + next + '>; rel="next"' }),
      )
      .mockResolvedValueOnce(body([]));
    const api = createGitHubData(request);
    const page = await api.repositories({ signal: signal() });
    expect(request).toHaveBeenCalledTimes(1);
    expect(page.value.next).toBe(next);
    expect(
      (await api.repositories({ signal: signal() }, page.value.next)).value
        .next,
    ).toBeUndefined();
    expect(request.mock.calls[1][0]).toBe(next);
    await expect(
      api.repositories({ signal: signal() }, "https://example.org"),
    ).rejects.toMatchObject({ kind: "invalid" });
  });
  it("classifies network failures and retains the last successful value after refresh failure", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError())
      .mockResolvedValueOnce(body([repo]))
      .mockResolvedValueOnce(body({}, 503));
    const api = createGitHubData(request);
    await expect(api.repositories({ signal: signal() })).rejects.toMatchObject({
      kind: "offline",
    });
    const ok = await api.repositories({ signal: signal() });
    const stale = await api.repositories({ signal: signal(), force: true });
    expect(stale).toMatchObject({
      value: ok.value,
      time: ok.time,
      cached: true,
      warning: { kind: "unavailable" },
    });
  });
  it("preserves cached data on a malformed refresh", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(body([repo]))
      .mockResolvedValueOnce(body({}));
    const api = createGitHubData(request);
    await api.repositories({ signal: signal() });
    expect(
      (await api.repositories({ signal: signal(), force: true })).warning?.kind,
    ).toBe("invalid");
  });
  it("applies Retry-After and exhausted primary reset across resources, then permits manual retry", async () => {
    let now = 1000;
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        body({}, 429, {
          "Retry-After": "3",
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": "10",
        }),
      )
      .mockResolvedValueOnce(body([]));
    const api = createGitHubData(request, () => now);
    await expect(api.profile({ signal: signal() })).rejects.toMatchObject({
      kind: "rate",
      retryAt: 10000,
    });
    now = 9999;
    await expect(
      api.repositories({ signal: signal(), force: true }),
    ).rejects.toMatchObject({ kind: "rate" });
    expect(request).toHaveBeenCalledTimes(1);
    now = 10001;
    expect((await api.repositories({ signal: signal() })).value.items).toEqual(
      [],
    );
  });
  it("uses the documented secondary delay for a rate-limit 403 without timing headers", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(body({ message: "secondary rate limit" }, 403));
    await expect(
      createGitHubData(request, () => 1000).profile({ signal: signal() }),
    ).rejects.toMatchObject({ kind: "rate", retryAt: 61000 });
  });
  it("honors an exhausted budget on a successful response", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      body(profile, 200, {
        "x-ratelimit-remaining": "0",
        "x-ratelimit-reset": "30",
      }),
    );
    const api = createGitHubData(request, () => 1000);
    await api.profile({ signal: signal() });
    await expect(api.repositories({ signal: signal() })).rejects.toMatchObject({
      kind: "rate",
      retryAt: 30000,
    });
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("aborts a shared request only after its last interested consumer leaves", async () => {
    let active: AbortSignal | undefined;
    const request = vi.fn<typeof fetch>().mockImplementation(
      (_url, init) =>
        new Promise((_ok, failed) => {
          active = init!.signal!;
          active.addEventListener("abort", () => failed(active?.reason), {
            once: true,
          });
        }),
    );
    const api = createGitHubData(request);
    const a = new AbortController(),
      b = new AbortController();
    const reads = [
      api.profile({ signal: a.signal }),
      api.profile({ signal: b.signal }),
    ];
    await Promise.resolve();
    a.abort();
    await expect(reads[0]).rejects.toMatchObject({ name: "AbortError" });
    expect(active?.aborted).toBe(false);
    b.abort();
    await expect(reads[1]).rejects.toMatchObject({ name: "AbortError" });
    expect(active?.aborted).toBe(true);
  });
});
