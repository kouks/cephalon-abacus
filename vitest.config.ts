import { configDefaults, defineConfig } from 'vitest/config';

/** One project per package, plus tools and the golden fixtures. `@/…` resolves per package. */
const project = (name: string, root: string, include: string) => ({
  resolve: { tsconfigPaths: true },
  test: { name, root, include: [include] },
});

/**
 * A project whose files share a worker's modules, so each doesn't import the library afresh (ABA-655):
 * its tests must leave no module state behind. The app's keep a fresh start each.
 */
const shared = (...args: Parameters<typeof project>) => {
  const made = project(...args);
  return { ...made, test: { ...made.test, isolate: false } };
};

/**
 * The first lint in each ESLint config test loads the whole config and its plugins, which can take
 * more than Vitest's 5 s on CI (ABA-63).
 */
const tools = shared('tools', 'tools', '**/*.test.ts');
const LINTING = { ...tools, test: { ...tools.test, testTimeout: 30_000 } };

/**
 * The featured builds' check fights each link at its own runs on the main thread, about 45 s for
 * 200: too slow for `pnpm test`, so it is a project of its own, which CI runs apart (ABA-497).
 */
const FEATURED = 'src/landing/featuredFights.test.ts';

/** The app's tests run in a DOM, through the app's Vite config: React and vanilla-extract. */
const app = project('app', 'packages/app', 'src/**/*.test.{ts,tsx}');
const APP = {
  ...app,
  extends: './packages/app/vite.config.ts',
  test: {
    ...app.test,
    exclude: [...configDefaults.exclude, FEATURED],
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
  },
};
const FEATURED_FIGHTS = {
  ...APP,
  test: { ...APP.test, name: 'featured', include: [FEATURED], exclude: [], testTimeout: 900_000 },
};

export default defineConfig({
  test: {
    projects: [
      shared('data', 'packages/data', 'src/**/*.test.ts'),
      shared('engine', 'packages/engine', 'src/**/*.test.ts'),
      shared('importers', 'packages/importers', 'src/**/*.test.ts'),
      APP,
      FEATURED_FIGHTS,
      LINTING,
      project('golden', 'tests/golden', '**/*.test.ts'),
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      // Matched against each project's root, not the repository's.
      include: ['**/src/**/*.{ts,tsx}'],
      exclude: ['**/*.test.{ts,tsx}', '**/*.stories.tsx'],
      thresholds: {
        'packages/engine/src/**': { branches: 90, functions: 90, lines: 90, statements: 90 },
      },
    },
  },
});
