/* global URL, TextDecoder, window, document, Blob, createImageBitmap */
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
  await page.route('http://localhost/**', async route => {
    const name = new URL(route.request().url()).pathname
    if (name !== '/' && !/^\/assets\/[\w.-]+$/.test(name)) return route.abort()
    const type = name === '/' ? 'text/html' : name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : 'image/x-icon'
    const file = name === '/' ? 'index.html' : name.slice(1)
    await route.fulfill({contentType:type, body:await readFile(resolve('dist', file))})
  })
  await page.addInitScript(() => {
    function packet(width, height, color) {
      const buffer = new ArrayBuffer(8 + width * height * 4)
      new Uint32Array(buffer, 0, 2).set([width, height])
      new Uint32Array(buffer, 8).fill(color)
      return buffer
    }
    window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener() {} }
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'editor' } },
      transformCallback() { return 1 }, unregisterCallback() {},
      async invoke(command, data) {
        if (command === 'output_preferences') return { retainProjects: true, autoSave: false }
        if (command === 'capture_layer') return window.cancelLayer ? new ArrayBuffer(0) : packet(16, 32, 0xff0000ff)
        if (command === 'keep_layer_project') window.saved = Array.from(data)
        const saved = window.fixture
        if (command === 'dashboard_info') return { phase: 'idle', history_requested: true }
        if (command === 'list_projects') return [{ id: '1', title: 'Layer fixture' }]
        if (command === 'load_project_preview') return new Uint8Array(saved.full).buffer
        if (command === 'load_edit_document') return saved?.project ?? null
        if (command === 'load_edit_image') return saved ? new Uint8Array(saved.bytes).buffer : packet(32, 32, 0xffffffff)
        if (command === 'save_edited_image') {
          const image = await createImageBitmap(new Blob([data], { type: 'image/png' }))
          window.exportSize = [image.width, image.height]
          image.close()
          return true
        }
        if (command === 'copy_edited_image') window.copy = Array.from(data.slice(0, 8))
      },
    }
  })
  const url = 'http://localhost/?view=editor'
  await page.goto(url)
  const canvas = page.locator('.studio-markup')
  const add = page.getByRole('button', { name: 'Add capture', exact: true })
  async function pixel(x, y) {
    return canvas.evaluate((c, { x, y }) => [...c.getContext('2d').getImageData(x, y, 1, 1).data], { x, y })
  }
  await add.click()
  await page.getByText('48 × 32 px').waitFor()
  assert.deepEqual(await pixel(40, 12), [255, 0, 0, 255])
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await page.getByText('32 × 32 px').waitFor()
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await page.getByRole('button', { name: 'Place next capture: To the right' }).click()
  await page.getByRole('button', { name: 'Below', exact: true }).click()
  await add.click()
  await page.getByText('48 × 64 px').waitFor()
  assert.deepEqual(await pixel(5, 54), [255, 0, 0, 255])
  await page.evaluate(() => { window.cancelLayer = true })
  await add.click()
  await page.getByRole('button', { name: 'Save to History', exact: true }).click()
  const fixture = await page.evaluate(() => {
    const bytes = new Uint8Array(window.saved)
    const length = new DataView(bytes.buffer).getUint32(4, true)
    return { full: window.saved, project: JSON.parse(new TextDecoder().decode(bytes.slice(8, 8 + length))), bytes: [...bytes.slice(8 + length)] }
  })
  assert.equal(fixture.project.document.bitmaps.length, 3)
  await page.addInitScript(data => { window.fixture = data }, fixture)
  await page.reload()
  await page.getByText('48 × 64 px').waitFor()
  assert.deepEqual(await pixel(40, 12), [255, 0, 0, 255])
  assert.deepEqual(await pixel(5, 54), [255, 0, 0, 255])
  await page.keyboard.press('Control+s')
  await page.waitForFunction(() => window.exportSize)
  assert.deepEqual(await page.evaluate(() => window.exportSize), [48, 64])
  await page.keyboard.press('Control+c')
  await page.waitForFunction(() => window.copy)
  assert.deepEqual(await page.evaluate(() => window.copy), [48, 0, 0, 0, 64, 0, 0, 0])
  await page.getByRole('button', { name: 'Select', exact: true }).click()
  await canvas.click({ position: { x: 4, y: 48 } })
  const box = await canvas.boundingBox()
  async function drag(x, y, targetX, targetY) {
    await page.mouse.move(box.x + x, box.y + y)
    await page.mouse.down()
    await page.mouse.move(box.x + targetX, box.y + targetY)
    await page.mouse.up()
  }
  await drag(4, 48, 12, 46)
  assert.deepEqual(await pixel(4, 48), [255, 255, 255, 255])
  assert.deepEqual(await pixel(18, 46), [255, 0, 0, 255])
  await drag(23, 61, 17, 55)
  assert.deepEqual(await pixel(21, 58), [255, 255, 255, 255])
  assert.deepEqual(await pixel(12, 48), [255, 0, 0, 255])
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  assert.deepEqual(await pixel(12, 48), [255, 255, 255, 255])
  await page.goto('http://localhost/')
  await page.getByRole('button', { name: 'History', exact: true }).click()
  const preview = page.getByRole('img', { name: 'Preview of Layer fixture' })
  await preview.waitFor()
  await page.waitForFunction(() => document.querySelector('.history-preview canvas')?.width === 48)
  assert.deepEqual(await preview.evaluate(c => [...c.getContext('2d').getImageData(5, 54, 1, 1).data]), [255, 0, 0, 255])
  process.stdout.write('Passed append right/below, cancel, undo/redo, editable project round-trip, move, resize, PNG export and composite copy.\n')
} finally {
  await browser.close()
}
