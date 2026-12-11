import { globalStyle, style } from '@vanilla-extract/css';

import { LABEL } from '@/graphs/PlotFrame/PlotFrame.css';
import { theme } from '@/theme/Theme.css';

/** The graph stack's label column, then the pellets and the summary in the rest, on the raised ground. */
export const panel = style({
  display: 'grid',
  gridTemplateColumns: `${LABEL} minmax(0, 1fr)`,
  background: theme.color.surface.raised,
});

export const label = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  paddingRight: theme.space[2],
});

export const head = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
});

export const title = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.semibold,
  letterSpacing: theme.tracking.caps,
  textTransform: 'uppercase',
});

export const where = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });

export const steps = style({ display: 'flex', gap: theme.space[1] });

export const body = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: theme.space[6],
});

export const pellets = style({ flex: '3 1 30rem', minWidth: 0 });

export const summary = style({
  flex: '1 1 18rem',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: theme.space[2],
});

export const total = style({ margin: 0, color: theme.color.text.secondary });

globalStyle(`${total} strong`, {
  color: theme.color.text.primary,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
});

export const parts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  alignSelf: 'stretch',
});

export const bar = style({
  display: 'flex',
  gap: '1px',
  height: theme.space[2],
  borderRadius: theme.radius.sm,
  overflow: 'hidden',
});

export const legend = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: `${theme.space[1]} ${theme.space[3]}`,
  margin: 0,
  padding: 0,
  listStyle: 'none',
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

export const swatch = style({
  display: 'inline-block',
  width: theme.space[2],
  height: theme.space[2],
  marginInlineEnd: theme.space[1],
  borderRadius: theme.radius.sm,
});

export const amount = style({ color: theme.color.text.primary });

export const dots = style({
  margin: 0,
  padding: 0,
  listStyle: 'none',
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
});

export const detail = style({ color: theme.color.text.muted });
