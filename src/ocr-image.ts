import { encode } from './editor-document'

export type TextLayout = 'auto' | 'line' | 'sparse'

// Estimate the occupied text rows on a uniform panel. Keep the original block
// recognizer for mixed backgrounds and paragraphs, where this estimate is unreliable.
function inspectPanel(image: HTMLCanvasElement) {
  const probe = document.createElement('canvas')
  const ratio = Math.min(1, 1200 / image.width, 900 / image.height)
  probe.width = Math.max(1, Math.round(image.width * ratio))
  probe.height = Math.max(1, Math.round(image.height * ratio))
  const ctx = probe.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, probe.width, probe.height)
  ctx.drawImage(image, 0, 0, probe.width, probe.height)
  const rgba = ctx.getImageData(0, 0, probe.width, probe.height).data
  const shades = new Uint8Array(probe.width * probe.height)
  const bins = new Uint32Array(16)
  for (let i = 0; i < shades.length; i++) {
    const p = i * 4
    shades[i] = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8
    bins[shades[i] >> 4]++
  }
  const peak = bins.indexOf(Math.max(...bins))
  if (bins[peak] < shades.length * .65) return { single: false, dark: false, height: 0 }
  let first = -1, last = -1, gap = 0
  let left = probe.width, right = 0, inkPixels = 0
  for (let y = 0; y < probe.height; y++) {
    let ink = 0
    for (let x = 0; x < probe.width; x++) {
      if (Math.abs(shades[y * probe.width + x] - (peak * 16 + 8)) > 55) {
        ink++
        left = Math.min(left, x)
        right = Math.max(right, x)
      }
    }
    inkPixels += ink
    if (ink < 2) continue
    if (first < 0) first = y
    else gap = Math.max(gap, y - last - 1)
    last = y
  }
  const height = first === -1 ? 0 : (last - first + 1) / ratio
  const density = inkPixels / ((last - first + 1) * (right - left + 1))
  return { single: density < .8 && height > 0 && height <= 110 && gap <= Math.max(2, (last - first) * .085),
    dark: peak < 6, height }
}

export async function prepareOcr(image: HTMLCanvasElement, layout: TextLayout) {
  const panel = inspectPanel(image)
  const line = layout === 'line' || (layout === 'auto' && panel.single)
  const mode = layout === 'sparse' ? '11' : line ? '7' : '6'
  const scale = line && panel.height < 28 && image.width * image.height <= 2_000_000 && Math.max(image.width, image.height) < 16000 ? 2 : 1
  if (scale === 1 && !panel.dark) return { png: await encode(image, 'image/png'), mode }
  const canvas = document.createElement('canvas')
  canvas.width = image.width * scale
  canvas.height = image.height * scale
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  if (panel.dark) ctx.filter = 'invert(1)'
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return { png: await encode(canvas, 'image/png'), mode }
}
