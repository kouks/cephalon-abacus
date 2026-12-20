import type { Build } from './builds';

/**
 * The build without the switches set on what is no longer in it (ABA-631): an arcane's stacks stay
 * once it is off, and the engine warns of them, but no row shows them. Itself where it has none.
 * shortcut: no set bonus or mission modifier has a switch; keep theirs too once one does.
 */
export const withOwnSwitches = (build: Build): Build => {
  const { weaponId, evolutions = [], modules, conditionals } = build.build;
  const sources = new Set([weaponId, ...evolutions, ...modules.map(({ moduleId }) => moduleId)]);
  const overrides = conditionals.overrides.filter(({ sourceId }) => sources.has(sourceId));
  if (overrides.length === conditionals.overrides.length) return build;
  return { ...build, build: { ...build.build, conditionals: { ...conditionals, overrides } } };
};
