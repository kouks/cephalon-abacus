import type { TopBarProps } from './TopBar';

/** The version as players know it: "Update 44 · 44.1.4.1", and the element the name is. */
export const useTopBar = ({ gameVersion, isTitle = true }: TopBarProps) => ({
  version: `Update ${gameVersion.split('.')[0] ?? gameVersion} · ${gameVersion}`,
  Name: isTitle ? ('h1' as const) : ('p' as const),
});
