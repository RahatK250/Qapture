import { restoreDocument, validateCanvas, imagePixels, type Document } from './editor-document'
import type { ImageSize, Mark, decodeImage } from './markup'

type Capture = ReturnType<typeof decodeImage>
export type Placement = 'right' | 'below'

export function rasterize({ pixels, width, height }: Capture) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw Error('Could not prepare the capture for editing.')
  context.putImageData(new ImageData(pixels, width, height), 0, 0)
  return canvas
}

function sheetSize(images: ImageSize[]) {
  const width = images.reduce((max, image) => Math.max(max, image.width), 0)
  const pixels = images.reduce((sum, image) => sum + image.width * image.height, 0)
  const height = Math.ceil(pixels / width)
  if (width * height > 64 * 1024 * 1024) throw Error('The layers exceed the supported project size.')
  return { width, height }
}

function rasters(base: HTMLCanvasElement, marks: Mark[]) {
  return [...new Set([base, ...marks.flatMap(mark => mark.raster ? [mark.raster] : [])])]
}

export function appendCapture(doc: Document, base: HTMLCanvasElement, raster: HTMLCanvasElement, placement: Placement, id: string): Document {
  if (doc.crop) throw Error('Reset the export crop before adding another capture.')
  const size = doc.canvas ?? base
  const x = placement === 'right' ? size.width : 0
  const y = placement === 'below' ? size.height : 0
  const end = { x: x + raster.width, y: y + raster.height }
  const canvas = { width: Math.max(size.width, end.x), height: Math.max(size.height, end.y) }
  validateCanvas(canvas)
  const layer: Mark = { id, tool: 'image', raster, points: [{ x, y }, end], color: '#ffffff', width: 1, opacity: 1 }
  const marks = [...doc.marks, layer]
  sheetSize(rasters(base, marks))
  return { ...doc, marks, canvas }
}

// QAP1 keeps a single RGBA packet. Store unique original rasters consecutively in
// that packet; marks refer to indices so duplicating a layer does not copy its pixels.
export function packLayers(title: string, doc: Document, base: HTMLCanvasElement) {
  const images = rasters(base, doc.marks)
  const marks = doc.marks.map(({ raster, ...mark }) => raster ? { ...mark, asset: images.indexOf(raster) } : mark)
  const bitmaps = images.map(({ width, height }) => ({ width, height }))
  const header = new TextEncoder().encode(JSON.stringify({ title, document: { ...doc, marks, bitmaps } }))
  const sheet = sheetSize(images)
  const bytes = new Uint8Array(16 + header.length + sheet.width * sheet.height * 4)
  const view = new DataView(bytes.buffer)
  bytes.set([81, 65, 80, 49])
  view.setUint32(4, header.length, true)
  bytes.set(header, 8)
  view.setUint32(8 + header.length, sheet.width, true)
  view.setUint32(12 + header.length, sheet.height, true)
  let offset = 16 + header.length
  for (const image of images) {
    const pixels = imagePixels(image)
    bytes.set(pixels, offset)
    offset += pixels.length
  }
  return bytes
}

export function unpackLayers(value: unknown, capture: Capture) {
  const restored = restoreDocument(value, capture)
  const { bitmaps, ...doc } = restored as Document & { bitmaps?: ImageSize[] }
  const invalid = () => Error('The editable project contains invalid image layers.')
  if (bitmaps === undefined) {
    if (doc.marks.some(mark => mark.tool === 'image' || mark.raster !== undefined)) throw invalid()
    return { restored: doc, base: rasterize(capture) }
  }
  if (!doc.canvas || !Array.isArray(bitmaps) || !bitmaps.length) throw invalid()
  for (const size of bitmaps) validateCanvas(size)
  const sheet = sheetSize(bitmaps)
  if (sheet.width !== capture.width || sheet.height !== capture.height) throw invalid()
  let offset = 0
  const images = bitmaps.map(({ width, height }) => {
    const pixels = capture.pixels.subarray(offset, offset + width * height * 4)
    offset += pixels.length
    return rasterize({ pixels, width, height })
  })
  const marks = doc.marks.map(mark => {
    const { asset, ...rest } = mark as Mark & { asset?: number }
    if (rest.raster !== undefined) throw invalid()
    if (rest.tool !== 'image') return rest
    if (typeof asset !== 'number' || !Number.isInteger(asset) || asset < 1 || asset >= images.length || rest.points.length !== 2) throw invalid()
    return { ...rest, raster: images[asset] }
  })
  return { restored: { ...doc, marks }, base: images[0] }
}
