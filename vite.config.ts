import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    svelte(),
    svelteTesting(),
    // autoUpdate = next visit gets the new SW silently; an open tab keeps old code until reload (data is safe in localStorage)
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff,woff2}']
      },
      manifest: {
        name: 'Monthly Pass Tracker',
        short_name: 'Pass Tracker',
        description: 'Does the monthly pass actually save money?',
        theme_color: '#efe6cf',
        background_color: '#efe6cf',
        display: 'standalone',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }]
      }
    })
  ],
  test: { environment: 'jsdom' }
});
