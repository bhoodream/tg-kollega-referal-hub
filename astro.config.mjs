import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'
import react from '@astrojs/react'
import node from '@astrojs/node'
import { astroAllowedDomains } from './astro-security.mjs'
import { devRouteWarmupPlugin } from './scripts/devRouteWarmup.mjs'

export default defineConfig({
  server: {
    port: 4324,
    host: true,
  },
  vite: {
    plugins: [tailwindcss(), devRouteWarmupPlugin()],
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
    ssr: {
      resolve: {
        conditions: ['node'],
      },
      noExternal: [
        '@revolyutsiya/toolkit',
        '@revolyutsiya/icons',
      ],
      external: ['undici'],
    },
  },
  integrations: [react()],
  output: 'server',
  security: {
    allowedDomains: astroAllowedDomains,
  },
  adapter: node({
    mode: 'standalone',
  }),
})
