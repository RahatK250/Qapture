/* global URL, location, window */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import process from 'node:process'

// Run against npm run build output with Playwright available to Node.
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(6000)
  await page.route('http://qapture.test/**', async route => {
    const name = new URL(route.request().url()).pathname
    if (name !== '/' && !/^\/assets\/[\w.-]+$/.test(name)) return route.abort()
    const type = name === '/' ? 'text/html' : name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : 'image/x-icon'
    const file = name === '/' ? 'index.html' : name.slice(1)
    await route.fulfill({contentType:type, body:await readFile(resolve('dist', file))})
  })
  await page.addInitScript(() => {
    const mode = location.hash.slice(1)
    const packet = new ArrayBuffer(8 + 32 * 32 * 4)
    new Uint32Array(packet, 0, 2).set([32, 32])
    new Uint8Array(packet, 8).fill(255)
    const callbacks = []
    window.calls = []
    window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener() {} }
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'editor' } },
      transformCallback(fn) { callbacks.push(fn); return callbacks.length - 1 },
      unregisterCallback() {},
      async invoke(command, data) {
        window.calls.push(command)
        if (command === 'plugin:event|listen') {
          if (data.event === 'tauri://close-requested') window.requestClose = () => callbacks[data.handler]({payload:null})
          return data.handler
        }
        if (command === 'output_preferences') {
          if (mode === 'prefs-delay' && !window.release) await new Promise(done => { window.release = done })
          if (mode === 'prefs-failure' && !window.retry) throw Error('Settings unavailable')
          return { autoSave: mode !== 'disabled', retainProjects: false, directory: '' }
        }
        if (command === 'load_edit_image') {
          if (mode === 'image-delay') await new Promise(done => { window.release = done })
          return packet
        }
        if (command === 'load_edit_document') return null
        if (command === 'auto_save_image') {
          if (mode === 'write-failure' && !window.retry) throw Error('Write failed')
          window.header = Array.from(data.slice(0, 4))
        }
      },
    }
  })
  for (const mode of ['prefs-delay', 'image-delay', 'prefs-failure', 'write-failure', 'disabled']) {
    await page.goto('http://qapture.test/?view=editor&case=' + mode + '#' + mode)
    await page.waitForFunction(() => !!window.requestClose)
    if (mode !== 'image-delay') await page.locator('canvas').waitFor()
    const close = page.getByRole('button', { name: 'Close editor', exact: true })
    if (mode === 'image-delay') await page.evaluate(() => window.requestClose())
    else await close.click()
    if (mode.endsWith('delay')) {
      assert.equal(await page.evaluate(() => window.calls.includes('plugin:window|destroy')), false)
      await page.evaluate(() => window.release())
    }
    if (mode.endsWith('failure')) {
      await page.getByRole('button', { name: 'Close without saving' }).waitFor()
      assert.equal(await page.evaluate(() => window.calls.includes('plugin:window|destroy')), false)
      await page.evaluate(() => { window.retry = true })
      await close.click()
    }
    await page.waitForFunction(() => window.calls.includes('plugin:window|destroy'))
    const header = await page.evaluate(() => window.header)
    assert.deepEqual(header, mode === 'disabled' ? undefined : [137, 80, 78, 71])
    process.stdout.write('Passed ' + mode + '\n')
  }
} finally {
  await browser.close()
}
