import type { ReactNode } from 'react';

/** An option of a Select or ComboBox. */
export type Option = {
  readonly id: string;
  readonly label: string;
  /** A mark before its label, which the label names, so screen readers skip it: a polarity's. */
  readonly icon?: ReactNode;
  /** A short tag after it: a rarity, a slot, "Riven". */
  readonly badge?: string;
  /** The heading it is listed under. Options with none come first. */
  readonly section?: string;
  /** More words a ComboBox finds it by, unseen: a weapon's classes. */
  readonly keywords?: string;
};

export type OptionSection<T = Option> = { readonly name?: string; readonly options: readonly T[] };

/** Options under their sections, each section where its first option is: a menu's items too. */
export const sectionsOf = <T extends Pick<Option, 'section'>>(
  options: readonly T[],
): readonly OptionSection<T>[] => {
  const sections = new Map<string | undefined, T[]>();
  for (const option of options) {
    const section = sections.get(option.section) ?? [];
    section.push(option);
    sections.set(option.section, section);
  }
  const loose = sections.get(undefined) ?? [];
  sections.delete(undefined);
  const named = [...sections].map(([name, list]) => ({
    ...(name !== undefined && { name }),
    options: list,
  }));
  return loose.length > 0 ? [{ options: loose }, ...named] : named;
};
