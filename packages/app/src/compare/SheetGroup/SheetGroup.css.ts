import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { paint } from '../CompareSheet/CompareSheet.css';

const rule = `1px solid ${theme.color.line.default}`;

/** A group's rows: closer set, ruled faintly, the first ruled as the results are. */
const rowCell = {
  padding: `calc(${theme.space[1]} + 2px) ${theme.space[5]}`,
  borderTop: `1px solid ${theme.color.line.subtle}`,
  textAlign: 'left',
  verticalAlign: 'top',
  selectors: { 'tr:nth-child(2) > &': { borderTopColor: theme.color.line.default } },
} as const;

/** A row's name, in the rail, on the raised ground. */
export const name = style({
  ...rowCell,
  fontWeight: theme.weight.regular,
  background: theme.color.surface.raised,
  color: theme.color.text.secondary,
});

export const value = style({ ...rowCell, borderLeft: rule, color: theme.color.text.primary });

/** A damage type's row, under its weapon's damage: smaller, and set closer. */
export const part = style({
  paddingBlock: `calc(${theme.space[1]} + 1px)`,
  fontSize: theme.size.sm,
});

/** Its name, set in under the damage's. */
export const partName = style({
  paddingInlineStart: `calc(${theme.space[8]} + ${theme.space[1]})`,
});

/** A group's heading row: on the raised ground, its fold button, its title in capitals, its note. */
export const groupHead = style({
  height: theme.control.md,
  padding: `0 ${theme.space[3]}`,
  borderTop: `1px solid ${theme.color.line.default}`,
  background: theme.color.surface.raised,
  textAlign: 'left',
});

export const groupParts = style({ display: 'flex', alignItems: 'center', gap: theme.space[3] });

export const groupTitle = style({ margin: 0, fontSize: 'inherit' });

export const caps = style({
  fontFamily: theme.font.display,
  fontSize: theme.size.base,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const groupNote = style({ color: theme.color.text.muted, fontSize: theme.size.md });

export const swatch = style({
  display: 'inline-block',
  width: theme.space[2],
  height: theme.space[2],
  marginInlineEnd: theme.space[2],
  borderRadius: theme.radius.sm,
  background: paint,
});

const stripes = `repeating-linear-gradient(135deg, ${paint} 0 2px, transparent 2px 5px)`;

export const hatched = style({ background: stripes });

/** A share: its number, then its bar beside it, the whole of the bar's track 200px at most. */
export const share = style({ display: 'flex', alignItems: 'center', gap: theme.space[2] });

export const shareText = style({
  flex: 'none',
  width: `calc(${theme.space[10]} + ${theme.space[2]})`,
});

export const track = style({ flex: 1, minWidth: 0, maxWidth: '200px' });

export const bar = style({
  display: 'block',
  height: '6px',
  borderRadius: `0 ${theme.radius.sm} ${theme.radius.sm} 0`,
  background: paint,
});
