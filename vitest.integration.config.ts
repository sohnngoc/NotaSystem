import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// Integration test config — requires Supabase CLI running locally
// Run: supabase start && npm run test:integration
export default defineConfig({
  plugins: [react()],
  test: {
    name: 'integration',
    environment: 'node',
    globals: true,
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/**/*.integration.test.ts'],
    testTimeout: 30_000, // Integration tests may be slower (DB round trips)
    hookTimeout: 60_000,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
});
