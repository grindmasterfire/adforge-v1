import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node', // Pure logic — no DOM needed
    include: ['logic/__tests__/**/*.test.ts'],
    reporters: ['verbose'],
  },
});
