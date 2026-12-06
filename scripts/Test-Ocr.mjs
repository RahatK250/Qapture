/* global window, document, location, Worker */
import assert from 'node:assert/strict'
import { log } from 'node:console'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, resolve, sep } from 'node:path'
import { URL } from 'node:url'

// Use the production assets and CSP, with only Tauri IPC replaced by a synthetic capture.
const { chromium } = createRequire(import.meta.url)('playwright')
const config = JSON.parse(await readFile('src-tauri/tauri.conf.json', 'utf8'))
const root = resolve('dist')
let failModel = false
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname
  const file = resolve(root, pathname === '/' ? 'index.html' : '.' + pathname)
  if (!file.startsWith(root + sep)) return res.writeHead(404).end()
  if (failModel && pathname.endsWith('.traineddata.gz')) return res.writeHead(503).end()
  try {
    const bytes = await readFile(file)
    const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
    res.writeHead(200, {
      'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
      'Content-Security-Policy': config.app.security.csp,
      'Cache-Control': 'no-store',
    }).end(bytes)
  } catch { res.writeHead(404).end() }
})

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const origin = 'http://127.0.0.1:' + server.address().port
  await page.addInitScript(() => {
    window.copies = []
    if (location.search.includes('baseline')) {
      const send = Worker.prototype.postMessage
      Worker.prototype.postMessage = function(message) {
        document.querySelector('.studio-markup').toBlob(png => send.call(this, { ...message, png, mode: '6' }))
      }
    }
    window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener() {} }
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'editor' } },
      transformCallback() { return 1 }, unregisterCallback() {},
      async invoke(command, args) {
        if (command === 'copy_ocr_text' || command === 'copy_edited_image') window.copies.push([command, args.text])
        if (command === 'output_preferences') return { autoSave: false }
        if (command === 'load_edit_document' && location.search.includes('tones')) return null
        if (command === 'load_edit_document') return { title: 'Fixture', document: {
          crop: { x: 0, y: 0, width: 640, height: 150 },
          marks: [{ id: 'cover', tool: 'redact', color: '#000000', width: 1, opacity: 1,
            points: [{ x: 8, y: 100 }, { x: 350, y: 147 }] }],
        } }
        if (command === 'load_edit_image') {
          const canvas = document.createElement('canvas')
          canvas.width = 640
          canvas.height = 210
          const ctx = canvas.getContext('2d')
          ctx.fillStyle = 'white'
          ctx.fillRect(0, 0, 640, 210)
          if (location.search.includes('tones')) {
            if (location.search.includes('dark')) {
              ctx.fillStyle = '#191923'
              ctx.fillRect(0, 0, canvas.width, canvas.height)
            }
            ctx.fillStyle = location.search.includes('dark') ? '#fff' : 'black'
            ctx.font = '32px Tahoma'
            ctx.fillText('วันนี้มีน้ำ 2 แก้ว', 4, 35)
          } else if (!location.search.includes('blank')) {
            ctx.fillStyle = 'black'
            ctx.font = '32px Tahoma'
            ctx.fillText('ภาษาไทย', 16, 41)
            ctx.fillText('Invoice 12345', 16, 87)
            ctx.fillText('SECRET', 16, 138)
            ctx.fillText('OUTSIDE', 16, 190)
          }
          const packet = new ArrayBuffer(8 + 640 * 210 * 4)
          new Uint32Array(packet, 0, 2).set([640, 210])
          new Uint8Array(packet, 8).set(ctx.getImageData(0, 0, 640, 210).data)
          return packet
        }
      },
    }
  })
  await page.goto(origin + '/?view=editor')
  const open = page.getByRole('button', { name: 'OCR', exact: true })
  const result = page.getByRole('textbox', { name: 'Recognized text' })
  await open.click()
  await page.keyboard.press('Escape')
  await open.click()
  await result.waitFor({ timeout: 60000 })
  const recognized = await result.inputValue()
  assert.match(recognized.replace(/\s/g, ''), /ภาษาไทย/)
  assert.match(recognized, /Invoice\s+12345/i)
  assert.doesNotMatch(recognized, /SECRET|OUTSIDE/i)
  assert.deepEqual(await page.evaluate(() => window.copies), [])
  await result.fill('แก้ไขแล้ว 123')
  await page.getByRole('button', { name: 'Copy text' }).click()
  assert.deepEqual(await page.evaluate(() => window.copies), [['copy_ocr_text', 'แก้ไขแล้ว 123']])
  await page.keyboard.press('Escape')
  await page.goto(origin + '/?view=editor&tones&baseline')
  await open.click()
  await result.waitFor({ timeout: 60000 })
  log('Previous block recognizer, same Thai fixture:', JSON.stringify(await result.inputValue()))
  await page.goto(origin + '/?view=editor&tones')
  await open.click()
  await result.waitFor({ timeout: 60000 })
  const tones = await result.inputValue()
  log('Automatic single-line Thai fixture:', JSON.stringify(tones))
  assert.match(tones, /วันนี้/)
  assert.match(tones, /2\s*แก้ว/)
  await page.keyboard.press('Escape')
  await page.goto(origin + '/?view=editor&tones&dark')
  await open.click()
  await result.waitFor({ timeout: 60000 })
  assert.match(await result.inputValue(), /วันนี้/)
  await page.goto(origin + '/?view=editor')
  await open.click()
  await page.getByRole('button', { name: 'Read using layout: Automatic' }).click()
  await page.getByRole('button', { name: 'Scattered labels', exact: true }).click()
  await result.waitFor({ timeout: 60000 })
  assert.match(await result.inputValue(), /Invoice\s+12345/i)
  await page.goto(origin + '/?view=editor&blank')
  failModel = true
  await open.click()
  await page.getByRole('button', { name: 'Retry' }).waitFor()
  failModel = false
  await page.getByRole('button', { name: 'Retry' }).click()
  await page.getByText(/No text found/).waitFor({ timeout: 60000 })
  log('Passed offline Thai and English OCR, crop, redaction, cancellation, review, copy routing, retry and empty result.')
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
}
