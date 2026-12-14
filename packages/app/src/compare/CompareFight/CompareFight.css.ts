import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { paint } from '../CompareSheet/CompareSheet.css';

const rule = `1px solid ${theme.color.line.default}`;

/** The rail's cell of a graph: its title, what it shows, and the legend. */
export const rail = style({
  padding: `${theme.space[3]} ${theme.space[5]}`,
  borderTop: rule,
  background: theme.color.surface.raised,
  textAlign: 'left',
  verticalAlign: 'top',
  fontWeight: theme.weight.regular,
});

export const title = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  lineHeight: theme.space[5],
  textTransform: 'uppercase',
  color: theme.color.text.secondary,
});

export const subtitle = style({
  display: 'block',
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  lineHeight: theme.space[4],
});

export const legend = style({
  display: 'grid',
  gap: theme.space[1],
  margin: `${theme.space[2]} 0 0`,
  padding: 0,
  listStyle: 'none',
  fontSize: theme.size.sm,
  color: theme.color.text.secondary,
});

export const key = style({ display: 'flex', alignItems: 'center', gap: theme.space[2] });

export const swatch = style({
  flex: 'none',
  width: '14px',
  height: '3px',
  borderRadius: theme.radius.sm,
  background: paint,
});

/** A graph's cell, room on its right for the health's ticks. */
export const plotCell = style({
  padding: `${theme.space[3]} 64px ${theme.space[3]} ${theme.space[5]}`,
  borderTop: rule,
  borderLeft: rule,
});

export const axisCell = style([plotCell, { paddingBlock: 0, borderTop: 'none' }]);

export const axis = style({ position: 'relative', height: '28px' });

export const timeTick = style({ top: theme.space[2] });

/** Out of date, where the toolbar's own tag isn't in view (ABA-321). */
export const narrowOnly = style({
  marginTop: theme.space[2],
  '@media': { 'screen and (min-width: 60rem)': { display: 'none' } },
});
