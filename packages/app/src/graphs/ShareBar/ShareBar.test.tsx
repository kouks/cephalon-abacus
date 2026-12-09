import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { ShareBar } from './ShareBar';

it('names each part with its share of the whole, and leaves out an empty one', () => {
  render(
    <ShareBar
      label="Damage by source"
      column="Source"
      shares={[
        { id: 'direct', label: 'Direct hits', value: 300, color: 'grey' },
        { id: 'toxin', label: 'Toxin ticks', value: 100, color: 'green', isHatched: true },
        { id: 'heat', label: 'Heat ticks', value: 0, color: 'orange' },
      ]}
    />,
  );
  const items = within(screen.getByRole('list', { name: 'Damage by source' })).getAllByRole(
    'listitem',
  );
  expect(items.map(({ textContent }) => textContent)).toEqual(['Direct hits75%', 'Toxin ticks25%']);
});
