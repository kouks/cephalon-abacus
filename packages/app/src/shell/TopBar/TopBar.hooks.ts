import type { TopBarProps } from './TopBar';

/** The version as players know it: "Update 44 · 44.1.4.1". */
export const useTopBar = ({ gameVersion }: TopBarProps) => ({
  version: `Update ${gameVersion.split('.')[0] ?? gameVersion} · ${gameVersion}`,
});
