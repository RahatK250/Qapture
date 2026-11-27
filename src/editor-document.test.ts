import { describe, expect, it } from 'vitest'
import { applyTextEdit, commit, emptyHistory, redo, restoreDocument, undo } from './editor-document'
import { boundsOf, resize, translate, type Mark } from './markup'

const mark: Mark = {
  id: 'first', tool: 'text', points: [{ x: 5, y: 10 }, { x: 65, y: 50 }],
  color: '#000000', opacity: 1, width: 2, text: 'ทดสอบ\nQapture',
}

describe('non-destructive editor commands', () => {
  it('commits inline text in one undo step and discards empty boxes', () => {
    const initial = emptyHistory.current
    expect(applyTextEdit(initial, mark, '  \n', true)).toBe(initial)
    const created = commit(emptyHistory, applyTextEdit(initial, mark, mark.text!, true))
    const adjusted = commit(created, applyTextEdit(created.current, mark, 'แก้ไข\nQapture', false))
    expect(adjusted.current.marks[0]).toEqual({ ...mark, text: 'แก้ไข\nQapture' })
    expect(undo(adjusted).current).toBe(created.current)
    expect(undo(created).current).toBe(initial)
    expect(applyTextEdit(adjusted.current, mark, '', false).marks).toEqual([])
  })
  it('preserves Unicode, move and resize across undo and redo', () => {
    const initial = commit(emptyHistory, { marks: [mark] })
    const placed = resize(translate(mark, 15, 20), { x: 100, y: 110 })
    const updated = commit(initial, { marks: [placed] })
    expect(boundsOf(placed.points)).toEqual({ x: 20, y: 30, width: 80, height: 80 })
    expect(placed.text).toBe(mark.text)
    expect(undo(updated).current.marks).toEqual([mark])
    expect(redo(undo(updated)).current.marks).toEqual([placed])
  })

  it('restores crop and deleted objects and clears redo after a new edit', () => {
    const initial = commit(emptyHistory, { marks: [mark] })
    const cropped = commit(initial, { ...initial.current, crop: { x: 2, y: 3, width: 80, height: 70 } })
    const deleted = commit(cropped, { ...cropped.current, marks: [] })
    expect(undo(deleted).current).toEqual(cropped.current)
    expect(undo(undo(deleted)).current.crop).toBeUndefined()
    expect(commit(undo(deleted), { marks: [] }).future).toEqual([])
  })

  it('rejects inconsistent crop and annotation data from a local project', () => {
    const image = { width: 100, height: 100 }
    expect(restoreDocument({ marks: [mark] }, image).marks[0].text).toBe(mark.text)
    expect(() => restoreDocument({ marks: [{ ...mark, color: 'transparent' }] }, image)).toThrow('invalid annotations')
    expect(() => restoreDocument({ marks: [mark], crop: { x: 99, y: 0, width: 2, height: 50 } }, image)).toThrow('invalid annotations')
  })

  it('restores hand and typing cursors alongside existing cursor styles', () => {
    for (const pointerStyle of ['arrow', 'click', 'hand', 'ibeam'] as const) {
      const pointer: Mark = { id: pointerStyle, tool: 'pointer', points: [{ x: 10, y: 15 }], color: '#ffffff', width: 30, opacity: 1, pointerStyle }
      expect(restoreDocument({ marks: [pointer] }, { width: 100, height: 100 }).marks[0]).toEqual(pointer)
    }
  })
})
