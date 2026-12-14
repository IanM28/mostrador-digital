import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { shopConfig, shopPageTitle } from './src/config/shopConfig.ts'

export default defineConfig({
  plugins: [shopIdentity(), react(), tailwindcss()],
  test: {
    environment: 'node',
  },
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
