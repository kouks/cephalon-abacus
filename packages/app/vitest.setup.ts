import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest has no globals here, so Testing Library can't unmount what a test rendered on its own.
afterEach(cleanup);

// jsdom answers media queries since 31.3, as a 1,024 px screen with no wish for less motion. The tests
// are written for none matching, as before: a wide screen that scrolls without animating. A test
// that needs another answer stubs matchMedia itself.
const matchMedia = window.matchMedia.bind(window);
window.matchMedia = (query) =>
  Object.defineProperty(matchMedia(query), 'matches', { value: false });

// The build screen keeps its builds in the browser; one test's mustn't start the next.
afterEach(() => {
  localStorage.clear();
});
