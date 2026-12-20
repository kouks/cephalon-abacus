import { useId, useState } from 'react';

import type { Module } from '@abacus/data/schema/module';

import { defined } from '@/ui/props';

import { BUFF_GROUPS, groupOf, isBuffFor, rowsOf } from '../buffGroups';
import { givesOf, weaponTagsOf } from '../buffs';
import type { BuffPickerProps } from './BuffPicker';

const ALL = 'all';

const NAMES = new Intl.ListFormat('en-GB', { type: 'conjunction' });

/** Each group with how many of its buffs are in the fight, where any are, after All. */
const railOf = (listed: readonly Module[], added: readonly string[]) => {
  const inFight = listed.filter(({ id }) => added.includes(id));
  const countOf = (group: string) =>
    inFight.filter((module) => group === ALL || groupOf(module) === group).length;
  return [{ id: ALL, name: 'All' }, ...BUFF_GROUPS].map(({ id, name }) => {
    const count = countOf(id);
    return { id, label: name, ...(count > 0 && { count }) };
  });
};

/** A buff's checkbox, saying what it gives at 100% strength; "or" before the second of a choice. */
const boxOf = ({ added, weapon, onChange }: BuffPickerProps, module: Module, index: number) => {
  const gives = givesOf(module, 1, { tags: weaponTagsOf(weapon) });
  return {
    id: module.id,
    label: module.name,
    ...defined({ detail: gives === '' ? undefined : gives, lead: index > 0 ? 'or' : undefined }),
    isSelected: added.includes(module.id),
    onChange: (isAdded: boolean) => {
      onChange(module.id, isAdded);
    },
  };
};

/** The groups shown, each its rows: a buff, or the buffs of which only one can be in the fight. */
const sectionsOf = (props: BuffPickerProps, found: readonly Module[], shown: string) =>
  BUFF_GROUPS.filter(({ id }) => shown === ALL || id === shown)
    .map(({ id, name }) => ({
      id,
      name,
      rows: rowsOf(found.filter((module) => groupOf(module) === id)).map((members) => ({
        key: members.map((module) => module.id).join(' '),
        label: `One of ${NAMES.format(members.map((module) => module.name))}`,
        boxes: members.map((module, index) => boxOf(props, module, index)),
      })),
    }))
    .filter(({ rows }) => rows.length > 0);

/**
 * The groups, and the buffs that reach the weapon in the group picked, by name; a search finds them
 * in every group.
 */
export const useBuffPicker = (props: BuffPickerProps) => {
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState(ALL);
  const baseId = useId();
  const words = search.trim().toLowerCase();
  const listed = props.modules
    .filter(isBuffFor(props.weapon))
    .sort((a, b) => a.name.localeCompare(b.name));
  const found = listed.filter(({ name }) => name.toLowerCase().includes(words));
  return {
    rail: { options: railOf(listed, props.added), value: group, onChange: setGroup },
    search,
    handleSearch: setSearch,
    sections: sectionsOf(props, found, words === '' ? group : ALL).map((section) => ({
      ...section,
      headingId: `${baseId}-${section.id}`,
    })),
    emptyText: words === '' ? 'None of them reaches this weapon.' : `None is called "${search}".`,
  };
};
