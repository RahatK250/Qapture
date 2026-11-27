import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

// Keep the same offline worker, engines and models available in dev and in the installer.
function prepareOcrAssets() {
  const output = 'public/ocr'
  mkdirSync(output, { recursive: true })
  const copy = (source: string, name: string) => copyFileSync(join('node_modules', source), join(output, name))
  copy('tesseract.js/dist/worker.min.js', 'worker.min.js')
  copy('tesseract.js/dist/worker.min.js.LICENSE.txt', 'worker.min.js.LICENSE.txt')
  copy('tesseract.js/LICENSE.md', 'tesseract-license.txt')
  copy('tesseract.js-core/LICENSE', 'core-license.txt')
  for (const variant of ['', '-simd', '-relaxedsimd']) {
    const name = `tesseract-core${variant}-lstm.wasm.js`
    copy(`tesseract.js-core/${name}`, name)
  }
  for (const lang of ['tha', 'eng']) {
    const name = `${lang}.traineddata.gz`
    copy(`@tesseract.js-data/${lang}/4.0.0_best_int/${name}`, name)
  }
}

export default defineConfig({
  plugins: [react(), tailwind(), { name: 'offline-ocr-assets', configResolved: prepareOcrAssets }],
  build: { assetsInlineLimit: 0 },
  clearScreen: false,
  server: {
    host: '127.0.0.1',
    port: 1420,
    strictPort: true,
    watch: { ignored: ['**/.local/**', '**/src-tauri/target/**'] },
  },
})
