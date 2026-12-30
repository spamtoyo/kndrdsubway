import { defineConfig } from 'vitest/config';
// Relative base so the build can sit in any folder of an existing site.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60000 },
});
