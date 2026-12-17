/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const SERVICE_PREFIXES = [
  '/auth',
  '/catalogue',
  '/order',
  '/delivery',
  '/reporting',
];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_API_PROXY_TARGET || 'http://localhost:8000';

  return {
    plugins: [react()],
    server: {
      port: 5174,
      strictPort: true,
      proxy: Object.fromEntries(
        SERVICE_PREFIXES.map((prefix) => [
          `${prefix}/`,
          { target, changeOrigin: true },
        ]),
      ),
    },
    test: {
      environment: 'jsdom',
      globals: true,
      testTimeout: 15_000,
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['./src/test/setup.ts'],
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx'],
        reporter: ['text', 'html'],
        thresholds: Object.fromEntries(
          ['account', 'api', 'auth', 'cart', 'checkout'].map((folder) => [
            `src/${folder}/**`,
            { lines: 80, branches: 80 },
          ]),
        ),
      },
    },
  };
});
