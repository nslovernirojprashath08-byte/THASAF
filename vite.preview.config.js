import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Single-file shareable preview build: everything inlined into one HTML file.
export default defineConfig({
  plugins: [react()],
  base: './',
  publicDir: false,
  build: {
    outDir: 'dist-preview',
    assetsInlineLimit: 100 * 1024 * 1024,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 8192,
    rollupOptions: {
      output: { inlineDynamicImports: true },
    },
  },
});
