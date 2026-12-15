import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { subhead as bandSubhead } from '@/ui/Band.css';

export const aside = style({ display: 'flex', flexDirection: 'column' });

/** As tall as the pellets' row beside it, so their rules meet. */
export const asideHead = style([
  bandSubhead,
  {
    display: 'flex',
    alignItems: 'center',
    flex: 'none',
    height: '56px',
    padding: `0 ${theme.space[5]}`,
    borderBottom: `1px solid ${theme.color.line.default}`,
    fontFamily: theme.font.display,
  },
]);

export const part = style({
  margin: 0,
  padding: `${theme.space[3]} ${theme.space[5]} ${theme.space[4]}`,
  selectors: { '& + &': { borderTop: `1px solid ${theme.color.line.default}` } },
});

export const subhead = style([bandSubhead, { fontFamily: theme.font.display, lineHeight: '28px' }]);

export const total = style({
  fontFamily: theme.font.display,
  fontSize: '28px',
  fontWeight: theme.weight.semibold,
  lineHeight: '34px',
  fontVariantNumeric: 'tabular-nums',
});

export const bar = style({
  display: 'flex',
  gap: '1px',
  height: '8px',
  margin: `2px 0 ${theme.space[2]}`,
  borderRadius: '2px',
  overflow: 'hidden',
});

export const small = style({
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: theme.size.md,
  lineHeight: '18px',
  fontVariantNumeric: 'tabular-nums',
});

globalStyle(`${small} th, ${small} td`, {
  height: '30px',
  padding: `0 ${theme.space[2]}`,
  borderBottom: `1px solid ${theme.color.line.subtle}`,
  textAlign: 'right',
  fontWeight: theme.weight.regular,
  whiteSpace: 'nowrap',
});

globalStyle(`${small} :is(th, td):first-child`, { paddingInlineStart: 0, textAlign: 'left' });
globalStyle(`${small} :is(th, td):last-child`, { paddingInlineEnd: 0 });

globalStyle(`${small} thead th`, {
  height: '32px',
  borderBottomColor: theme.color.line.strong,
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.medium,
});

export const swatch = style({
  display: 'inline-block',
  width: '8px',
  height: '8px',
  marginInlineEnd: '6px',
  borderRadius: '2px',
});

export const share = style({ color: theme.color.text.secondary });

export const procs = style({ color: theme.color.text.muted, fontSize: theme.size.sm });

export const none = style({ color: theme.color.text.muted });

export const extras = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  margin: 0,
  padding: 0,
  listStyle: 'none',
  fontSize: theme.size.md,
});
