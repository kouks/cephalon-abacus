/** A commit on main as the changelog reads it, from its squash-merged subject. */
export type Commit = {
  readonly type: string;
  readonly isBreaking: boolean;
  readonly summary: string;
  /** The pull request it was merged from: "(#520)" at the subject's end. */
  readonly pr: number | undefined;
};

const SUBJECT = /^([a-z]+)(?:\([^)]*\))?(!)?: (.+?)(?: \(#(\d+)\))?$/;

/** `feat(ABA-14)!: summary (#12)` as a commit, or undefined where it isn't a Conventional Commit. */
export const commitOf = (subject: string): Commit | undefined => {
  const [, type, bang, summary, pr] = SUBJECT.exec(subject.trim()) ?? [];
  if (type === undefined || summary === undefined) return undefined;
  return {
    type,
    isBreaking: bang !== undefined,
    summary,
    pr: pr === undefined ? undefined : Number(pr),
  };
};

/**
 * The version after `version`: a breaking change bumps the major (the minor while it is 0.x), a
 * feature the minor, anything else the patch.
 */
export const nextVersion = (version: string, commits: readonly Commit[]): string => {
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
  const isBreaking = commits.some((commit) => commit.isBreaking);
  if (isBreaking && major > 0) return `${String(major + 1)}.0.0`;
  if (isBreaking || commits.some(({ type }) => type === 'feat')) {
    return `${String(major)}.${String(minor + 1)}.0`;
  }
  return `${String(major)}.${String(minor)}.${String(patch + 1)}`;
};
