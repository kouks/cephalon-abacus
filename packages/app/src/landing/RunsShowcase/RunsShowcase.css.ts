import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { subhead } from '@/ui/Band.css';

export const runs = style({ padding: `10px ${theme.space[5]} 14px` });

export const label = style([subhead, { margin: 0, lineHeight: '28px' }]);
