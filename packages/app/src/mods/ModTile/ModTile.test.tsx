import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { ModTile } from './ModTile';
import * as styles from './ModTile.css';

it('names its mod on its card’s material', () => {
  render(<ModTile mod={{ name: 'Galvanized Hell', material: 'galvanized' }} />);
  const name = screen.getByText('Galvanized Hell');
  expect(name.parentElement?.className).toBe(styles.materials.galvanized);
});

it('is a dashed box, named empty, for an empty slot', () => {
  render(<ModTile mod={null} />);
  expect(screen.getByText('Empty').parentElement?.className).toBe(styles.empty);
});
