import type { TopBarProps } from './TopBar';

/**
 * The version as players know it: "Update 45 · 45.0.5.1", the element the name is, and Rivens,
 * which opens the riven manager.
 */
export const useTopBar = ({ gameVersion, isTitle = true, rivens }: TopBarProps) => ({
  version: `Update ${gameVersion.split('.')[0] ?? gameVersion} · ${gameVersion}`,
  Name: isTitle ? ('h1' as const) : ('p' as const),
  handleRivens: () => {
    rivens.onOpenChange(true);
  },
});
