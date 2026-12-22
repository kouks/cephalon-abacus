import { style } from '@vanilla-extract/css';

import { container } from '@/landing/Page.css';
import { theme } from '@/theme/Theme.css';
import { focusRing, TOUCH } from '@/ui/Control.css';

import { title as pageTitle } from '../Page.css';

export const section = style([container, { paddingBottom: '72px' }]);

export const rule = style({
  borderTop: `1px solid ${theme.color.line.default}`,
  paddingTop: theme.space[10],
});

export const heading = style({
  margin: `0 0 ${theme.space[6]}`,
  fontFamily: theme.font.display,
  fontWeight: theme.weight.semibold,
  fontSize: '24px',
  lineHeight: 1.3,
});

export const title = style([pageTitle, { marginBottom: theme.space[8] }]);

/** As many columns as fit, a guide's name and blurb rows of a subgrid, level across a row. */
export const list = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
  gap: `${theme.space[6]} ${theme.space[8]}`,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

export const item = style({
  display: 'grid',
  gridRow: 'span 2',
  gridTemplateRows: 'subgrid',
  gap: '6px',
  minWidth: 0,
});

export const link = style([
  focusRing,
  {
    justifySelf: 'start',
    fontSize: '16px',
    fontWeight: theme.weight.semibold,
    lineHeight: 1.4,
    color: theme.color.text.primary,
    textDecorationColor: theme.color.line.control,
    textUnderlineOffset: '3px',
    borderRadius: theme.radius.sm,
    selectors: {
      '&:hover': { color: theme.color.text.primary, textDecorationColor: theme.color.text.primary },
    },
    '@media': { [TOUCH]: { display: 'inline-flex', alignItems: 'center', minHeight: '44px' } },
  },
]);

export const blurb = style({
  fontSize: theme.size.base,
  lineHeight: 1.5,
  color: theme.color.text.muted,
});
