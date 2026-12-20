import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { focusRing, TOUCH } from '../Control.css';

/** As tall as the room its parent gives, a dialog's body, so a panel's columns can fill it. */
export const tabs = style({ display: 'flex', flexDirection: 'column', minHeight: '100%' });

/** The tabs, and what sits at the row's end, on the raised ground, ruled above and below, flush with the panel. */
export const row = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `0 ${theme.space[6]}`,
  paddingInline: theme.space[5],
  borderBlock: `1px solid ${theme.color.line.default}`,
  background: theme.color.surface.raised,
});

/** The tabs take the row's height, so the chosen one's rule lies on the row's. */
export const list = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignSelf: 'stretch',
  gap: theme.space[1],
});

export const actions = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.space[3],
  marginInlineStart: 'auto',
  paddingBlock: theme.space[2],
});

export const count = style({
  marginInlineStart: theme.space[1],
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.regular,
});

/** A ring on a tab is inside it, clear of its rule: a dialog's body clips what is past its edge. */
export const INSIDE_TAB = '-6px';

/** The chosen tab has primary text and an accent rule under it. */
export const tab = style([
  focusRing,
  {
    display: 'flex',
    alignItems: 'center',
    minHeight: theme.control.md,
    padding: `0 ${theme.space[3]}`,
    marginBottom: '-1px',
    borderBottom: '2px solid transparent',
    color: theme.color.text.muted,
    cursor: 'pointer',
    selectors: {
      '&[data-focus-visible]': { outlineOffset: INSIDE_TAB },
      '&[data-hovered]': { color: theme.color.text.primary },
      '&[data-selected]': {
        borderBottomColor: theme.color.accent.base,
        color: theme.color.text.primary,
        fontWeight: theme.weight.medium,
      },
      '&[data-disabled]': { cursor: 'not-allowed', color: theme.color.text.muted },
    },
    '@media': { [TOUCH]: { minHeight: theme.control.lg } },
  },
]);

/** The room under the tabs, which its content can take with `flex: 1`. */
export const panel = style([
  focusRing,
  { display: 'flex', flexDirection: 'column', flex: 1, borderRadius: theme.radius.sm },
]);
