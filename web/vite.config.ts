import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// base '/static/' so built asset URLs match the daemon's ungated /static/ route;
// the SPA shell itself is served from the token-gated '/'.
export default defineConfig({
  base: '/static/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
