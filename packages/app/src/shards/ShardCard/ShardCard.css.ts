import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** A slot on the shelf: the crystal stands on a rule, its words under it. */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
});

/** As tall as a Tauforged crystal, which stands at its foot. */
export const stand = style({
  height: '112px',
  display: 'flex',
  alignItems: 'flex-end',
  color: theme.color.line.control,
});

export const crystal = style({ display: 'block', flex: 'none', width: '30px' });

export const rule = style({
  alignSelf: 'stretch',
  height: '1px',
  background: theme.color.line.strong,
});

export const value = style({
  marginTop: theme.space[2],
  fontFamily: theme.font.display,
  fontSize: theme.size.base,
  fontWeight: theme.weight.bold,
  lineHeight: theme.leading.snug,
});

export const bonus = style({
  marginTop: '2px',
  padding: `0 ${theme.space[2]}`,
  fontSize: theme.size.sm,
  lineHeight: 1.3,
  color: theme.color.text.secondary,
});

/** What more a shard says: Violet's Electricity for each shard. */
export const more = style([bonus, { fontSize: theme.size.xs, color: theme.color.text.muted }]);

/** An empty slot's words, under where its crystal would stand. */
export const empty = style([bonus, { marginTop: theme.space[2], color: theme.color.text.muted }]);

/** Each colour's crystal, by its parts. */
export const lit = styleVariants(theme.color.shard, ({ lit: fill }) => ({ fill }));
export const shade = styleVariants(theme.color.shard, ({ shade: fill }) => ({ fill }));
export const edge = styleVariants(theme.color.shard, ({ edge: stroke }) => ({ stroke }));
export const inner = styleVariants(theme.color.shard, ({ inner: stroke }) => ({ stroke }));
