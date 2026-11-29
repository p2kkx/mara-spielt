/// <reference types="vitest/config" />
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { galleryPlugin } from './src/dev/galleryServer.ts'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string }

export default defineConfig({
  // Relative paths: the same build works at https://<user>.github.io/mara-spielt/ and on a domain of its own (the root). `VITE_BASE=/mara-spielt/` forces an absolute path (the end-to-end tests).
  base: process.env.VITE_BASE ?? './',
  plugins: [svelte(), galleryPlugin()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
})
