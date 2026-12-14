import type { BuildTab } from '@/shell/buildTabs';
import { Icon } from '@/ui/Icon/Icon';
import { Menu } from '@/ui/Menu/Menu';

import { useBuildsMenu } from './BuildsMenu.hooks';

export type BuildsMenuProps = {
  /** Every build, in tab order. */
  readonly builds: readonly BuildTab[];
  /** The ids of the builds compared. */
  readonly compared: readonly string[];
  readonly onToggle: (id: string, isCompared: boolean) => void;
};

/** Which builds the Compare tab compares, ticked, six at most and two at least (ABA-405). */
export const BuildsMenu = (props: BuildsMenuProps) => {
  const menu = useBuildsMenu(props);
  return (
    <Menu
      trigger={{
        variant: 'secondary',
        size: 'sm',
        children: (
          <>
            Builds
            <Icon name="chevronDown" />
          </>
        ),
      }}
      {...menu}
    />
  );
};
