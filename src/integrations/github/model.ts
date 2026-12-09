export interface PublicProfile {
  login: string;
  avatar?: string;
  repositories?: number;
  followers?: number;
  following?: number;
}
export interface Repository {
  id: number;
  name: string;
  url?: string;
  description?: string;
  language?: string;
  stars?: number;
  forks?: number;
  updated?: string;
}
export interface RepositoryPage {
  items: Repository[];
  next?: string;
}
export type FailureKind = "offline" | "rate" | "unavailable" | "invalid";
export class GitHubError extends Error {
  constructor(
    public readonly kind: FailureKind,
    message: string,
    public readonly retryAt?: number,
  ) {
    super(message);
    this.name = "GitHubError";
  }
}
export interface Result<T> {
  value: T;
  time: number;
  cached: boolean;
  warning?: GitHubError;
}
export interface ReadOptions {
  signal: AbortSignal;
  force?: boolean;
}
export interface GitHubData {
  profile(options: ReadOptions): Promise<Result<PublicProfile>>;
  repositories(
    options: ReadOptions,
    next?: string,
  ): Promise<Result<RepositoryPage>>;
}
export function failure(error: unknown) {
  return error instanceof GitHubError
    ? error
    : new GitHubError(
        "offline",
        "GitHub could not be reached. Check your connection and try again.",
      );
}
