import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/**
 * A guide's page, or the guides', served whole with no script (ABA-651): its links take the focus
 * ring from the browser's `:focus-visible`, as React Aria isn't there to mark them.
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100vh',
  background: theme.color.surface.ground,
});

// Its parts span it, their own margins centring them rather than shrinking them.
globalStyle(`${page} > *`, { boxSizing: 'border-box', width: '100%' });

globalStyle(`${page} a:focus-visible`, {
  outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
  outlineOffset: theme.focus.offset,
});

/** The page's `h1`. */
export const title = style({
  margin: `${theme.space[2]} 0 0`,
  fontFamily: theme.font.display,
  fontWeight: theme.weight.semibold,
  fontSize: 'clamp(30px, 3vw, 42px)',
  lineHeight: 1.12,
  letterSpacing: '-0.01em',
  textWrap: 'balance',
});

/** Between the header and the footer, which it keeps at the foot of a short page. */
export const main = style({ flex: 1 });
