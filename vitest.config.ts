import path from 'node:path'
import { defineConfig } from 'vitest/config'

const rootDir = path.resolve(import.meta.dirname)

export default defineConfig({
  mode: 'development',
  define: {
    'import.meta.env.PROD': false,
    'import.meta.env.DEV': true,
  },
  resolve: {
    conditions: ['development', 'browser', 'module', 'import'],
    alias: {
      'astro:transitions/client': path.resolve(rootDir, 'src/test/mocks/astroTransitionsClient.ts'),
    },
  },
  test: {
    environment: 'happy-dom',
    testTimeout: 15_000,
    setupFiles: ['./src/test/setup.ts'],
    env: {
      NODE_ENV: 'test',
    },
  },
})
