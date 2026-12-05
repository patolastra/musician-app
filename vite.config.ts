import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// En producción (GitHub Pages) se sirve bajo /musician-app/; en dev queda en '/'.
const base = '/musician-app/'

export default defineConfig(({ command }) => ({
  base: command === 'build' ? base : '/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
      manifest: {
        // id distinto de start_url: identidad nueva para que Chrome ignore
        // el registro roto de un intento de instalación previo (ghost WebAPK).
        id: `${base}app`,
        name: 'Mi Música',
        short_name: 'Mi Música',
        description: 'Gestión para músico independiente',
        lang: 'es-CL',
        theme_color: '#863bff',
        background_color: '#111317',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        // El shell (JS/CSS/HTML) se cachea para abrir offline; los datos viven en localStorage/Supabase.
        globPatterns: ['**/*.{js,css,html,svg,woff,woff2}'],
        navigateFallback: `${base}index.html`,
      },
      devOptions: { enabled: false },
    }),
  ],
  server: { port: Number(process.env.PORT) || 5173 },
}))
