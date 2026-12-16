import type { Module } from '@abacus/data/schema/module';

const LIST = new Intl.ListFormat('en', { type: 'conjunction' });

const FOR_GOOD = "This can't be undone.";

/** The user's rivens as the manager lists them, by name, which starts with the weapon's. */
export const byName = (rivens: readonly Module[]): readonly Module[] =>
  [...rivens].sort((a, b) => a.name.localeCompare(b.name, 'en'));

/**
 * What deleting a riven does, named as the build tabs name the builds it is on: "It comes off
 * 2 builds: A · Felarx and C · Felarx crit. This can't be undone." (ABA-493).
 */
export const deletionText = (builds: readonly string[]) => {
  if (builds.length === 0) return FOR_GOOD;
  const count = builds.length === 1 ? '1 build' : `${String(builds.length)} builds`;
  return `It comes off ${count}: ${LIST.format(builds)}. ${FOR_GOOD}`;
};
