import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { box, TOUCH } from '../Control.css';
import { detail, label, mark } from '../OptionList/OptionList.css';

export const root = style({});

const triggerBase = style([
  box,
  {
    justifyContent: 'space-between',
    gap: theme.space[2],
    padding: `0 ${theme.space[2]} 0 ${theme.space[3]}`,
    font: 'inherit',
    textAlign: 'left',
    cursor: 'pointer',
    selectors: {
      [`${root}[data-invalid] &`]: { borderColor: theme.color.feedback.danger },
      '&[data-disabled]': { cursor: 'not-allowed' },
    },
  },
]);

const small = style({});

export const trigger = styleVariants({
  md: [triggerBase],
  sm: [
    triggerBase,
    small,
    {
      height: theme.control.sm,
      minWidth: '9.25rem',
      fontSize: theme.size.md,
      '@media': { [TOUCH]: { height: `calc(${theme.control.lg} + 2px)` } },
    },
  ],
});

/** The option picked, as the list shows it, a mark and all, without the list's tick. */
export const value = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[2],
  minWidth: 0,
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  selectors: { '&[data-placeholder]': { color: theme.color.text.muted } },
});

globalStyle(`${value} > ${mark}`, { display: 'none' });

globalStyle(`${value} > ${label}`, { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' });

/** The run's window says its length beside it, so a small one shows no value of the option picked. */
globalStyle(`${small} ${detail}`, { display: 'none' });
