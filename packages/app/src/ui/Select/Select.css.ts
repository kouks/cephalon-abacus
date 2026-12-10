import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { box } from '../Control.css';
import { label, mark } from '../OptionList/OptionList.css';

export const root = style({});

export const trigger = style([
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
