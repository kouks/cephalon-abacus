import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest has no globals here, so Testing Library can't unmount what a test rendered on its own.
afterEach(cleanup);

// The build screen keeps its builds in the browser; one test's mustn't start the next.
afterEach(() => {
  localStorage.clear();
});
