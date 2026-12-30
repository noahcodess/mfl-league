import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { stillBall } from './src/lib/ballLoader.js';

// The loading football is part of the page itself, so it's the first thing anyone sees, even before the site's code has arrived.
const firstPicture = { name: 'first-picture', transformIndexHtml: (html) => html.replace('<div id="root"></div>', `<div id="root"><div class="ld-still">${stillBall()}</div></div>`) };

// "preview" mode bundles everything into one HTML file for sharing a preview link.
export default defineConfig(({ mode }) => ({
  base: './', // relative paths so the site works at any web address (GitHub Pages now, a real domain later)
  plugins: mode === 'preview' ? [react(), firstPicture, viteSingleFile()] : [react(), firstPicture],
  build: {
    outDir: mode === 'preview' ? 'dist-preview' : 'dist',
    assetsInlineLimit: mode === 'preview' ? 100_000_000 : 4096,
  },
}));
