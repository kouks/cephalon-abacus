import { DARK } from '@/theme/palette';
import { theme } from '@/theme/Theme.css';
import { tokens } from '@/theme/tokens';

export type FoundationsSection = 'colour' | 'rarity' | 'type' | 'space';

type Swatch = { readonly name: string; readonly value: string; readonly color: string };
type Group = { readonly name: string; readonly swatches: readonly Swatch[] };

const groupOf = <K extends string>(
  name: string,
  values: Record<K, string>,
  vars: Record<K, string>,
): Group => ({
  name,
  swatches: (Object.keys(values) as K[]).map((key) => ({
    name: key,
    value: values[key],
    color: vars[key],
  })),
});

const { color } = theme;

const GROUPS: readonly Group[] = [
  groupOf('Surface', DARK.surface, color.surface),
  groupOf('Line', DARK.line, color.line),
  groupOf('Text', DARK.text, color.text),
  groupOf('Accent', DARK.accent, color.accent),
  groupOf('Feedback', DARK.feedback, color.feedback),
  groupOf('Overlay', DARK.overlay, color.overlay),
  groupOf('Crit tier', DARK.crit, color.crit),
  groupOf('Status', DARK.status, color.status),
  groupOf('Build', DARK.build, color.build),
];

const RARITIES = Object.entries(color.rarity).map(([name, r]) => ({
  name,
  background: `${r.texture}, linear-gradient(165deg, ${r.from}, ${r.to})`,
  edge: r.edge,
  ink: r.ink,
  sub: r.sub,
}));

const SIZES = (Object.keys(tokens.size) as (keyof typeof tokens.size)[]).map((name) => ({
  name,
  value: tokens.size[name],
  size: theme.size[name],
}));

const SPACES = (Object.keys(tokens.space) as unknown as (keyof typeof tokens.space)[]).map(
  (name) => ({ name: String(name), value: tokens.space[name], size: theme.space[name] }),
);

/** The theme's tokens, laid out to be looked at. */
export const useFoundations = (section: FoundationsSection) => ({
  isColour: section === 'colour',
  isRarity: section === 'rarity',
  isType: section === 'type',
  isSpace: section === 'space',
  groups: GROUPS,
  rarities: RARITIES,
  sizes: SIZES,
  spaces: SPACES,
});
