import { readFileSync } from 'node:fs';

import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import { guides } from './markdown.ts';

const versionOf = (file: string) =>
  (JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')) as { version: string }).version;

/** A tag's build is its version; any other, staging's or a preview's, adds its commit: 0.2.0+3f2a1c9. */
const build =
  process.env['GITHUB_REF_TYPE'] === 'tag'
    ? ''
    : `+${(process.env['GITHUB_SHA'] ?? 'local').slice(0, 7)}`;

export default defineConfig({
  plugins: [react(), vanillaExtractPlugin(), guides()],
  // Resolves `@/…` from the importing file's own package, so the app can consume package sources.
  resolve: { tsconfigPaths: true },
  // The footer's versions (ABA-460).
  define: {
    __VERSIONS__: JSON.stringify({
      app: `${versionOf('./package.json')}${build}`,
      engine: versionOf('../engine/package.json'),
    }),
  },
});
