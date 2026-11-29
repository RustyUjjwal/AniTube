import path from 'path';
import { defineConfig } from 'vite';

// Build 2 of 2: the YouTube content script as one self-contained classic script (IIFE).
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'AniTube',
    emptyOutDir: false, // keep the dashboard + background from build 1
    target: 'es2022',
    lib: {
      entry: path.resolve(__dirname, 'src/extension/content.ts'),
      formats: ['iife'],
      name: 'AniTubeContent',
      fileName: () => 'content.js',
    },
  },
});
