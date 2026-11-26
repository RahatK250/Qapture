import { describe, expect, it, vi } from 'vitest'
import { decodeImage, imagePoint, paintMark, resize, selectionBox, visibleMark, type Mark } from './markup'

describe('editor pixel coordinates', () => {
  it('maps a scaled preview to physical pixels and clamps drags beyond its edges', () => {
    const bounds = { left: 40, top: 20, width: 200, height: 100 } as DOMRect
    const size = { width: 800, height: 400 }
    expect(imagePoint({ x: 140, y: 45 }, bounds, size)).toEqual({ x: 400, y: 100 })
    expect(imagePoint({ x: 900, y: -3 }, bounds, size)).toEqual({ x: 800, y: 0 })
  })

  it('keeps brush dots and ignores zero-area rectangles', () => {
    const points = [{ x: 6, y: 4 }]
    expect(visibleMark({ tool: 'pen', points })).toBe(true)
    expect(visibleMark({ tool: 'rectangle', points })).toBe(false)
  })

  it('decodes the native RGBA packet and rejects a mismatched length', () => {
    const image = new Uint8Array([1, 0, 0, 0, 1, 0, 0, 0, 70, 80, 90, 255])
    expect(decodeImage(image.buffer)).toMatchObject({ width: 1, height: 1, pixels: new Uint8ClampedArray([70, 80, 90, 255]) })
    expect(() => decodeImage(image.slice(0, 11).buffer)).toThrow('invalid dimensions')
  })

  it('fills all redaction pixels opaquely even with a translucent preset', () => {
    const canvas = {
      globalAlpha: .25,
      save: vi.fn(),
      beginPath: vi.fn(),
      fillRect: vi.fn(),
      restore: vi.fn(),
    }
    canvas.fillRect.mockImplementation(() => expect(canvas.globalAlpha).toBe(1))

    paintMark(canvas as unknown as CanvasRenderingContext2D, {
      id: 'redaction',
      tool: 'redact',
      points: [{ x: 4.2, y: 8.5 }, { x: 13.1, y: 17.8 }],
      color: '#000000',
      width: 2,
      opacity: .25,
    })

    expect(canvas.fillRect).toHaveBeenCalledExactlyOnceWith(4, 8, 10, 10)
  })

  it('keeps the cursor tip anchored when resizing a click highlight', () => {
    const mark: Mark = { id: 'cursor', tool: 'pointer', points: [{ x: 20, y: 30 }], color: '#ffffff', width: 30, opacity: 1, pointerStyle: 'click' }
    expect(visibleMark(mark)).toBe(true)
    expect(selectionBox(mark).x).toBeLessThan(17)
    expect(resize(mark, { x: 45, y: 73 })).toMatchObject({ points: mark.points, width: 40 })
  })
})
