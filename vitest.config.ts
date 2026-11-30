import { defineConfig, configDefaults } from 'vitest/config';

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, 'tests-e2e/**', '**/node_modules/**', '**/dist/**', '**/build/**'],
    testTimeout: 30000,
    hookTimeout: 60000,
  },
});
