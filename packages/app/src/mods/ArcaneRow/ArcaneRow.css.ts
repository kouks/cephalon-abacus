import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { accent, sub } from '../ModCard/ModCard.css';

const row = style({
  flex: 1,
  display: 'flex',
  alignItems: 'flex-start',
  gap: theme.space[3],
  minWidth: 0,
});

/** What sets it off is in its rarity's ink, as on its card. */
export const rows = styleVariants(theme.color.rarity, (r) => [
  row,
  { vars: { [sub]: theme.color.text.secondary, [accent]: r.onPanel } },
]);

export const text = style({ flex: 1, minWidth: 0 });

export const name = style({
  display: 'block',
  fontFamily: theme.font.display,
  fontSize: theme.size.base,
  fontWeight: theme.weight.semibold,
  lineHeight: theme.leading.tight,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});
