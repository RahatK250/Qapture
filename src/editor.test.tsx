import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Editor } from './Editor'
import { defaults, EditorProperties } from './EditorProperties'

it('offers font and size before placing text and opens text entry only for an existing mark', () => {
  const markup = renderToStaticMarkup(<EditorProperties tool="text" values={defaults} onChange={() => {}} onText={() => {}} />)
  expect(markup).toContain('Font: Segoe UI')
  expect(markup).toContain('max="240"')
  expect(markup).not.toContain('Stroke')
  expect(markup).not.toContain('<textarea')
})

describe('editor tool restoration', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('restores a previously selected annotation tool', () => {
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => name === 'qapture.editor.last-tool' ? 'text' : null,
    })

    expect(renderToStaticMarkup(<Editor />)).toContain('aria-label="Text" aria-pressed="true"')
  })

  it('defaults to the pen when the stored tool is unsupported', () => {
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => name === 'qapture.editor.last-tool' ? 'unknown' : null,
    })

    expect(renderToStaticMarkup(<Editor />)).toContain('aria-label="Pen" aria-pressed="true"')
  })
})
