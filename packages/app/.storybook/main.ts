import type { StorybookConfig } from '@storybook/react-vite';

/** Storybook builds with the app's own Vite config: React and vanilla-extract (ABA-175). */
const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-a11y'],
  core: { disableTelemetry: true },
};

export default config;
