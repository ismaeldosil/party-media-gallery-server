import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    exclude: ['node_modules', 'dist'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.test.ts',
        'vitest.config.ts',
        'src/types/**',
        'src/index.ts', // Main entry point (tested via integration)
        'src/config/**', // Config files (mocked in tests)
        'src/utils/logger.ts', // Logger (mocked in tests)
        '.eslintrc.cjs',
        'tests/fixtures/**', // Test fixtures
      ],
      thresholds: {
        lines: 70,
        functions: 65,
        branches: 65,
        statements: 70,
      },
    },
    setupFiles: ['./tests/setup.ts'],
  },
});
