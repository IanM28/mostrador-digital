import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { shopConfig, shopPageTitle } from './src/config/shopConfig.ts'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const supabasePattern = createSupabasePattern(env.VITE_SUPABASE_URL)

  return {
    plugins: [
      shopIdentity(),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.svg',
          'favicon.ico',
          'apple-touch-icon.png',
          'brand/polleria-el-pibe-logo.jpg',
        ],
        manifest: {
          name: shopConfig.pwa.name,
          short_name: shopConfig.pwa.name,
          description: shopConfig.browser.description,
          lang: shopConfig.locale,
          start_url: shopConfig.defaultPath,
          scope: '/',
          display: 'standalone',
          theme_color: shopConfig.branding.colors.primary,
          background_color: shopConfig.pwa.backgroundColor,
          icons: [
            {
              src: 'pwa-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          navigateFallback: 'index.html',
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,woff2}'],
          runtimeCaching: [
            {
              urlPattern: supabasePattern,
              handler: 'NetworkOnly',
              method: 'GET',
            },
            {
              urlPattern: supabasePattern,
              handler: 'NetworkOnly',
              method: 'POST',
            },
            {
              urlPattern: supabasePattern,
              handler: 'NetworkOnly',
              method: 'PATCH',
            },
            {
              urlPattern: supabasePattern,
              handler: 'NetworkOnly',
              method: 'DELETE',
            },
          ],
        },
      }),
    ],
    test: {
      environment: 'node',
    },
  }
})

function shopIdentity(): Plugin {
  return {
    name: 'shop-identity',
    transformIndexHtml: {
      order: 'pre',
      handler: () => [
        {
          tag: 'title',
          children: shopPageTitle,
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: {
            name: 'description',
            content: shopConfig.browser.description,
          },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: {
            name: 'theme-color',
            content: shopConfig.branding.colors.primary,
          },
          injectTo: 'head',
        },
      ],
    },
  }
}

function createSupabasePattern(supabaseUrl: string | undefined): RegExp {
  if (!supabaseUrl) return /^https:\/\/[^/]+\.supabase\.co\//

  const origin = new URL(supabaseUrl).origin.replace(
    /[.*+?^${}()|[\]\\]/g,
    '\\$&',
  )

  return new RegExp(`^${origin}/`)
}
