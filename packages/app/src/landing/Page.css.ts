import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** The page's width, and the room either side of it, on a phone and on a wide screen alike. */
export const container = style({
  boxSizing: 'border-box',
  maxWidth: '1440px',
  margin: '0 auto',
  paddingInline: `clamp(${theme.space[5]}, 2.8vw, ${theme.space[10]})`,
});

/** A section's title. */
export const heading = style({
  margin: 0,
  fontFamily: theme.font.display,
  fontWeight: theme.weight.semibold,
  fontSize: `clamp(30px, 2.8vw, ${theme.size.hero})`,
  lineHeight: 1.1,
});

/** A paragraph that leads a section. */
export const lead = style({
  maxWidth: '520px',
  margin: `${theme.space[5]} 0 0`,
  fontSize: theme.size.lg,
  lineHeight: 1.5,
});

/** Text and a picture side by side, the picture wider, one over the other where they don't fit. */
export const split = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `28px calc(${theme.space[10]} + ${theme.space[4]})`,
});

export const text = style({ flex: '1 1 380px', minWidth: 0 });

export const picture = style({ flex: '1.4 1 520px', minWidth: 0 });

/** A picture's frame: a panel of the app, as the app draws it. */
export const frame = style({
  boxSizing: 'border-box',
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.panel,
  overflow: 'hidden',
});
