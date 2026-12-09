import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const preset = style({
  display: 'grid',
  gridTemplateColumns: 'auto 1fr',
  gridTemplateRows: 'auto auto',
  columnGap: theme.space[3],
  alignItems: 'center',
  padding: theme.space[3],
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  background: theme.color.surface.raised,
});

const dot = theme.color.text.muted;
const ground = theme.color.surface.raised;

const base = style({
  gridRow: 'span 2',
  width: '48px',
  height: '36px',
  borderRadius: theme.radius.sm,
});

/** Each layout's enemies as a pattern of dots or lines. */
const LAYOUTS = {
  line: `repeating-linear-gradient(90deg, ${dot} 0 3px, ${ground} 3px 12px)`,
  spread: `radial-gradient(${dot} 1.5px, ${ground} 2px) 0 0 / 9px 9px`,
  packs: `radial-gradient(${dot} 1.5px, ${ground} 2px) 0 0 / 16px 12px`,
  waves: `repeating-linear-gradient(0deg, ${dot} 0 3px, ${ground} 3px 12px)`,
  boss: `radial-gradient(${dot} 6px, ${ground} 7px)`,
};

export type Layout = keyof typeof LAYOUTS;

export const picture = styleVariants(LAYOUTS, (background) => [base, { background }]);

export const name = style({ color: theme.color.text.primary, fontWeight: theme.weight.semibold });

export const makeUp = style({ color: theme.color.text.muted, fontSize: theme.size.md });
