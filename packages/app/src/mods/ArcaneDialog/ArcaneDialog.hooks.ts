import { useState } from 'react';
import type { Module } from '@abacus/data/schema/module';
import type { Key } from 'react-aria-components';

import { arcaneGroupsOf } from '../arcaneGroups';
import { maxRankOf } from '../pickable';
import type { ArcaneDialogProps } from './ArcaneDialog';

/** Why the list is empty: nothing has what was typed, or nothing fits besides the one on. */
const emptyOf = ({ weapon, inSlot }: ArcaneDialogProps, words: string) =>
  words === ''
    ? {
        title: 'Nothing fits',
        text: `No ${inSlot === undefined ? '' : 'other '}arcanes fit ${weapon.name}.`,
      }
    : { title: 'Nothing found', text: `No arcane’s name or text has "${words}".` };

/**
 * The arcanes that fit the weapon and aren't on, by what they give, and the search among them, which
 * starts empty each time. A pick or a removal closes the dialog.
 */
export const useArcaneDialog = (props: ArcaneDialogProps) => {
  const { weapon, onPick, onRemove, onOpenChange } = props;
  const [search, setSearch] = useState('');
  const words = search.trim();
  const groups = arcaneGroupsOf({ ...props, search });
  const handleOpenChange = (isOpen: boolean) => {
    setSearch('');
    onOpenChange(isOpen);
  };
  const pick = (mod: Module | undefined) => {
    if (mod === undefined) return;
    onPick(mod.id, maxRankOf(mod));
    handleOpenChange(false);
  };
  const listed = groups.flatMap(({ arcanes }) => arcanes);
  return {
    title: `Arcanes for ${weapon.name}`,
    empty: emptyOf(props, words),
    groups,
    inSlot: words === '' ? props.inSlot : undefined,
    search: {
      value: search,
      onChange: setSearch,
      onSubmit: () => {
        if (words !== '') pick(listed[0]);
      },
    },
    handleOpenChange,
    handleAction: (key: Key) => {
      pick(listed.find(({ id }) => id === key));
    },
    handleRemove: () => {
      onRemove();
      handleOpenChange(false);
    },
  };
};
