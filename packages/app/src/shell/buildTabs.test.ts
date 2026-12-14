import { expect, it } from 'vitest';

import { pageTitleOf, tabLabel } from './buildTabs';

it('names a build by its weapon, and its label once it has one, the page with the app after (ABA-397)', () => {
  const felarx = { id: 'a', name: 'Felarx' };
  expect(tabLabel(felarx, 0)).toBe('A · Felarx');
  expect(pageTitleOf(felarx)).toBe('Felarx – Cephalon Abacus');
  expect(pageTitleOf({ ...felarx, label: '' })).toBe('Felarx – Cephalon Abacus');
  expect(tabLabel({ ...felarx, label: 'Viral crit' }, 1)).toBe('B · Felarx · Viral crit');
  expect(pageTitleOf({ ...felarx, label: 'Viral crit' })).toBe(
    'Felarx · Viral crit – Cephalon Abacus',
  );
});
