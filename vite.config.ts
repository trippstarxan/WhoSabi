import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * WhoSabi PWA.
 * The service worker precaches the whole app shell (JS, CSS, fonts, imagery)
 * so the marketplace opens instantly and works offline once installed.
 */
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png', 'robots.txt'],
      manifest: {
        id: '/',
        name: 'WhoSabi — Find the people who know how',
        short_name: 'WhoSabi',
        description:
          'Find verified artisans and digital freelancers in Lagos and Abuja, compare portfolios and pay securely.',
        lang: 'en-NG',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui', 'browser'],
        orientation: 'portrait-primary',
        background_color: '#F5F6FA',
        theme_color: '#E61E3A',
        categories: ['business', 'shopping', 'lifestyle'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Ask Sabi', short_name: 'Sabi', url: '/sabi', description: 'Describe a job and get matched' },
          { name: 'Browse providers', short_name: 'Browse', url: '/home', description: 'Categories and picks' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,ico}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    target: 'es2022',
    cssTarget: 'safari15',
    assetsInlineLimit: 2048,
  },
});
