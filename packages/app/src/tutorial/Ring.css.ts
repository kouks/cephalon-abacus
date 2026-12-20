import { globalStyle } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { INSIDE_TAB } from '@/ui/Tabs/Tabs.css';

/** On the control the tutorial's step means: the look a mod slot gives the next one. */
export const RING = 'data-tutorial-ring';

/** An outline, which moves nothing; a control focused by keyboard shows that ring instead. */
globalStyle(`[${RING}]:not([data-focus-visible])`, {
  outline: `${theme.focus.width} dashed ${theme.color.accent.base}`,
  outlineOffset: '4px',
});

/** Those that fill a box which clips what is past its edge have it inside. */
const FLUSH = ['results', 'conditionals', 'buffs', 'buff-list', 'graph', 'lanes', 'events'];

globalStyle(FLUSH.map((mark) => `[data-tutorial="${mark}"][${RING}]`).join(', '), {
  outlineOffset: '-4px',
});

globalStyle(`[role="tab"][${RING}]`, { outlineOffset: INSIDE_TAB });
