import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const isLib = mode === 'lib'
  return {
    plugins: [vue(), vuetify({ autoImport: true, styles: isLib ? 'none' : true }), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: isLib
      ? {
          lib: {
            entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
            formats: ['es', 'cjs'],
            fileName: (format) => (format === 'es' ? 'vue-form-builder.js' : 'vue-form-builder.cjs'),
            cssFileName: 'vue-form-builder'
          },
          rollupOptions: {
            external: (id) => id === 'vue' || /^vuetify(\/|$)/.test(id),
            output: { exports: 'named' }
          }
        }
      : { outDir: 'dist-demo' },
    test: { environment: 'jsdom', server: { deps: { inline: ['vuetify'] } } }
  }
})
