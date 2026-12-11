/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the React app and Drupal share one origin through
// this proxy, so Drupal's HttpOnly session cookie and CSRF token work
// without CORS. In production CloudFront routes the same paths to Drupal.
const backend = process.env.HRFLOW_BACKEND_URL ?? 'http://hrflow-headless.ddev.site';
const proxied = ['/graphql', '/user/login', '/user/logout', '/session/token', '/api'];

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5174,
    strictPort: true,
    proxy: Object.fromEntries(
      proxied.map((path) => [path, { target: backend, changeOrigin: true, cookieDomainRewrite: '' }]),
    ),
  },
  build: {
    sourcemap: true,
    rollupOptions: {
      output: {
        // Long-term cacheable vendor chunks, split by library family.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/](@mui|@emotion|@popperjs|react-transition-group)[\\/]/.test(id)) return 'mui';
          if (
            /[\\/](recharts|d3-[^/\\]+|victory-vendor|decimal\.js-light|es-toolkit|@reduxjs|redux|immer|reselect)[\\/]/.test(
              id,
            )
          )
            return 'charts';
          if (/[\\/](@apollo|graphql|@wry|optimism|zen-observable|ts-invariant)[\\/]/.test(id))
            return 'apollo';
          if (/[\\/](react|react-dom|react-router|scheduler)[\\/]/.test(id)) return 'react';
          if (/[\\/](zod|react-hook-form|@hookform)[\\/]/.test(id)) return 'forms';
          return 'vendor';
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/graphql/generated/**', 'src/test/**', 'src/main.tsx'],
    },
  },
});
