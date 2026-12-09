import type { Preview } from '@storybook/react-vite';

import '../src/theme/fonts';
import '../src/theme/Global.css';

/** Every story on the app's theme, and axe's violations shown as errors. */
const preview: Preview = {
  parameters: { a11y: { test: 'error' }, layout: 'padded' },
};

export default preview;
