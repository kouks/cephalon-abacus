/** A Tennokai opportunity's chance a swing, and its seconds (the wiki's Melee page, Tennokai). */
const TENNOKAI = { chance: 0.15, window: 2 };

/** Tennokai's rules, where the build enables it (BIBLE §12). */
export type Tennokai = {
  /** The chance a swing that lands opens an opportunity. */
  readonly chance: number;
  /** The seconds an opportunity is up. */
  readonly window: number;
  /** An opportunity every so many swings that land, in place of the chance: Discipline's Merit. */
  readonly every?: number;
};

/** Tennokai's rules, if a module enables it: Dreamer's Wrath's +50% makes 15% into 22.5%. */
export const tennokaiOf = (
  modded: (bucket: string, base: number) => number,
): Tennokai | undefined => {
  if (modded('tennokai.enabled', 0) <= 0) return undefined;
  const every = modded('tennokai.every', 0);
  return {
    chance: modded('tennokai.chance', TENNOKAI.chance),
    window: modded('tennokai.window', TENNOKAI.window),
    ...(every > 0 ? { every } : {}),
  };
};
