import { createGlobalTheme, createThemeContract } from '@vanilla-extract/css';

import { DARK } from './palette';
import { tokens } from './tokens';

/**
 * The colours every component reads, as CSS variables. The dark theme fills them at the root; a
 * light theme would fill them again under its own selector, `:root[data-theme='light']`.
 */
const color = createThemeContract(DARK);
createGlobalTheme(':root', color, DARK);

/** The theme: `theme.color.text.primary`, `theme.space[4]`, `theme.radius.md`. */
export const theme = { color, ...createGlobalTheme(':root', tokens) };
