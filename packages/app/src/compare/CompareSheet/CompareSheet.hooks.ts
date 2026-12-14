import { useId, useState } from 'react';

import { assignInlineVars } from '@vanilla-extract/dynamic';

import { buildColour } from '../buildColours';
import { type GroupId, groupsOf, shownOf } from '../groups';
import { resultRowsOf } from '../sheet';
import type { CompareSheetProps } from './CompareSheet';
import { leastWidth, paint } from './CompareSheet.css';

/** The rail's width and each build's, under which the sheet scrolls sideways in its box. */
const RAIL_PX = 240;
const BUILD_PX = 220;

const nameOf = ({ letter, weapon, label }: CompareSheetProps['builds'][number]) =>
  [`${letter} · ${weapon}`, ...(label === undefined ? [] : [label])].join(' · ');

/** The sheet's heads, results and groups, which groups are folded, and "Only what differs". */
export const useCompareSheet = ({ builds, baseline, onBaseline, onOpen }: CompareSheetProps) => {
  const [isOnlyDiffering, setOnlyDiffering] = useState(true);
  const [folded, setFolded] = useState<ReadonlySet<GroupId>>(new Set());
  const radios = useId();
  const base = builds.find(({ id }) => id === baseline);
  return {
    style: assignInlineVars({ [leastWidth]: `${String(RAIL_PX + BUILD_PX * builds.length)}px` }),
    heads: builds.map((build) => ({
      ...build,
      name: nameOf(build),
      style: assignInlineVars({ [paint]: buildColour(build.colour) }),
      radio: {
        name: radios,
        isChecked: build.id === baseline,
        onChange: () => onBaseline(build.id),
      },
      onOpen: () => onOpen(build.id),
    })),
    baselineName: base === undefined ? '' : nameOf(base),
    results: resultRowsOf(builds, baseline),
    differing: { isSelected: isOnlyDiffering, onChange: setOnlyDiffering },
    groups: groupsOf(builds).map((group) => ({
      ...group,
      ...shownOf(group, isOnlyDiffering),
      isOpen: !folded.has(group.id),
      onFold: () => {
        const next = new Set(folded);
        if (!next.delete(group.id)) next.add(group.id);
        setFolded(next);
      },
    })),
    paintOf: (color: string) => assignInlineVars({ [paint]: color }),
  };
};
