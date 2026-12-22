import { style } from '@vanilla-extract/css';

import { container } from '@/landing/Page.css';
import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';

/** The article in a column of 720px, centred with its sections beside it, under it the guides. */
export const columns = style([
  container,
  {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: '0 80px',
    paddingTop: theme.space[4],
    paddingBottom: '96px',
  },
]);

export const article = style({ flex: '999 1 560px', minWidth: 0, maxWidth: '720px' });

export const back = style([
  focusRing,
  {
    display: 'inline-flex',
    alignItems: 'center',
    gap: theme.space[1],
    minHeight: theme.control.lg,
    color: theme.color.text.secondary,
    fontSize: '16px',
    textUnderlineOffset: '3px',
    selectors: { '&:hover': { color: theme.color.text.primary } },
  },
]);

export const checked = style({
  margin: `${theme.space[3]} 0 0`,
  fontSize: '16px',
  color: theme.color.text.muted,
});

/** From about 1040px up, the sections stay in sight beside the article. */
export const contents = style({
  position: 'sticky',
  top: theme.space[6],
  flex: '0 0 240px',
  marginTop: '60px',
  '@media': { '(max-width: 1040px)': { display: 'none' } },
});

export const sections = style({
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  margin: 0,
  padding: `0 0 0 ${theme.space[4]}`,
  borderLeft: `1px solid ${theme.color.line.default}`,
  listStyle: 'none',
  fontSize: theme.size.base,
  lineHeight: 1.4,
});

export const section = style({
  color: theme.color.text.muted,
  textDecoration: 'none',
  selectors: { '&:hover': { color: theme.color.text.primary } },
  '@media': { [TOUCH]: { display: 'flex', alignItems: 'center', minHeight: '44px' } },
});
