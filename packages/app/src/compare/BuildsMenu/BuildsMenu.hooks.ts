import { type BuildTab, tabLabel } from '@/shell/buildTabs';
import { LEAST_COMPARED, MOST_COMPARED } from '@/shell/compared';

import type { BuildsMenuProps } from './BuildsMenu';

/** Why the builds that can't be ticked or unticked can't: six at most, two at least. */
const footOf = (count: number) => {
  if (count >= MOST_COMPARED) return { foot: 'Six builds at most' };
  if (count <= LEAST_COMPARED) return { foot: 'Two builds at least' };
  return {};
};

/** Every build by its tab label, ticked while compared, those that can't change disabled. */
export const useBuildsMenu = ({ builds, compared, onToggle }: BuildsMenuProps) => {
  const isCompared = (build: BuildTab) => compared.includes(build.id);
  const count = builds.filter(isCompared).length;
  const items = builds.map((build, index) => {
    const isChecked = isCompared(build);
    const isDisabled = isChecked ? count <= LEAST_COMPARED : count >= MOST_COMPARED;
    return { id: build.id, label: tabLabel(build, index), isChecked, isDisabled };
  });
  return {
    items,
    ...footOf(count),
    onAction: (id: string) => {
      const item = items.find((each) => each.id === id);
      if (item !== undefined && !item.isDisabled) onToggle(id, !item.isChecked);
    },
  };
};
