import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

// Build 1 of 2: the dashboard (index.html, loaded as the extension's options page) and
// the background service worker. The content script is built separately in
// vite.content.config.ts because content scripts must be a single classic script.
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // manifest.json points at anitube.png; Chrome refuses to load the extension without it.
    {
      name: 'require-extension-icon',
      apply: 'build',
      buildStart() {
        if (!fs.existsSync(path.resolve(__dirname, 'public/anitube.png'))) {
          this.error(
            'public/anitube.png is missing. Add your icon (square PNG, 128x128 or larger); manifest.json references it.'
          );
        }
      },
    },
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
  build: {
    outDir: 'AniTube',
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, 'index.html'),
        popup: path.resolve(__dirname, 'popup.html'),
        background: path.resolve(__dirname, 'src/extension/background.ts'),
      },
      output: {
        // manifest.json refers to background.js by name, so it must not be hashed.
        entryFileNames: (chunk) =>
          chunk.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js',
      },
    },
  },
});
